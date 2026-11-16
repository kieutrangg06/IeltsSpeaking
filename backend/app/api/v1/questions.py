from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload
from app.api import deps
from app.models.question import Question
from app.models.topic import Topic
from app.schemas.question import QuestionResponse, TopicResponse

router = APIRouter()


@router.get("/topics", response_model=List[TopicResponse])
def get_topics(
    part: Optional[int] = Query(None, ge=1, le=3, description="Filter by IELTS Part 1, 2, or 3"),
    db: Session = Depends(deps.get_db)
):
    """Retrieve IELTS topics filtered by part."""
    query = db.query(Topic)
    if part is not None:
        query = query.filter(Topic.part == part)
    return query.order_by(Topic.id.asc()).all()


@router.get("", response_model=List[QuestionResponse])
def get_questions(
    part: Optional[int] = Query(None, ge=1, le=3, description="Filter questions by Part (1, 2, 3)"),
    topic_id: Optional[int] = Query(None, description="Filter questions by Topic ID"),
    search: Optional[str] = Query(None, description="Search questions by text keyword"),
    db: Session = Depends(deps.get_db)
):
    """Retrieve questions with flexible filtering by part, topic, and keyword."""
    query = db.query(Question).options(joinedload(Question.topic))
    
    if part is not None:
        query = query.join(Topic).filter(Topic.part == part)
    if topic_id is not None:
        query = query.filter(Question.topic_id == topic_id)
    if search:
        search_filter = f"%{search.strip()}%"
        query = query.filter(Question.question_text.ilike(search_filter))
        
    return query.order_by(Question.id.asc()).all()


@router.get("/{question_id}", response_model=QuestionResponse)
def get_question_detail(
    question_id: int,
    db: Session = Depends(deps.get_db)
):
    """Get single question details including cue card points and sample ideas."""
    question = db.query(Question).options(joinedload(Question.topic)).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Question with ID {question_id} was not found."
        )
    return question

