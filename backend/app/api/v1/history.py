import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from app.api import deps
from app.models.user import User
from app.models.question import Question
from app.models.submission import Submission
from app.schemas.submission import SubmissionResponse, StatsResponse, ProgressPoint

router = APIRouter()


@router.get("/submissions", response_model=List[SubmissionResponse])
def get_user_submissions(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """Retrieve historical practice submissions for the logged in user."""
    submissions = (
        db.query(Submission)
        .options(joinedload(Submission.question).joinedload(Question.topic))
        .filter(Submission.user_id == current_user.id)
        .order_by(Submission.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return submissions


@router.get("/submissions/{submission_id}", response_model=SubmissionResponse)
def get_submission_detail(
    submission_id: uuid.UUID,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """Get single submission evaluation details."""
    submission = (
        db.query(Submission)
        .options(joinedload(Submission.question).joinedload(Question.topic))
        .filter(Submission.id == submission_id, Submission.user_id == current_user.id)
        .first()
    )
    if not submission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Submission not found."
        )
    return submission


@router.get("/stats", response_model=StatsResponse)
def get_user_stats(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """Retrieve statistical performance analytics and progress history for charting."""
    submissions = (
        db.query(Submission)
        .options(joinedload(Submission.question).joinedload(Question.topic))
        .filter(Submission.user_id == current_user.id)
        .order_by(Submission.created_at.asc())
        .all()
    )

    total_practices = len(submissions)
    if total_practices == 0:
        return StatsResponse(
            total_practices=0,
            average_band=0.0,
            best_band=0.0,
            current_band=0.0,
            target_band=float(current_user.target_band),
            progress_chart=[]
        )

    bands = [float(s.overall_band) for s in submissions]
    average_band = round(sum(bands) / total_practices, 1)
    best_band = max(bands)
    current_band = float(submissions[-1].overall_band)

    chart_points: List[ProgressPoint] = []
    for s in submissions:
        part_num = s.question.topic.part if (s.question and s.question.topic) else 1
        q_text = s.question.question_text if s.question else "Speaking Task"
        chart_points.append(
            ProgressPoint(
                date=s.created_at.strftime("%b %d, %H:%M"),
                submission_id=str(s.id),
                question_text=q_text[:35] + "..." if len(q_text) > 35 else q_text,
                part=part_num,
                overall_band=float(s.overall_band),
                fluency_score=float(s.fluency_score),
                lexical_score=float(s.lexical_score),
                grammar_score=float(s.grammar_score)
            )
        )

    return StatsResponse(
        total_practices=total_practices,
        average_band=average_band,
        best_band=best_band,
        current_band=current_band,
        target_band=float(current_user.target_band),
        progress_chart=chart_points
    )

