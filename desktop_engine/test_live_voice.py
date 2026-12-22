import asyncio
from contextlib import asynccontextmanager
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace as NS
import unittest
from unittest.mock import patch, Mock
import wave

from live_voice import CONFIG, LiveReply, live_turn, microphone_chunks, selected_voice, save_wav
from voices import synthesize


def message(**kwargs):
    return NS(server_content=NS(**kwargs))


class Session:
    def __init__(self, messages):
        self.messages = messages
        self.sent = []
    async def send_realtime_input(self, **kwargs):
        self.sent.append(kwargs)
    async def receive(self):
        for item in self.messages:
            yield item


def mock_sdk(session):
    @asynccontextmanager
    async def connect(**kwargs):
        assert kwargs["config"] == CONFIG
        yield session
    factory = Mock(return_value=NS(aio=NS(live=NS(connect=connect))))
    types = NS(Blob=lambda **kwargs: NS(**kwargs), ActivityStart=lambda: "start", ActivityEnd=lambda: "end")
    return {"google": NS(genai=NS(Client=factory, types=types)), "google.genai": NS(Client=factory, types=types)}


def response():
    return [
        message(input_transcription=NS(text="سلام"), output_transcription=NS(text="وعلیکم ")),
        message(model_turn=NS(parts=[NS(inline_data=NS(mime_type="audio/pcm;rate=24000", data=b"\x01\x02"))])),
        message(output_transcription=NS(text="السلام"), turn_complete=True),
    ]


class LiveTests(unittest.IsolatedAsyncioTestCase):
    async def test_cloud_permission_required(self):
        with self.assertRaises(PermissionError):
            await live_turn(model="gemini-live-test", text="hi")

    async def test_missing_key_denied(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                await live_turn(model="gemini-live-test", text="hi", allow_cloud=True)

    async def test_text_turn_audio_and_transcription(self):
        s = Session(response())
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-only"}), patch.dict(sys.modules, mock_sdk(s)):
            r = await live_turn(model="gemini-live-test", text="hi", allow_cloud=True)
        self.assertEqual(s.sent, [{"text": "hi"}])
        self.assertEqual(r.audio, b"\x01\x02")
        self.assertEqual(r.heard, "سلام")
        self.assertEqual(r.transcript, "وعلیکم السلام")

    async def test_mic_chunks_manual_activity(self):
        async def chunks():
            yield b"\x01\x02"
            yield b"\x03\x04"
        s = Session(response())
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-only"}), patch.dict(sys.modules, mock_sdk(s)):
            await live_turn(model="gemini-live-test", audio=chunks(), allow_cloud=True)
        self.assertEqual(s.sent[0], {"activity_start": "start"})
        self.assertEqual(s.sent[1]["audio"].mime_type, "audio/pcm;rate=16000")
        self.assertEqual(s.sent[-1], {"activity_end": "end"})

    async def test_incomplete_and_tool_response_rejected(self):
        for msgs in ([message(turn_complete=True)], [NS(tool_call=object())], [message(interrupted=True)]):
            with patch.dict(os.environ, {"GEMINI_API_KEY": "test-only"}), patch.dict(sys.modules, mock_sdk(Session(msgs))):
                with self.assertRaises(RuntimeError):
                    await live_turn(model="gemini-live-test", text="hi", allow_cloud=True)

    async def test_mic_permission_denied_before_import(self):
        with self.assertRaises(PermissionError):
            await anext(microphone_chunks(5))

    async def test_selected_voice_second_consent(self):
        reply = LiveReply(b"\x00\x00", "private microphone text", "reply")
        with patch("live_voice.synthesize") as synth:
            with self.assertRaises(PermissionError):
                selected_voice(reply, "sweety")
            synth.assert_not_called()
            synth.return_value = b"\x01\x02"
            self.assertEqual(selected_voice(reply, "sweety", allow_elevenlabs=True), b"\x01\x02")
            synth.assert_called_once_with("sweety", "reply", allow_cloud=True, output_format="pcm_24000")

    async def test_save_wav_no_overwrite(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "reply.wav"
            save_wav(target, b"\x01\x02")
            with wave.open(str(target)) as f:
                self.assertEqual(f.getframerate(), 24000)
                self.assertEqual(f.readframes(1), b"\x01\x02")
            with self.assertRaises(FileExistsError):
                save_wav(target, b"\x00\x00")

    async def test_pcm_format_restricted(self):
        with self.assertRaises(ValueError):
            synthesize("sweety", "hi", allow_cloud=True, output_format="unsupported")


if __name__ == "__main__":
    unittest.main()
