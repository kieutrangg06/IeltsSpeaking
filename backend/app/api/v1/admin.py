from typing import List, Optional, Any
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from app.api import deps
from app.models.user import User
from app.models.topic import Topic
from app.models.question import Question
from app.models.submission import Submission
from app.schemas.question import QuestionResponse, TopicResponse

router = APIRouter()


# Schemas for Admin
class TopicCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    part: int = Field(ge=1, le=3)


class TopicUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=150)
    part: Optional[int] = Field(None, ge=1, le=3)


class QuestionCreate(BaseModel):
    topic_id: int
    question_text: str = Field(min_length=5)
    cue_card_points: Optional[List[str]] = None
    sample_ideas: Optional[str] = None


class QuestionUpdate(BaseModel):
    topic_id: Optional[int] = None
    question_text: Optional[str] = Field(None, min_length=5)
    cue_card_points: Optional[List[str]] = None
    sample_ideas: Optional[str] = None


class AdminStatsResponse(BaseModel):
    total_users: int
    total_topics: int
    total_questions: int
    total_submissions: int
    average_system_band: float


class AdminUserItem(BaseModel):
    id: str
    email: str
    full_name: str
    target_band: float
    is_admin: bool
    created_at: str
    total_submissions: int


class AdminSubmissionItem(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    question_id: int
    question_text: str
    part: int
    audio_path: str
    transcript: str
    overall_band: float
    fluency_score: float
    lexical_score: float
    grammar_score: float
    model_answer: str
    created_at: str


# 1. System Statistics
@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_stats(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_topics = db.query(func.count(Topic.id)).scalar() or 0
    total_questions = db.query(func.count(Question.id)).scalar() or 0
    total_submissions = db.query(func.count(Submission.id)).scalar() or 0
    avg_band = db.query(func.avg(Submission.overall_band)).scalar() or 0.0

    return {
        "total_users": total_users,
        "total_topics": total_topics,
        "total_questions": total_questions,
        "total_submissions": total_submissions,
        "average_system_band": round(float(avg_band), 1)
    }


# 2. User Management
@router.get("/users", response_model=List[AdminUserItem])
def get_admin_users(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        sub_count = db.query(func.count(Submission.id)).filter(Submission.user_id == u.id).scalar() or 0
        result.append({
            "id": str(u.id),
            "email": u.email,
            "full_name": u.full_name,
            "target_band": float(u.target_band),
            "is_admin": bool(getattr(u, "is_admin", False)),
            "created_at": u.created_at.isoformat() if u.created_at else "",
            "total_submissions": sub_count
        })
    return result


# 3. All Submissions Management
@router.get("/submissions", response_model=List[AdminSubmissionItem])
def get_admin_submissions(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    subs = db.query(Submission).options(
        joinedload(Submission.user),
        joinedload(Submission.question).joinedload(Question.topic)
    ).order_by(Submission.created_at.desc()).limit(100).all()

    result = []
    for s in subs:
        result.append({
            "id": str(s.id),
            "user_id": str(s.user_id),
            "user_name": s.user.full_name if s.user else "Học viên",
            "user_email": s.user.email if s.user else "demo@example.com",
            "question_id": s.question_id,
            "question_text": s.question.question_text if s.question else "Câu hỏi IELTS",
            "part": s.question.topic.part if s.question and s.question.topic else 1,
            "audio_path": s.audio_path or "",
            "transcript": s.transcript or "",
            "overall_band": float(s.overall_band or 0.0),
            "fluency_score": float(s.fluency_score or 0.0),
            "lexical_score": float(s.lexical_score or 0.0),
            "grammar_score": float(s.grammar_score or 0.0),
            "model_answer": s.model_answer or "",
            "created_at": s.created_at.isoformat() if s.created_at else ""
        })
    return result


# 4. Question & Topic CRUD
@router.post("/topics", response_model=TopicResponse, status_code=status.HTTP_201_CREATED)
def create_topic(
    data: TopicCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    topic = Topic(title=data.title.strip(), part=data.part)
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return topic


@router.put("/topics/{topic_id}", response_model=TopicResponse)
def update_topic(
    topic_id: int,
    data: TopicUpdate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Không tìm thấy chủ đề này.")
    if data.title is not None:
        topic.title = data.title.strip()
    if data.part is not None:
        topic.part = data.part
    db.commit()
    db.refresh(topic)
    return topic


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(
    topic_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Không tìm thấy chủ đề này.")
    # Delete associated questions
    db.query(Question).filter(Question.topic_id == topic_id).delete()
    db.delete(topic)
    db.commit()
    return None


@router.post("/questions", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED)
def create_question(
    data: QuestionCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    topic = db.query(Topic).filter(Topic.id == data.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Chủ đề được chọn không tồn tại.")

    question = Question(
        topic_id=data.topic_id,
        question_text=data.question_text.strip(),
        cue_card_points=data.cue_card_points,
        sample_ideas=data.sample_ideas.strip() if data.sample_ideas else None
    )
    db.add(question)
    db.commit()
    db.refresh(question)

    return db.query(Question).options(joinedload(Question.topic)).filter(Question.id == question.id).first()


@router.put("/questions/{question_id}", response_model=QuestionResponse)
def update_question(
    question_id: int,
    data: QuestionUpdate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi này.")

    if data.topic_id is not None:
        topic = db.query(Topic).filter(Topic.id == data.topic_id).first()
        if not topic:
            raise HTTPException(status_code=404, detail="Chủ đề mới không tồn tại.")
        q.topic_id = data.topic_id

    if data.question_text is not None:
        q.question_text = data.question_text.strip()
    if data.cue_card_points is not None:
        q.cue_card_points = data.cue_card_points
    if data.sample_ideas is not None:
        q.sample_ideas = data.sample_ideas.strip()

    db.commit()
    db.refresh(q)
    return db.query(Question).options(joinedload(Question.topic)).filter(Question.id == q.id).first()


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_admin_user)
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi này.")
    # Delete associated submissions
    db.query(Submission).filter(Submission.question_id == question_id).delete()
    db.delete(q)
    db.commit()
    return None
