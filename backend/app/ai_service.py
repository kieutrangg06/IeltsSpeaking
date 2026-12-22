# Dịch vụ chuyển giọng nói thành văn bản (STT) và chấm điểm IELTS Speaking bằng Google Gemini AI
import base64
import json
import os
import re
import httpx
from dotenv import load_dotenv
from fastapi import HTTPException

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BACKEND_DIR, ".env"))

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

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


# Chuyển giọng nói thành văn bản (ưu tiên: Trình duyệt -> Google Gemini Audio)
async def transcribe_audio(audio_path: str, question_text: str = "", part: int = 1, client_transcript: str = "") -> str:
    """Chuyển giọng nói thành văn bản bằng transcript trình duyệt hoặc Gemini Audio."""
    cleaned = (client_transcript or "").strip()
    if len(cleaned) > 2:
        return cleaned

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
            async with httpx.AsyncClient(timeout=15.0) as client:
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

    raise HTTPException(status_code=503, detail="Không thể nhận diện giọng nói. Vui lòng nói rõ hơn hoặc kiểm tra kết nối Gemini AI.")


# Chấm điểm IELTS Speaking bằng Google Gemini AI
async def evaluate_speaking(question_text: str, transcript: str) -> dict:
    """Chấm điểm IELTS Speaking trực tiếp qua Google Gemini."""
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Chưa cấu hình GEMINI_API_KEY trong backend/.env")

    prompt = SYSTEM_PROMPT.replace("{question_text}", question_text).replace("{transcript}", transcript)

    async with httpx.AsyncClient(timeout=15.0) as client:
        for model in ["gemini-3.5-flash", "gemini-3.1-flash-lite"]:
            try:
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
                continue

    raise HTTPException(status_code=503, detail="Dịch vụ Gemini AI đang bận hoặc mất kết nối. Vui lòng thử lại.")
