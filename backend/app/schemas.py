import uuid
from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- User & Auth Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    target_band: float = Field(default=6.5, ge=0.0, le=9.0)


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    target_band: Optional[float] = Field(default=None, ge=0.0, le=9.0)


class UserResponse(UserBase):
    id: uuid.UUID
    is_admin: bool = False
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, description="Password at least 6 characters")
    full_name: str = Field(min_length=1, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Topic & Question Schemas ---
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


# --- Submission & Evaluation Schemas ---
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


# --- Admin Schemas ---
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
