"""User-selected ElevenLabs voice presets and opt-in local TTS adapter.

Importing this module never contacts ElevenLabs. A trusted local caller must
explicitly allow cloud synthesis; model output cannot authorize paid requests.
"""
from dataclasses import dataclass
import os
from types import MappingProxyType


@dataclass(frozen=True)
class Voice:
    name: str
    gender: str
    voice_id: str
    preview_url: str


VOICES = MappingProxyType({
    "sweety": Voice("Sweety", "female", "f3poh3XQGygThbdVuySb",
                    "https://storage.googleapis.com/eleven-public-prod/database/workspace/514d94e9241c48e8b7905375729c436f/voices/f3poh3XQGygThbdVuySb/SMFUATKChVQZ5oEFcO3M.mp3"),
    "amogh": Voice("Amogh", "male", "PaU2CH1nrMpWqSLgPGXA",
                   "https://storage.googleapis.com/eleven-public-prod/database/workspace/514d94e9241c48e8b7905375729c436f/voices/PaU2CH1nrMpWqSLgPGXA/oeYjig1ODFH8zCJPk83f.mp3"),
})

DEFAULT_VOICES = MappingProxyType({"female": "sweety", "male": "amogh"})


def synthesize(voice: str, text: str, *, allow_cloud: bool = False,
               output_format: str = "mp3_44100_128") -> bytes:
    """Return MP3 or 24 kHz PCM audio. This provider call can consume credits."""
    if allow_cloud is not True:
        raise PermissionError("Cloud speech requires explicit local consent")
    if not isinstance(voice, str) or voice not in VOICES:
        raise ValueError("Choose sweety or amogh")
    if not isinstance(text, str) or not text.strip() or len(text) > 1000:
        raise ValueError("Speech text must contain 1–1000 characters")
    if output_format not in ("mp3_44100_128", "pcm_24000"):
        raise ValueError("Unsupported output format")
    api_key = os.environ.get("ELEVENLABS_API_KEY")
    if not api_key:
        raise RuntimeError("Configure ELEVENLABS_API_KEY securely on this device")
    from elevenlabs import ElevenLabs

    try:
        client = ElevenLabs(api_key=api_key, timeout=30)
        chunks = client.text_to_speech.convert(
            text=text, voice_id=VOICES[voice].voice_id,
            model_id="eleven_v3", output_format=output_format,
        )
        output = bytearray()
        for chunk in chunks:
            output.extend(chunk)
            if len(output) > 10 * 1024 * 1024:
                raise RuntimeError("Speech response exceeded local limit")
        if output_format == "pcm_24000" and len(output) % 2:
            raise RuntimeError("Invalid PCM response")
        if not output:
            raise RuntimeError("Empty speech response")
        return bytes(output)
    except Exception:
        # Provider exceptions may contain request or credential details.
        raise RuntimeError("ElevenLabs speech request failed") from None
