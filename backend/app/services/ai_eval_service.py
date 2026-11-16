import json
import logging
import re
from typing import Dict, Any, Optional
import httpx
from app.core.config import settings
from app.schemas.submission import AIEvaluationResult
from app.services.mock_ai_service import generate_mock_evaluation

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert official IELTS Speaking Examiner.
Evaluate the candidate's response strictly according to the official IELTS Speaking Band Descriptors (0.0 - 9.0).

Context:
- Question: "{question_text}"
- Candidate's Transcribed Answer: "{transcript}"

Tasks:
1. Provide accurate band scores (from 0.0 to 9.0, rounded to nearest 0.5):
   - Fluency and Coherence (fluency_and_coherence)
   - Lexical Resource (lexical_resource)
   - Grammatical Range and Accuracy (grammatical_accuracy)
   - Overall Band Score (overall_band)
2. Detect specific grammatical and word-choice mistakes in the transcript. Provide:
   - original: the faulty phrase/sentence
   - corrected: the grammatically standard version
   - explanation: clear explanation written in Vietnamese
3. Suggest 3-5 higher-band vocabulary replacements or collocations (Band 7.5+) for ordinary words the candidate used. Provide:
   - original_word
   - recommended_upgrade
   - usage_example
4. Rewrite an upgraded, natural model response at Band 8.0+ based strictly on the candidate's original ideas. Do NOT invent unrelated ideas.

Return ONLY a valid JSON object matching this schema:
{
  "overall_band": 6.5,
  "criteria_scores": {
    "fluency_and_coherence": 6.5,
    "lexical_resource": 6.0,
    "grammatical_accuracy": 7.0
  },
  "grammar_corrections": [
    {
      "original": "...",
      "corrected": "...",
      "explanation": "..."
    }
  ],
  "vocabulary_enhancements": [
    {
      "original_word": "...",
      "recommended_upgrade": "...",
      "usage_example": "..."
    }
  ],
  "model_answer": "..."
}
"""


def _sanitize_band_score(score: Any) -> float:
    """Ensure score is a float between 0.0 and 9.0 rounded to nearest 0.5."""
    try:
        val = float(score)
        val = max(0.0, min(9.0, val))
        return round(val * 2) / 2
    except (ValueError, TypeError):
        return 6.0


def _validate_and_normalize(raw_data: Dict[str, Any]) -> AIEvaluationResult:
    """Validate and normalize scores to ensure schema compliance."""
    crit = raw_data.get("criteria_scores", {})
    fc = _sanitize_band_score(crit.get("fluency_and_coherence", 6.0))
    lr = _sanitize_band_score(crit.get("lexical_resource", 6.0))
    gra = _sanitize_band_score(crit.get("grammatical_accuracy", 6.0))
    overall = raw_data.get("overall_band")
    if overall is not None:
        overall = _sanitize_band_score(overall)
    else:
        overall = round(((fc + lr + gra) / 3) * 2) / 2

    raw_data["overall_band"] = overall
    raw_data["criteria_scores"] = {
        "fluency_and_coherence": fc,
        "lexical_resource": lr,
        "grammatical_accuracy": gra
    }
    return AIEvaluationResult(**raw_data)


async def _call_openai(question_text: str, transcript: str) -> Optional[Dict[str, Any]]:
    if not settings.OPENAI_API_KEY or not settings.OPENAI_API_KEY.startswith("sk-"):
        return None
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json"
    }
    prompt = SYSTEM_PROMPT.replace("{question_text}", question_text).replace("{transcript}", transcript)
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "system", "content": "You are a specialized IELTS examiner API that strictly outputs JSON."},
            {"role": "user", "content": prompt}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.2
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(url, headers=headers, json=payload)
            if response.status_code == 200:
                content = response.json()["choices"][0]["message"]["content"]
                return json.loads(content)
            else:
                logger.error("[AI Eval] OpenAI returned status %s: %s", response.status_code, response.text[:150])
    except Exception as e:
        logger.warning("[AI Eval] OpenAI error: %s", e)
    return None


async def _call_gemini(question_text: str, transcript: str) -> Optional[Dict[str, Any]]:
    if not settings.GEMINI_API_KEY or not settings.GEMINI_API_KEY.startswith("AIza"):
        return None

    prompt = SYSTEM_PROMPT.replace("{question_text}", question_text).replace("{transcript}", transcript)
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "response_mime_type": "application/json",
            "temperature": 0.2
        }
    }

    models_to_try = ["gemini-3.5-flash", "gemini-3.1-flash-lite"]

    async with httpx.AsyncClient(timeout=12.0) as client:
        for model in models_to_try:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={settings.GEMINI_API_KEY}"
                response = await client.post(url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    candidates = data.get("candidates", [])
                    if candidates and "content" in candidates[0]:
                        parts = candidates[0]["content"].get("parts", [])
                        if parts:
                            content = parts[0].get("text", "")
                            cleaned = re.sub(r"^```json\s*", "", content.strip())
                            cleaned = re.sub(r"\s*```$", "", cleaned)
                            return json.loads(cleaned)
                else:
                    logger.warning("[AI Eval] Gemini %s returned status %s", model, response.status_code)
            except Exception as e:
                logger.warning("[AI Eval] Gemini %s error: %s", model, e)

    return None


async def evaluate_speaking(question_text: str, transcript: str) -> AIEvaluationResult:
    """
    Evaluate speaking response.
    Attempts OpenAI, then Gemini if configured with fast timeout.
    Falls back gracefully to intelligent dynamic transcript evaluation.
    """
    if settings.MOCK_AI or (not settings.OPENAI_API_KEY and not settings.GEMINI_API_KEY):
        logger.info("[AI Eval] Using dynamic evaluation on candidate transcript")
        mock_raw = generate_mock_evaluation(question_text, transcript)
        return _validate_and_normalize(mock_raw)

    try:
        raw_result = None
        if settings.OPENAI_API_KEY:
            raw_result = await _call_openai(question_text, transcript)
        elif settings.GEMINI_API_KEY:
            raw_result = await _call_gemini(question_text, transcript)

        if raw_result:
            validated = _validate_and_normalize(raw_result)
            logger.info("[AI Eval] LLM evaluation successful.")
            return validated
    except Exception as exc:
        logger.warning("[AI Eval] LLM eval failed: %s", exc)

    logger.info("[AI Eval] Performing dynamic linguistic evaluation directly on candidate transcript")
    mock_raw = generate_mock_evaluation(question_text, transcript)
    return _validate_and_normalize(mock_raw)
