"""Local-only, explicit-permission desktop tools. No network or model dependency."""
from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import uuid
from typing import Any

APPS = {"notepad": "notepad.exe", "calculator": "calc.exe"}
TOOLS = {
    "system_info": ("system_info", set()),
    "disk_info": ("disk_info", set()),
    "search_files": ("search_files", {"query"}),
    "launch_app": ("launch_app", {"app"}),
}


@dataclass(frozen=True)
class Permissions:
    # Construct only from local user choices, never from model arguments.
    system_info: bool = False
    disk_info: bool = False
    search_root: Path | None = None
    allowed_apps: frozenset[str] = frozenset()


class AuditLog:
    def __init__(self, path: Path):
        self.path = path

    def record(self, action_id: str, tool: str, status: str) -> None:
        # Deliberately omit user text, paths, parameters, exception messages and results.
        row = {"timestamp": datetime.now(timezone.utc).isoformat(),
               "action_id": action_id, "tool": tool, "status": status}
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.path.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps(row) + "\n")
            stream.flush()
            os.fsync(stream.fileno())


def _is_link(path: Path) -> bool:
    # Junctions/reparse points are not traversed, even if they point inside the root.
    if path.is_symlink():
        return True
    return bool(getattr(path.lstat(), "st_file_attributes", 0) & 0x400)


class Engine:
    def __init__(self, permissions: Permissions, audit: AuditLog):
        self.permissions = permissions
        self.audit = audit

    def call(self, tool: str, arguments: dict[str, Any]) -> dict[str, Any]:
        action_id = str(uuid.uuid4())
        known = isinstance(tool, str) and tool in TOOLS
        label = tool if known else "unknown"
        # Fail closed: no action if intent cannot be recorded.
        self.audit.record(action_id, label, "requested")
        try:
            if not known:
                raise ValueError("Unknown tool")
            if not isinstance(arguments, dict) or set(arguments) != TOOLS[tool][1]:
                raise ValueError("Invalid arguments")
            result = self._dispatch(tool, arguments)
        except PermissionError:
            self.audit.record(action_id, label, "denied")
            raise
        except Exception:
            self.audit.record(action_id, label, "failed")
            raise
        self.audit.record(action_id, label, "completed")
        return result

    def _dispatch(self, tool: str, args: dict[str, Any]) -> dict[str, Any]:
        p = self.permissions
        if tool == "system_info":
            if not p.system_info:
                raise PermissionError("System information is disabled")
            return {"os": platform.system(), "release": platform.release(),
                    "logical_cpus": os.cpu_count()}
        if tool == "disk_info":
            if not p.disk_info:
                raise PermissionError("Disk information is disabled")
            usage = shutil.disk_usage(Path.home())
            return {"total_bytes": usage.total, "used_bytes": usage.used,
                    "free_bytes": usage.free}
        if tool == "search_files":
            if p.search_root is None:
                raise PermissionError("File search is disabled")
            return self._search(p.search_root, args["query"])
        if tool == "launch_app":
            app = args["app"]
            if not isinstance(app, str) or app not in APPS or app not in p.allowed_apps:
                raise PermissionError("Application is not locally approved")
            if platform.system() != "Windows":
                raise RuntimeError("App launching requires Windows")
            # No PATH lookup, shell, arbitrary executable, or model-provided switches.
            system_dir = Path(os.environ["SystemRoot"]) / "System32"
            executable = system_dir / APPS[app]
            subprocess.Popen([str(executable)], shell=False, cwd=str(system_dir))
            return {"app": app, "launched": True}
        raise ValueError("Unknown tool")

    @staticmethod
    def _search(root: Path, query: str) -> dict[str, Any]:
        if not isinstance(query, str) or not query.strip() or len(query) > 120:
            raise ValueError("Provide a nonempty filename search up to 120 characters")
        root = root.resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Approved root must be a directory")
        matches: list[str] = []
        visited = 0
        truncated = False
        pending = [root]
        while pending:
            folder = pending.pop()
            try:
                if _is_link(folder) or not folder.resolve().is_relative_to(root):
                    continue
                with os.scandir(folder) as entries:
                    for entry in entries:
                        visited += 1
                        if visited > 5000 or len(matches) >= 100:
                            return {"matches": matches, "truncated": True}
                        path = Path(entry.path)
                        try:
                            if _is_link(path) or not path.resolve().is_relative_to(root):
                                continue
                            if entry.is_dir(follow_symlinks=False):
                                pending.append(path)
                            elif entry.is_file(follow_symlinks=False) and query.casefold() in entry.name.casefold():
                                matches.append(str(path.relative_to(root)))
                        except OSError:
                            truncated = True
            except OSError:
                truncated = True
        return {"matches": matches, "truncated": truncated}


def main() -> int:
    parser = argparse.ArgumentParser(description="ZAVI local desktop control prototype")
    parser.add_argument("--allow-system", action="store_true")
    parser.add_argument("--allow-disk", action="store_true")
    parser.add_argument("--allow-search-root", type=Path)
    parser.add_argument("--allow-app", choices=sorted(APPS), action="append", default=[])
    parser.add_argument("--audit", type=Path,
                        default=Path.home() / ".zavi-ai" / "actions.jsonl")
    parser.add_argument("tool", choices=sorted(TOOLS))
    parser.add_argument("argument", nargs="?")
    args = parser.parse_args()
    permission = Permissions(args.allow_system, args.allow_disk,
                             args.allow_search_root, frozenset(args.allow_app))
    inputs = {}
    if args.tool in {"search_files", "launch_app"}:
        inputs = {"query" if args.tool == "search_files" else "app": args.argument}
    elif args.argument is not None:
        parser.error("This tool takes no argument")
    try:
        print(json.dumps(Engine(permission, AuditLog(args.audit)).call(args.tool, inputs)))
        return 0
    except (PermissionError, ValueError, RuntimeError, OSError) as exc:
        # Do not echo exception messages that could contain personal paths.
        print(json.dumps({"error": type(exc).__name__}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
