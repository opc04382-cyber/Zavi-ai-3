import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from engine import AuditLog, Engine, Permissions


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.audit_path = self.root / "audit.jsonl"

    def engine(self, **permissions):
        return Engine(Permissions(**permissions), AuditLog(self.audit_path))

    def statuses(self):
        return [json.loads(line)["status"] for line in self.audit_path.read_text().splitlines()]

    def test_default_deny(self):
        for tool, args in [("system_info", {}), ("disk_info", {}),
                           ("search_files", {"query": "x"}), ("launch_app", {"app": "notepad"})]:
            with self.assertRaises(PermissionError):
                self.engine().call(tool, args)
        self.assertEqual(self.statuses(), ["requested", "denied"] * 4)

    def test_system(self):
        self.assertIn("logical_cpus", self.engine(system_info=True).call("system_info", {}))
        self.assertEqual(self.statuses(), ["requested", "completed"])

    def test_disk(self):
        self.assertGreater(self.engine(disk_info=True).call("disk_info", {})["total_bytes"], 0)

    def test_search_scoped(self):
        folder = self.root / "approved"
        folder.mkdir()
        (folder / "Report.txt").touch()
        (self.root / "report-outside.txt").touch()
        result = self.engine(search_root=folder).call("search_files", {"query": "report"})
        self.assertEqual(result["matches"], ["Report.txt"])
        self.assertNotIn("report", self.audit_path.read_text())

    @unittest.skipIf(os.name == "nt", "Symlink creation requires privileges on some Windows hosts")
    def test_search_symlink_escape(self):
        folder = self.root / "approved"
        folder.mkdir()
        outside = self.root / "outside"
        outside.mkdir()
        (outside / "secret.txt").touch()
        (folder / "link").symlink_to(outside, target_is_directory=True)
        (folder / "secret-link.txt").symlink_to(outside / "secret.txt")
        self.assertEqual(self.engine(search_root=folder).call("search_files", {"query": "secret"})["matches"], [])

    def test_search_invalid(self):
        with self.assertRaises(ValueError):
            self.engine(search_root=self.root).call("search_files", {"query": ""})
        self.assertEqual(self.statuses(), ["requested", "failed"])

    def test_search_limit(self):
        for i in range(101):
            (self.root / f"file-{i}.txt").touch()
        result = self.engine(search_root=self.root).call("search_files", {"query": "file"})
        self.assertEqual(len(result["matches"]), 100)
        self.assertTrue(result["truncated"])

    def test_unrecognized_tool(self):
        with self.assertRaises(ValueError):
            self.engine().call("secret-text", {})
        self.assertNotIn("secret-text", self.audit_path.read_text())

    def test_extra_args_rejected(self):
        with self.assertRaises(ValueError):
            self.engine(system_info=True).call("system_info", {"allow": True})

    @patch("engine.subprocess.Popen")
    def test_app_not_approved(self, launch):
        with self.assertRaises(PermissionError):
            self.engine(allowed_apps=frozenset({"notepad"})).call("launch_app", {"app": "cmd.exe"})
        launch.assert_not_called()

    @patch("engine.platform.system", return_value="Windows")
    @patch.dict(os.environ, {"SystemRoot": r"C:\Windows"})
    @patch("engine.subprocess.Popen")
    def test_approved_windows_app(self, launch, _):
        self.assertTrue(self.engine(allowed_apps=frozenset({"notepad"})).call("launch_app", {"app": "notepad"})["launched"])
        self.assertTrue(launch.call_args.args[0][0].endswith("notepad.exe"))
        self.assertEqual(len(launch.call_args.args[0]), 1)
        self.assertFalse(launch.call_args.kwargs["shell"])

    @patch("engine.platform.system", return_value="Linux")
    @patch("engine.subprocess.Popen")
    def test_non_windows_denied(self, launch, _):
        with self.assertRaises(RuntimeError):
            self.engine(allowed_apps=frozenset({"notepad"})).call("launch_app", {"app": "notepad"})
        launch.assert_not_called()

    @patch("engine.platform.system")
    def test_audit_failure_prevents_action(self, system):
        with patch.object(AuditLog, "record", side_effect=OSError):
            with self.assertRaises(OSError):
                self.engine(system_info=True).call("system_info", {})
        system.assert_not_called()


if __name__ == "__main__":
    unittest.main()
