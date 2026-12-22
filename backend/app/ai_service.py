import base64
import json
import os
import re
import httpx
from dotenv import load_dotenv
from app.mock_ai_service import generate_mock_evaluation, generate_mock_transcript

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BACKEND_DIR, ".env"))

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
MOCK_AI = os.getenv("MOCK_AI", "true").lower() == "true"

SYSTEM_PROMPT = """You are an expert official IELTS Speaking Examiner.
Evaluate the candidate's response strictly according to the official IELTS Speaking Band Descriptors (0.0 - 9.0).

Context:
- Question: "{question_text}"
- Candidate's Transcribed Answer: "{transcript}"

Tasks:
1. Provide accurate band scores (0.0 to 9.0, rounded to nearest 0.5):
   - fluency_and_coherence, lexical_resource, grammatical_accuracy, overall_band
2. Detect grammatical and word-choice mistakes (original, corrected, explanation in Vietnamese).
3. Suggest 3-5 Band 7.5+ vocabulary replacements (original_word, recommended_upgrade, usage_example).
4. Rewrite a natural Band 8.0+ model_answer based on the candidate's ideas.

Return ONLY valid JSON:
{
  "overall_band": 6.5,
  "criteria_scores": {
    "fluency_and_coherence": 6.5,
    "lexical_resource": 6.0,
    "grammatical_accuracy": 7.0
  },
  "grammar_corrections": [{"original": "...", "corrected": "...", "explanation": "..."}],
  "vocabulary_enhancements": [{"original_word": "...", "recommended_upgrade": "...", "usage_example": "..."}],
  "model_answer": "..."
}
"""


# Làm tròn điểm về thang 0.0 - 9.0 với bước nhảy 0.5 chuẩn IELTS
def _round_band(val) -> float:
    try:
        num = max(0.0, min(9.0, float(val)))
        return round(num * 2) / 2
    except Exception:
        return 6.0


# Chuẩn hóa cấu trúc JSON kết quả chấm điểm từ AI để luôn khớp giao diện
def _normalize_result(raw: dict) -> dict:
    crit = raw.get("criteria_scores", {})
    fc = _round_band(crit.get("fluency_and_coherence", 6.0))
    lr = _round_band(crit.get("lexical_resource", 6.0))
    gra = _round_band(crit.get("grammatical_accuracy", 6.0))
    overall = _round_band(raw["overall_band"]) if raw.get("overall_band") is not None else _round_band((fc + lr + gra) / 3)
    return {
        "overall_band": overall,
        "criteria_scores": {
            "fluency_and_coherence": fc,
            "lexical_resource": lr,
            "grammatical_accuracy": gra,
        },
        "grammar_corrections": raw.get("grammar_corrections", []),
        "vocabulary_enhancements": raw.get("vocabulary_enhancements", []),
        "model_answer": raw.get("model_answer", ""),
    }


# Chuyển giọng nói thành văn bản (ưu tiên: Trình duyệt -> OpenAI Whisper -> Gemini -> Mock)
async def transcribe_audio(audio_path: str, question_text: str = "", part: int = 1, client_transcript: str = "") -> str:
    """Chuyển giọng nói thành văn bản (ưu tiên transcript trình duyệt -> Whisper -> Gemini -> Mock)."""
    cleaned = (client_transcript or "").strip()
    if len(cleaned) > 2:
        return cleaned

    if OPENAI_API_KEY.startswith("sk-") and not MOCK_AI and os.path.exists(audio_path):
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                with open(audio_path, "rb") as f:
                    res = await client.post(
                        "https://api.openai.com/v1/audio/transcriptions",
                        headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                        files={"file": (os.path.basename(audio_path), f, "audio/webm")},
                        data={"model": "whisper-1", "language": "en"},
                    )
                if res.status_code == 200 and res.json().get("text"):
                    return res.json()["text"].strip()
        except Exception:
            pass

    if GEMINI_API_KEY and os.path.exists(audio_path):
        try:
            with open(audio_path, "rb") as f:
                audio_b64 = base64.b64encode(f.read()).decode("utf-8")
            payload = {
                "contents": [{"parts": [
                    {"inline_data": {"mime_type": "audio/webm", "data": audio_b64}},
                    {"text": "Transcribe the spoken English verbatim. Output ONLY the text."},
                ]}],
                "generationConfig": {"temperature": 0.0},
            }
            async with httpx.AsyncClient(timeout=10.0) as client:
                for model in ["gemini-3.5-flash", "gemini-3.1-flash-lite"]:
                    res = await client.post(
                        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_API_KEY}",
                        json=payload,
                    )
                    if res.status_code == 200:
                        text = res.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
                        if text:
                            return text
        except Exception:
            pass

    return generate_mock_transcript(question_text, part)


# Chấm điểm IELTS Speaking (gọi OpenAI/Gemini; nếu MOCK_AI=true hoặc lỗi mạng sẽ dùng Mock)
async def evaluate_speaking(question_text: str, transcript: str) -> dict:
    """Chấm điểm IELTS Speaking (OpenAI -> Gemini -> Mock offline)."""
    if MOCK_AI or (not OPENAI_API_KEY and not GEMINI_API_KEY):
        return _normalize_result(generate_mock_evaluation(question_text, transcript))

    prompt = SYSTEM_PROMPT.replace("{question_text}", question_text).replace("{transcript}", transcript)

    if OPENAI_API_KEY.startswith("sk-"):
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [{"role": "user", "content": prompt}],
                        "response_format": {"type": "json_object"},
                        "temperature": 0.2,
                    },
                )
                if res.status_code == 200:
                    return _normalize_result(json.loads(res.json()["choices"][0]["message"]["content"]))
        except Exception:
            pass

    if GEMINI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                for model in ["gemini-3.5-flash", "gemini-3.1-flash-lite"]:
                    res = await client.post(
                        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_API_KEY}",
                        json={
                            "contents": [{"parts": [{"text": prompt}]}],
                            "generationConfig": {"response_mime_type": "application/json", "temperature": 0.2},
                        },
                    )
                    if res.status_code == 200:
                        raw = res.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
                        raw = re.sub(r"^```json\s*|\s*```$", "", raw)
                        return _normalize_result(json.loads(raw))
        except Exception:
            pass

    return _normalize_result(generate_mock_evaluation(question_text, transcript))
