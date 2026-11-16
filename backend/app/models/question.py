from typing import Optional, Any
from sqlalchemy import Integer, Text, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, index=True)
    topic_id: Mapped[int] = mapped_column(Integer, ForeignKey("topics.id", ondelete="CASCADE"), index=True, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    cue_card_points: Mapped[Optional[Any]] = mapped_column(
        JSON().with_variant(JSONB, "postgresql"),
        nullable=True
    )
    sample_ideas: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    topic = relationship("Topic", back_populates="questions")
    submissions = relationship("Submission", back_populates="question", cascade="all, delete-orphan")

