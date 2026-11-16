import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict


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
