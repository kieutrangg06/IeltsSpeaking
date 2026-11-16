from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate

router = APIRouter()


@router.get("", response_model=UserResponse)
def get_user_profile(
    current_user: User = Depends(deps.get_current_user)
):
    """Retrieve logged in user's profile."""
    return current_user


@router.put("", response_model=UserResponse)
def update_user_profile(
    profile_in: UserUpdate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    """Update profile information (e.g. full_name, target_band)."""
    if profile_in.full_name is not None:
        current_user.full_name = profile_in.full_name.strip()
    if profile_in.target_band is not None:
        current_user.target_band = profile_in.target_band
        
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user

