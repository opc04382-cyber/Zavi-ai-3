import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

from engine import AuditLog, Engine, Permissions
from gemini_bridge import (Proposal, declarations, execute_proposal,
                           parse_response, query_gemini)


def response(*parts, finish="STOP"):
    return {"candidates": [{"finishReason": finish, "content": {"parts": list(parts)}}]}


class GeminiTests(unittest.TestCase):
    def test_default_no_tools(self):
        self.assertEqual(declarations(Permissions()), [])

    def test_only_enabled_tools_and_apps(self):
        p = Permissions(system_info=True, allowed_apps=frozenset({"notepad", "cmd"}))
        tools = declarations(p)
        self.assertEqual([t["name"] for t in tools], ["system_info", "launch_app"])
        self.assertEqual(tools[1]["parameters"]["properties"]["app"]["enum"], ["notepad"])

    def test_chat_reply(self):
        self.assertEqual(parse_response(response({"text": "hello"}), Permissions()).text, "hello")

    def test_thought_parts_ignored(self):
        self.assertEqual(parse_response(response({"thought": True, "text": "hidden"},
                                                 {"text": "reply"}), Permissions()).text, "reply")

    def test_proposal_does_not_execute(self):
        p = Permissions(system_info=True)
        r = parse_response(response({"text": "It ran"}, {"functionCall": {"name": "system_info"}}), p)
        self.assertEqual(r.proposal, Proposal("system_info"))
        self.assertEqual(r.text, "")

    def test_disabled_tool_rejected(self):
        with self.assertRaises(PermissionError):
            parse_response(response({"functionCall": {"name": "system_info"}}), Permissions())

    def test_malicious_app_and_extra_args(self):
        p = Permissions(allowed_apps=frozenset({"notepad"}))
        for args in ({"app": "cmd.exe"}, {"app": "notepad", "command": "anything"}):
            with self.assertRaises(ValueError):
                parse_response(response({"functionCall": {"name": "launch_app", "args": args}}), p)

    def test_parallel_tools_rejected(self):
        call = {"functionCall": {"name": "system_info"}}
        with self.assertRaises(ValueError):
            parse_response(response(call, call), Permissions(system_info=True))

    def test_incomplete_or_malformed_response(self):
        for payload in (response({"text": "partial"}, finish="MAX_TOKENS"), {}, {"candidates": []}):
            with self.assertRaises(ValueError):
                parse_response(payload, Permissions())

    def test_approval_required_before_dispatch(self):
        engine = Mock()
        with self.assertRaises(PermissionError):
            execute_proposal(Proposal("system_info"), engine)
        engine.call.assert_not_called()

    def test_permissions_rechecked_before_dispatch(self):
        engine = Mock(permissions=Permissions())
        with self.assertRaises(PermissionError):
            execute_proposal(Proposal("system_info"), engine, approved=True)
        engine.call.assert_not_called()

    def test_approved_dispatch_audit(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "audit.jsonl"
            engine = Engine(Permissions(system_info=True), AuditLog(log))
            result = execute_proposal(Proposal("system_info"), engine, approved=True)
            self.assertIn("os", result)
            self.assertEqual([json.loads(line)["status"] for line in log.read_text().splitlines()],
                             ["requested", "completed"])

    @patch("gemini_bridge.request.build_opener")
    def test_no_cloud_without_consent_or_key(self, opener):
        with self.assertRaises(PermissionError):
            query_gemini("Hello", Permissions(), "gemini-test")
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                query_gemini("Hello", Permissions(), "gemini-test", allow_cloud=True)
        opener.assert_not_called()

    @patch("gemini_bridge.request.build_opener")
    def test_mock_cloud_payload_excludes_local_paths(self, opener):
        fake = opener.return_value.open.return_value.__enter__.return_value
        fake.read.return_value = json.dumps(response({"functionCall": {
            "name": "search_files", "args": {"query": "notes"}}})).encode()
        p = Permissions(search_root=Path("/private/user/path"))
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-only"}):
            reply = query_gemini("Find notes", p, "gemini-test", allow_cloud=True)
        req = opener.return_value.open.call_args.args[0]
        self.assertEqual(reply.proposal, Proposal("search_files", "notes"))
        self.assertNotIn(b"/private/user/path", req.data)
        self.assertNotIn("test-only", req.full_url)
        self.assertEqual(req.get_header("X-goog-api-key"), "test-only")
        self.assertEqual(opener.return_value.open.call_count, 1)

    @patch("gemini_bridge.request.build_opener")
    def test_provider_error_redacted(self, opener):
        opener.return_value.open.side_effect = OSError("secret")
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-only"}):
            with self.assertRaisesRegex(RuntimeError, "^Gemini request failed; check model, key and connectivity$"):
                query_gemini("Hello", Permissions(), "gemini-test", allow_cloud=True)


if __name__ == "__main__":
    unittest.main()
