import os
import uuid
import shutil
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session, joinedload
from app.api import deps
from app.core.config import settings
from app.models.user import User
from app.models.question import Question
from app.models.submission import Submission
from app.schemas.submission import SubmissionResponse
from app.services.stt_service import transcribe_audio
from app.services.ai_eval_service import evaluate_speaking

logger = logging.getLogger(__name__)
router = APIRouter()

ALLOWED_MIME_TYPES = {
    "audio/webm",
    "audio/wav",
    "audio/wave",
    "audio/x-wav",
    "audio/mp3",
    "audio/mpeg",
    "audio/ogg",
    "audio/m4a",
    "audio/mp4",
    "audio/x-m4a",
    "application/octet-stream"
}
MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB


@router.post("/submit", response_model=SubmissionResponse, status_code=status.HTTP_201_CREATED)
async def submit_speaking(
    question_id: int = Form(...),
    audio_file: UploadFile = File(...),
    client_transcript: Optional[str] = Form(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """
    Submit audio recording for an IELTS Speaking question.
    Executes STT -> AI Scoring & Feedback -> Database save.
    """
    # 1. Validate question exists
    question = db.query(Question).options(joinedload(Question.topic)).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Question with ID {question_id} does not exist."
        )

    # 2. Validate MIME type
    content_type = audio_file.content_type or "audio/webm"
    if content_type.lower() not in ALLOWED_MIME_TYPES and not content_type.startswith("audio/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{content_type}'. Please upload WebM, WAV, or MP3 audio."
        )

    # 3. Create upload directory and safe filename
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(audio_file.filename or "")[1]
    if not ext:
        ext = ".webm"
    unique_filename = f"{uuid.uuid4()}{ext}"
    saved_file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    # 4. Save uploaded audio stream with size check
    bytes_read = 0
    try:
        with open(saved_file_path, "wb") as buffer:
            while chunk := await audio_file.read(1024 * 1024):  # 1MB chunks
                bytes_read += len(chunk)
                if bytes_read > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail="Audio file size exceeds the 25MB limit."
                    )
                buffer.write(chunk)
    except HTTPException:
        if os.path.exists(saved_file_path):
            os.remove(saved_file_path)
        raise
    except Exception as exc:
        if os.path.exists(saved_file_path):
            os.remove(saved_file_path)
        logger.error("[Practice Submit] Failed to save audio file: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save uploaded audio file."
        )

    part = question.topic.part if question.topic else 1

    # 5. Pipeline Step 1: Speech-to-Text
    try:
        transcript = await transcribe_audio(
            audio_file_path=saved_file_path,
            question_text=question.question_text,
            part=part,
            client_transcript=client_transcript
        )
    except Exception as exc:
        logger.error("[Practice Submit] STT failed: %s", exc)
        transcript = "I could not fully catch the speech due to an audio error."

    # 6. Pipeline Step 2: AI Scoring & Feedback
    eval_result = await evaluate_speaking(
        question_text=question.question_text,
        transcript=transcript
    )

    # 7. Store submission in database
    relative_audio_path = f"/uploads/{unique_filename}"
    submission = Submission(
        user_id=current_user.id,
        question_id=question.id,
        audio_path=relative_audio_path,
        transcript=transcript,
        overall_band=eval_result.overall_band,
        fluency_score=eval_result.criteria_scores.fluency_and_coherence,
        lexical_score=eval_result.criteria_scores.lexical_resource,
        grammar_score=eval_result.criteria_scores.grammatical_accuracy,
        feedback_json=eval_result.model_dump(),
        model_answer=eval_result.model_answer
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)

    # Reload with question relationship
    submission = db.query(Submission).options(
        joinedload(Submission.question).joinedload(Question.topic)
    ).filter(Submission.id == submission.id).first()

    return submission

