"""One-turn, opt-in Gemini bridge. Cloud proposes; local user authorizes.

The API receives the prompt and enabled tool schemas only. Tool results stay on
the device. The bridge never interprets text as a command or runs a model tool
automatically. This prototype does not manage secrets or conversation storage.
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass
import json
import os
from pathlib import Path
import re
from typing import Any
from urllib import request

from engine import APPS, AuditLog, Engine, Permissions

API = "https://generativelanguage.googleapis.com/v1beta/models/"
MODEL_PATTERN = re.compile(r"gemini-[a-zA-Z0-9._-]{1,100}")
MAX_RESPONSE = 1024 * 1024
INSTRUCTION = (
    "You are ZAVI AI. Answer in the user's language. If a local action is "
    "needed, propose at most one available function. Never claim a proposed "
    "action ran: the local operator must approve it. Do not request secrets."
)


@dataclass(frozen=True)
class Proposal:
    tool: str
    value: str | None = None

    def arguments(self) -> dict[str, str]:
        if self.tool == "search_files":
            return {"query": self.value}
        if self.tool == "launch_app":
            return {"app": self.value}
        return {}


@dataclass(frozen=True)
class Reply:
    text: str = ""
    proposal: Proposal | None = None


def declarations(p: Permissions) -> list[dict[str, Any]]:
    tools = []
    if p.system_info:
        tools.append({"name": "system_info", "description": "Read basic local OS and CPU information."})
    if p.disk_info:
        tools.append({"name": "disk_info", "description": "Read local home disk capacity."})
    if p.search_root is not None:
        tools.append({
            "name": "search_files", "description": "Search file names in the locally approved folder.",
            "parameters": {"type": "OBJECT", "properties": {
                "query": {"type": "STRING", "description": "Filename substring"}},
                "required": ["query"]},
        })
    apps = sorted(p.allowed_apps.intersection(APPS))
    if apps:
        tools.append({
            "name": "launch_app", "description": "Open an approved built-in Windows application.",
            "parameters": {"type": "OBJECT", "properties": {
                "app": {"type": "STRING", "enum": apps}}, "required": ["app"]},
        })
    return tools


def validate_call(name: Any, args: Any, p: Permissions) -> Proposal:
    if not isinstance(name, str) or name not in {t["name"] for t in declarations(p)}:
        raise PermissionError("Tool is not locally enabled")
    if not isinstance(args, dict):
        raise ValueError("Invalid tool arguments")
    if name in {"system_info", "disk_info"} and not args:
        return Proposal(name)
    if name == "search_files" and set(args) == {"query"}:
        query = args["query"]
        if isinstance(query, str) and query.strip() and len(query) <= 120:
            return Proposal(name, query)
    if name == "launch_app" and set(args) == {"app"}:
        app = args["app"]
        if isinstance(app, str) and app in APPS and app in p.allowed_apps:
            return Proposal(name, app)
    raise ValueError("Invalid or unapproved tool arguments")


def parse_response(payload: dict[str, Any], p: Permissions) -> Reply:
    try:
        candidates = payload["candidates"]
        if len(candidates) != 1 or candidates[0].get("finishReason") != "STOP":
            raise ValueError("No complete model response")
        parts = candidates[0]["content"]["parts"]
        calls = [part["functionCall"] for part in parts if "functionCall" in part]
        if len(calls) > 1:
            raise ValueError("Only one proposed action is permitted")
        if calls:
            call = calls[0]
            # Discard model text when a tool is proposed; it may inaccurately claim success.
            return Reply(proposal=validate_call(call["name"], call.get("args", {}), p))
        text = "\n".join(part["text"] for part in parts
                         if not part.get("thought") and isinstance(part.get("text"), str))
        if not text.strip():
            raise ValueError("No model reply")
        return Reply(text=text)
    except (KeyError, TypeError, IndexError, AttributeError):
        raise ValueError("Malformed model response") from None


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def query_gemini(prompt: str, p: Permissions, model: str, *, allow_cloud: bool = False) -> Reply:
    if allow_cloud is not True:
        raise PermissionError("Cloud request requires explicit local consent")
    if not isinstance(prompt, str) or not prompt.strip() or len(prompt) > 4000:
        raise ValueError("Prompt must contain 1–4000 characters")
    if not isinstance(model, str) or not MODEL_PATTERN.fullmatch(model):
        raise ValueError("Supply a valid Gemini model ID")
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not configured")
    body = {"systemInstruction": {"parts": [{"text": INSTRUCTION}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"candidateCount": 1, "maxOutputTokens": 2048}}
    tools = declarations(p)
    if tools:
        body["tools"] = [{"functionDeclarations": tools}]
    try:
        req = request.Request(API + model + ":generateContent",
                              data=json.dumps(body).encode("utf-8"),
                              headers={"Content-Type": "application/json", "x-goog-api-key": key},
                              method="POST")
        # Never forward the secret to a redirect host or automatically retry paid calls.
        with request.build_opener(NoRedirect()).open(req, timeout=30) as response:
            raw = response.read(MAX_RESPONSE + 1)
        if len(raw) > MAX_RESPONSE:
            raise ValueError("Response exceeds limit")
        payload = json.loads(raw)
    except Exception:
        raise RuntimeError("Gemini request failed; check model, key and connectivity") from None
    return parse_response(payload, p)


def execute_proposal(proposal: Proposal, engine: Engine, *, approved: bool = False) -> dict[str, Any]:
    if approved is not True:
        raise PermissionError("Explicit local approval required")
    # Revalidate immediately before dispatch; engine repeats its own permission checks.
    checked = validate_call(proposal.tool, proposal.arguments(), engine.permissions)
    return engine.call(checked.tool, checked.arguments())


def main() -> int:
    parser = argparse.ArgumentParser(description="ZAVI AI local Gemini prototype")
    parser.add_argument("--model", default=os.environ.get("GEMINI_MODEL"))
    parser.add_argument("--allow-cloud", action="store_true", help="Send the entered prompt to Google; may incur charges")
    parser.add_argument("--allow-system", action="store_true")
    parser.add_argument("--allow-disk", action="store_true")
    parser.add_argument("--allow-search-root", type=Path)
    parser.add_argument("--allow-app", action="append", choices=sorted(APPS), default=[])
    parser.add_argument("--audit", type=Path, default=Path.home() / ".zavi-ai" / "actions.jsonl")
    args = parser.parse_args()
    if not args.allow_cloud or not args.model:
        parser.error("Explicit --allow-cloud and --model (or GEMINI_MODEL) are required")
    p = Permissions(args.allow_system, args.allow_disk, args.allow_search_root,
                    frozenset(args.allow_app))
    try:
        reply = query_gemini(input("Prompt to send to Gemini: "), p, args.model, allow_cloud=True)
        if reply.proposal is None:
            print(json.dumps({"reply": reply.text}, ensure_ascii=False))
        else:
            print(json.dumps({"proposed_action": reply.proposal.tool,
                              "arguments": reply.proposal.arguments()}))
            if input("Type APPROVE to execute locally: ") != "APPROVE":
                print("Cancelled. Nothing executed.")
                return 1
            result = execute_proposal(reply.proposal, Engine(p, AuditLog(args.audit)), approved=True)
            print(json.dumps({"local_result": result}, ensure_ascii=False))
        return 0
    except (PermissionError, ValueError, RuntimeError, OSError, EOFError) as exc:
        print(json.dumps({"error": type(exc).__name__}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
