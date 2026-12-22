import os
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

from voices import DEFAULT_VOICES, VOICES, synthesize


class VoiceTests(unittest.TestCase):
    def test_selected_presets(self):
        self.assertEqual(DEFAULT_VOICES, {"female": "sweety", "male": "amogh"})
        self.assertEqual(VOICES["sweety"].voice_id, "f3poh3XQGygThbdVuySb")
        self.assertEqual(VOICES["amogh"].voice_id, "PaU2CH1nrMpWqSLgPGXA")
        self.assertEqual(set(VOICES), {"sweety", "amogh"})

    def test_opt_in_required(self):
        with self.assertRaises(PermissionError):
            synthesize("sweety", "Hello")

    def test_invalid_voice(self):
        with self.assertRaises(ValueError):
            synthesize("other", "Hello", allow_cloud=True)

    def test_invalid_text(self):
        for text in ("", " ", "x" * 1001, None):
            with self.assertRaises(ValueError):
                synthesize("amogh", text, allow_cloud=True)

    def test_missing_key(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                synthesize("amogh", "Hello", allow_cloud=True)

    def test_mock_synthesis_both_voices(self):
        convert = Mock(side_effect=lambda **kw: iter([b"abc", b"def"]))
        factory = Mock(return_value=SimpleNamespace(text_to_speech=SimpleNamespace(convert=convert)))
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "test-only"}), patch.dict(
            sys.modules, {"elevenlabs": SimpleNamespace(ElevenLabs=factory)}
        ):
            for voice in VOICES:
                self.assertEqual(synthesize(voice, "Hello", allow_cloud=True), b"abcdef")
                self.assertEqual(convert.call_args.kwargs["voice_id"], VOICES[voice].voice_id)
                self.assertEqual(convert.call_args.kwargs["model_id"], "eleven_v3")

    def test_provider_error_redacted(self):
        factory = Mock(side_effect=Exception("private details"))
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY": "test-only"}), patch.dict(
            sys.modules, {"elevenlabs": SimpleNamespace(ElevenLabs=factory)}
        ):
            with self.assertRaisesRegex(RuntimeError, "^ElevenLabs speech request failed$"):
                synthesize("sweety", "Hello", allow_cloud=True)


if __name__ == "__main__":
    unittest.main()
