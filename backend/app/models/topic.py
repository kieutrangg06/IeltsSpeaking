from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, index=True)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    part: Mapped[int] = mapped_column(Integer, nullable=False, index=True)  # 1, 2, or 3

    questions = relationship("Question", back_populates="topic", cascade="all, delete-orphan")

