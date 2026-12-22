# ZAVI AI — Gemini Live and ElevenLabs audio staging

Install the pinned direct dependencies in a private Python virtual environment:

```text
python -m venv .venv
.venv\Scripts\python -m pip install -r desktop_engine/requirements-live.txt
```

Activate that environment, then use the interactive Windows smoke test:

```powershell
.\scripts\test-zavi-live-voice.ps1 -Model gemini-live-1 -Microphone
.\scripts\test-zavi-live-voice.ps1 -Model gemini-live-1 -Voice sweety -Microphone
.\scripts\test-zavi-live-voice.ps1 -Model gemini-live-1 -Voice amogh -Microphone
```

Use the actual Live model ID available to the owner account; the example is a model
listed in the official Live guide but project access is not verified. The script
prompts for masked API keys, keeps them in the process environment only for the test,
and restores the previous environment afterward. Do not paste keys into a shared chat
or source code. Real calls can consume credits; the operator explicitly opts in.

Gemini Live streams an explicit microphone capture of 1–15 seconds, or typed
text, over the Live SDK. It receives 24 kHz PCM output and input/output transcripts.
No microphone, camera, tool execution or recording starts in the background.
Currently playback waits until the turn is complete, not continuous full-duplex.
With the separate ElevenLabs opt-in, the final assistant transcript (not the raw
microphone audio) is sent to Sweety or Amogh and synthesized as PCM for playback.
That mode can consume credits from both providers. Confirm the second provider call
after reviewing the transcript. Audio can be saved to a new WAV only if requested.

References: https://ai.google.dev/gemini-api/docs/live-guide and the ElevenLabs
text-to-speech SDK. Local tests mock provider responses and device access.
The installed Gemini SDK's configuration and send method were checked offline;
no paid/live calls, microphone access, speakers, Windows deployment, or full
duplex audio were verified. This CLI still needs secure IPC integration into
the existing Electron renderer. Windows installer and Android pairing must be
tested on a real authorized Windows device and phone; the existing control_plane
local QR/HTTP tests do not prove cross-device production functionality.
