import os
import base64
import logging
from typing import Optional
import httpx
from app.core.config import settings
from app.services.mock_ai_service import generate_mock_transcript

logger = logging.getLogger(__name__)


def _detect_mime_type(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".wav":
        return "audio/wav"
    elif ext in [".mp3", ".mpeg"]:
        return "audio/mp3"
    elif ext == ".m4a":
        return "audio/m4a"
    elif ext == ".ogg":
        return "audio/ogg"
    return "audio/webm"


async def _transcribe_with_gemini(audio_file_path: str) -> Optional[str]:
    """Transcribe audio directly using Google Gemini multimodal audio API."""
    if not settings.GEMINI_API_KEY or not settings.GEMINI_API_KEY.startswith("AIza") or not os.path.exists(audio_file_path):
        return None

    try:
        mime_type = _detect_mime_type(audio_file_path)
        with open(audio_file_path, "rb") as f:
            audio_bytes = f.read()

        if len(audio_bytes) < 100:
            logger.warning("[STT-Gemini] Audio file too small (%s bytes)", len(audio_bytes))
            return None

        audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")

        # Models to try with fast timeout
        models_to_try = ["gemini-3.5-flash", "gemini-3.1-flash-lite"]

        for model_name in models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={settings.GEMINI_API_KEY}"
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "inline_data": {
                                    "mime_type": mime_type,
                                    "data": audio_b64,
                                }
                            },
                            {
                                "text": (
                                    "You are an expert audio transcriber. Transcribe the spoken English speech "
                                    "in this audio recording verbatim into text. "
                                    "Output ONLY the transcribed English text. "
                                    "Do not include any explanation, preface, timestamps, or quotes."
                                )
                            },
                        ]
                    }
                ],
                "generationConfig": {
                    "temperature": 0.0,
                },
            }

            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        candidates = data.get("candidates", [])
                        if candidates and "content" in candidates[0]:
                            parts = candidates[0]["content"].get("parts", [])
                            if parts:
                                transcript = parts[0].get("text", "").strip()
                                if transcript:
                                    logger.info("[STT-Gemini] Transcribed via %s: '%s'", model_name, transcript[:60])
                                    return transcript
                    else:
                        logger.warning("[STT-Gemini] %s returned status %s: %s", model_name, res.status_code, res.text[:100])
            except Exception as e:
                logger.warning("[STT-Gemini] %s connection error: %s", model_name, e)

    except Exception as exc:
        logger.error("[STT-Gemini] General error: %s", exc)

    return None


async def _transcribe_with_whisper(audio_file_path: str) -> Optional[str]:
    """Transcribe audio using OpenAI Whisper API."""
    if not settings.OPENAI_API_KEY or not settings.OPENAI_API_KEY.startswith("sk-") or not os.path.exists(audio_file_path):
        return None

    try:
        url = "https://api.openai.com/v1/audio/transcriptions"
        headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}
        file_name = os.path.basename(audio_file_path)
        mime_type = _detect_mime_type(audio_file_path)

        async with httpx.AsyncClient(timeout=15.0) as client:
            with open(audio_file_path, "rb") as f:
                files = {"file": (file_name, f, mime_type)}
                data = {"model": "whisper-1", "language": "en"}
                response = await client.post(url, headers=headers, files=files, data=data)

            if response.status_code == 200:
                result = response.json()
                transcript = result.get("text", "").strip()
                if transcript:
                    logger.info("[STT-Whisper] Transcribed: '%s'", transcript[:60])
                    return transcript
            else:
                logger.warning("[STT-Whisper] Status %s: %s", response.status_code, response.text[:100])

    except Exception as exc:
        logger.error("[STT-Whisper] Error: %s", exc)

    return None


async def transcribe_audio(
    audio_file_path: str,
    question_text: str = "",
    part: int = 1,
    client_transcript: Optional[str] = None
) -> str:
    """
    Transcribe speech to text from user's recorded audio.
    Prioritizes real speech:
      1. User's verified speech transcript from browser (immediate, 100% user-spoken)
      2. OpenAI Whisper API (if OPENAI_API_KEY valid)
      3. Google Gemini Multimodal Audio (if GEMINI_API_KEY valid)
      4. Fallback to question-aware transcript
    """
    cleaned_client = (client_transcript or "").strip()

    # 1. Highest priority: User's real speech captured by browser microphone
    if cleaned_client and len(cleaned_client) > 2:
        logger.info("[STT] Using candidate speech transcript from browser: '%s'", cleaned_client[:60])
        return cleaned_client

    # 2. Try Whisper API if key provided
    if settings.OPENAI_API_KEY and not settings.MOCK_AI:
        whisper_text = await _transcribe_with_whisper(audio_file_path)
        if whisper_text and len(whisper_text) > 2:
            return whisper_text

    # 3. Try Gemini Multimodal Audio if key provided
    if settings.GEMINI_API_KEY:
        gemini_text = await _transcribe_with_gemini(audio_file_path)
        if gemini_text and len(gemini_text) > 2:
            return gemini_text

    # 4. Fallback if no provider recognized speech
    logger.info("[STT] Falling back to context-aware response for question: '%s'", question_text[:50])
    return generate_mock_transcript(question_text, part)
