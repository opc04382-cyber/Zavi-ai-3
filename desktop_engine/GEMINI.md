# ZAVI AI Gemini bridge — milestone 2

The Python prototype offers a single-turn Gemini chat or a single proposed local
tool call. It uses Google's generateContent REST API, documented at
https://ai.google.dev/api/generate-content. No extra Python dependencies required.

## Local setup

Set `GEMINI_API_KEY` in a trusted local secret/environment configuration.
Do not commit the key, pass it as a command-line argument, or paste it into a
shared chat. Configure an available Gemini model ID using `GEMINI_MODEL` or
`--model`; verify model access with the project's owner before the first API call.

Example, with an available model configured in your environment:

```text
python desktop_engine/gemini_bridge.py --allow-cloud --allow-system
python desktop_engine/gemini_bridge.py --allow-cloud --allow-app notepad
python desktop_engine/gemini_bridge.py --allow-cloud --allow-search-root "C:/Users/YourName/Documents"
python -m unittest discover -s desktop_engine -v
```

Only the prompt and tool descriptions are sent to Google. Do not include sensitive
information in your prompt. Actual local file paths and tool results are not
automatically sent back. Requests can cost money; cloud access is opt-in, with no
automatic retries. The local CLI displays the proposed tool and exact arguments,
then requires the operator to type APPROVE. The existing engine independently
checks permissions and records executed calls locally. The CLI does not provide
remote access, an arbitrary shell, or model-defined permissions.

## Limits and next steps

- Live Gemini API access is untested; the unit suite uses mock HTTP responses.
- Model access, Google credentials, actual Windows app launch, GUI IPC integration,
  secure owner admin configuration, conversation memory and ElevenLabs playback
  remain separate milestones.
- This version prints the local execution result instead of submitting it back to
  Gemini. Future follow-up interpretation needs explicit approval for any data
  sent to the provider and must not automatically run additional tool calls.
- Normal chat works without enabling any local tools. Nothing executes unless both
  the tool category and the individual proposed operation have been approved.
