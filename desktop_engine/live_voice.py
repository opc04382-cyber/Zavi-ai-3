"""Bounded, opt-in Gemini Live audio turns and selected ElevenLabs playback.

No background microphone, tool execution, camera, remote control or automatic
retry. Each turn starts only from a trusted local CLI operator.
"""
from __future__ import annotations
import argparse
import asyncio
from dataclasses import dataclass
import json
import os
from pathlib import Path
import re
import wave
from typing import AsyncIterable

from voices import VOICES, synthesize

INPUT_RATE = 16000
OUTPUT_RATE = 24000
MAX_SECONDS = 15
MAX_AUDIO = INPUT_RATE * 2 * MAX_SECONDS
MAX_REPLY_BYTES = OUTPUT_RATE * 2 * 60
LIVE_MODEL = re.compile(r"gemini-[A-Za-z0-9._-]{1,100}")
CONFIG = {
    "response_modalities": ["AUDIO"],
    "input_audio_transcription": {},
    "output_audio_transcription": {},
    "realtime_input_config": {"automatic_activity_detection": {"disabled": True}},
    "system_instruction": "You are ZAVI AI, a friendly assistant. Reply in the user's language. You have no local control tools in this voice session.",
}


@dataclass(frozen=True)
class LiveReply:
    audio: bytes
    heard: str
    transcript: str


async def live_turn(*, model: str, text: str | None = None,
                    audio: AsyncIterable[bytes] | None = None,
                    allow_cloud: bool = False) -> LiveReply:
    if allow_cloud is not True:
        raise PermissionError("Explicit cloud audio/text consent required")
    if not isinstance(model, str) or not LIVE_MODEL.fullmatch(model):
        raise ValueError("Configure a supported Gemini Live model ID")
    if (text is None) == (audio is None):
        raise ValueError("Provide exactly one input")
    if text is not None and (not isinstance(text, str) or not text.strip() or len(text) > 1000):
        raise ValueError("Text must be 1–1000 characters")
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is missing")
    try:
        from google import genai
        from google.genai import types
        client = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
        async with asyncio.timeout(90):
            async with client.aio.live.connect(model=model, config=CONFIG) as session:
                if text is not None:
                    await session.send_realtime_input(text=text)
                else:
                    await session.send_realtime_input(activity_start=types.ActivityStart())
                    sent = 0
                    async for chunk in audio:
                        if not isinstance(chunk, bytes) or not chunk or len(chunk) % 2 or sent + len(chunk) > MAX_AUDIO:
                            raise ValueError("Invalid or excessive PCM input")
                        sent += len(chunk)
                        await session.send_realtime_input(audio=types.Blob(data=chunk, mime_type="audio/pcm;rate=16000"))
                    if not sent:
                        raise ValueError("No microphone audio")
                    await session.send_realtime_input(activity_end=types.ActivityEnd())
                result = bytearray()
                heard, transcript = [], []
                complete = False
                async for message in session.receive():
                    if getattr(message, "tool_call", None):
                        raise RuntimeError("Tool calls are not enabled in live voice")
                    content = getattr(message, "server_content", None)
                    if not content:
                        continue
                    if getattr(content, "interrupted", False):
                        raise RuntimeError("Audio turn interrupted")
                    for attr, destination in (("input_transcription", heard), ("output_transcription", transcript)):
                        fragment = getattr(getattr(content, attr, None), "text", None)
                        if isinstance(fragment, str):
                            destination.append(fragment)
                            if sum(map(len, destination)) > 5000:
                                raise ValueError("Transcript exceeds limit")
                    for part in getattr(getattr(content, "model_turn", None), "parts", []) or []:
                        blob = getattr(part, "inline_data", None)
                        if blob:
                            mime = getattr(blob, "mime_type", "")
                            if not isinstance(mime, str) or not mime.startswith("audio/pcm"):
                                raise ValueError("Unexpected audio format")
                            chunk = blob.data
                            if not isinstance(chunk, bytes) or len(chunk) % 2:
                                raise ValueError("Invalid audio response")
                            if len(result) + len(chunk) > MAX_REPLY_BYTES:
                                raise ValueError("Audio reply exceeds limit")
                            result.extend(chunk)
                    if getattr(content, "turn_complete", False):
                        complete = True
                        break
                if not complete or not result:
                    raise RuntimeError("Incomplete Live audio response")
                return LiveReply(bytes(result), "".join(heard), "".join(transcript))
    except Exception:
        # Provider errors may contain credential or prompt details; don't print them.
        raise RuntimeError("Gemini Live turn failed; check model access, credentials and audio") from None
    finally:
        if audio is not None and hasattr(audio, "aclose"):
            await audio.aclose()


async def microphone_chunks(seconds: int, *, allow_mic: bool = False):
    if allow_mic is not True:
        raise PermissionError("Microphone access requires explicit consent")
    if not isinstance(seconds, int) or not 1 <= seconds <= MAX_SECONDS:
        raise ValueError("Microphone capture must be 1–15 seconds")
    import sounddevice as sd
    with sd.RawInputStream(samplerate=INPUT_RATE, channels=1, dtype="int16", blocksize=1600) as stream:
        for _ in range(seconds * 10):
            data, overflow = await asyncio.to_thread(stream.read, 1600)
            if overflow:
                raise RuntimeError("Microphone overflow")
            yield bytes(data)


def play_pcm(audio: bytes, *, allowed: bool = False) -> None:
    if allowed is not True:
        raise PermissionError("Speaker playback requires consent")
    import sounddevice as sd
    with sd.RawOutputStream(samplerate=OUTPUT_RATE, channels=1, dtype="int16") as stream:
        stream.write(audio)


def selected_voice(reply: LiveReply, voice: str, *, allow_elevenlabs: bool = False) -> bytes:
    """Send only the final assistant transcript to ElevenLabs, not microphone audio."""
    if allow_elevenlabs is not True:
        raise PermissionError("Separate ElevenLabs consent required")
    if not reply.transcript.strip():
        raise ValueError("No assistant transcript for selected voice")
    return synthesize(voice, reply.transcript, allow_cloud=True, output_format="pcm_24000")


def save_wav(path: Path, audio: bytes) -> None:
    # Exclusive create: don't overwrite any existing recording/file.
    with path.open("xb") as f:
        with wave.open(f, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(OUTPUT_RATE)
            wav.writeframes(audio)


def main() -> int:
    p = argparse.ArgumentParser(description="ZAVI AI — Gemini Live voice turn")
    p.add_argument("--model", default=os.environ.get("GEMINI_LIVE_MODEL"))
    p.add_argument("--allow-cloud", action="store_true", help="Allow sending input to Gemini; may incur charges")
    p.add_argument("--mic", action="store_true")
    p.add_argument("--allow-mic", action="store_true")
    p.add_argument("--seconds", type=int, default=5)
    p.add_argument("--voice", choices=["gemini", *VOICES], default="gemini")
    p.add_argument("--allow-elevenlabs", action="store_true", help="Allow separate paid transcript synthesis")
    p.add_argument("--play", action="store_true")
    p.add_argument("--output", type=Path, help="Optional new WAV file")
    args = p.parse_args()
    if not args.allow_cloud or not args.model:
        p.error("--allow-cloud and --model or GEMINI_LIVE_MODEL are required")
    if args.mic and (not args.allow_mic or not 1 <= args.seconds <= MAX_SECONDS):
        p.error("Microphone needs --allow-mic and 1–15 seconds")
    if args.voice != "gemini" and not args.allow_elevenlabs:
        p.error("Selected ElevenLabs voice requires --allow-elevenlabs")
    try:
        if args.voice != "gemini" and not os.environ.get("ELEVENLABS_API_KEY"):
            raise RuntimeError("ELEVENLABS_API_KEY is missing")
        if args.mic:
            input("Press Enter to stream a bounded microphone capture to Gemini: ")
            reply = asyncio.run(live_turn(model=args.model, audio=microphone_chunks(args.seconds, allow_mic=True), allow_cloud=True))
        else:
            reply = asyncio.run(live_turn(model=args.model, text=input("Send text to Gemini: "), allow_cloud=True))
        print(json.dumps({"heard": reply.heard, "reply": reply.transcript}, ensure_ascii=False))
        audio = reply.audio
        if args.voice != "gemini":
            if input("Type SPEAK to send the assistant transcript to ElevenLabs: ") != "SPEAK":
                return 1
            audio = selected_voice(reply, args.voice, allow_elevenlabs=True)
        if args.output:
            save_wav(args.output, audio)
        if args.play:
            play_pcm(audio, allowed=True)
        return 0
    except (RuntimeError, PermissionError, ValueError, OSError, EOFError) as exc:
        print(json.dumps({"error": type(exc).__name__}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
