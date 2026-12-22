# ZAVI AI — local control engine, milestone 1

This additive prototype implements four callable Python tools: OS information,
disk capacity, filename search under one explicitly approved directory, and
launching the built-in Windows Notepad or Calculator. It does not control a
remote device or expose an HTTP endpoint. All permissions default to disabled.

Requirements: Python 3.10+; standard library only. Launching apps requires Windows.
Run commands as an ordinary OS user (never as Administrator). The local operator,
not a model or remote request, chooses the flags for each invocation.

From repository root:

```text
python desktop_engine/engine.py --allow-system system_info
python desktop_engine/engine.py --allow-disk disk_info
python desktop_engine/engine.py --allow-search-root "C:/Users/YourName/Documents" search_files report
python desktop_engine/engine.py --allow-app notepad launch_app notepad
python -m unittest discover -s desktop_engine -v
```

Without permission flags, requests fail. File search returns relative names only,
does not read contents, skips links/reparse points, caps traversal at 5,000 entries
and results at 100. It assumes the approved local directory isn't concurrently
being changed by an adversarial process; it is not an OS filesystem sandbox.
Application launches use a fixed executable allowlist, no shell or caller arguments.

Audit events are appended under the local user's home at
`~/.zavi-ai/actions.jsonl` (override using trusted local CLI `--audit`).
Each tool call gets a UUID, UTC time, tool identifier, and outcome.
An audit intent must be written before dispatch; if a completion write fails after
a launched action, a requested event remains. Logs are local and not tamper-proof.
Arguments, file names and results are deliberately not recorded. Use an owner-private
directory; enforce OS ACLs and log retention before production.

## Integration status

This is a local CLI/library, not yet connected to the existing Electron renderer,
Gemini function calling, Supabase or billing. No scripts, arbitrary shell access,
deletion, remote commands, background listening or privilege escalation exist.
Do not pass untrusted input to the permission constructor, audit path or command line.
The next milestone should expose a typed Gemini tool schema, bind fixed local
permissions to the session, show explicit operator approval for launch, and use a
validated narrow IPC channel. Verify actual app launch and reparse-point handling
on Windows before shipping. No public deployment is needed.
