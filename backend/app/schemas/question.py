from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict


class TopicResponse(BaseModel):
    id: int
    title: str
    part: int

    model_config = ConfigDict(from_attributes=True)


class QuestionResponse(BaseModel):
    id: int
    topic_id: int
    question_text: str
    cue_card_points: Optional[Any] = None
    sample_ideas: Optional[str] = None
    topic: Optional[TopicResponse] = None

    model_config = ConfigDict(from_attributes=True)


class QuestionDetailResponse(QuestionResponse):
    pass
