import uuid
from datetime import datetime, timezone
from typing import Any
from sqlalchemy import Integer, String, Text, Numeric, DateTime, ForeignKey, Uuid, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Submission(Base):
    __tablename__ = "submissions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    question_id: Mapped[int] = mapped_column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), index=True, nullable=False)
    audio_path: Mapped[str] = mapped_column(String(500), nullable=False)
    transcript: Mapped[str] = mapped_column(Text, nullable=False)
    
    overall_band: Mapped[float] = mapped_column(Numeric(2, 1), nullable=False)
    fluency_score: Mapped[float] = mapped_column(Numeric(2, 1), nullable=False)
    lexical_score: Mapped[float] = mapped_column(Numeric(2, 1), nullable=False)
    grammar_score: Mapped[float] = mapped_column(Numeric(2, 1), nullable=False)
    
    feedback_json: Mapped[Any] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=False
    )
    model_answer: Mapped[str] = mapped_column(Text, nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
        nullable=False
    )

    user = relationship("User", back_populates="submissions")
    question = relationship("Question", back_populates="submissions")

