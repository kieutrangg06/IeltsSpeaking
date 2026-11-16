import uuid
from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, Field, ConfigDict
from app.schemas.question import QuestionResponse


class CriteriaScores(BaseModel):
    fluency_and_coherence: float = Field(ge=0.0, le=9.0)
    lexical_resource: float = Field(ge=0.0, le=9.0)
    grammatical_accuracy: float = Field(ge=0.0, le=9.0)


class GrammarCorrection(BaseModel):
    original: str
    corrected: str
    explanation: str


class VocabularyEnhancement(BaseModel):
    original_word: str
    recommended_upgrade: str
    usage_example: str


class AIEvaluationResult(BaseModel):
    overall_band: float = Field(ge=0.0, le=9.0)
    criteria_scores: CriteriaScores
    grammar_corrections: List[GrammarCorrection] = Field(default_factory=list)
    vocabulary_enhancements: List[VocabularyEnhancement] = Field(default_factory=list)
    model_answer: str


class SubmissionResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    question_id: int
    audio_path: str
    transcript: str
    overall_band: float
    fluency_score: float
    lexical_score: float
    grammar_score: float
    feedback_json: Any
    model_answer: str
    created_at: datetime
    question: Optional[QuestionResponse] = None

    model_config = ConfigDict(from_attributes=True)


class ProgressPoint(BaseModel):
    date: str
    submission_id: str
    question_text: str
    part: int
    overall_band: float
    fluency_score: float
    lexical_score: float
    grammar_score: float


class StatsResponse(BaseModel):
    total_practices: int
    average_band: float
    best_band: float
    current_band: float
    target_band: float
    progress_chart: List[ProgressPoint]
