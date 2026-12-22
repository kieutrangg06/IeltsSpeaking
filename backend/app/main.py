import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, engine
import app.models  # noqa: F401 - register SQLAlchemy models before create_all
from app.routes import (
    admin_router,
    auth_router,
    history_router,
    practice_router,
    profile_router,
    questions_router,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ielts_speaking_ai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    logger.info("Starting up %s. Upload dir: %s", settings.PROJECT_NAME, settings.UPLOAD_DIR)
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables verified.")
    except Exception as exc:
        logger.warning("Could not auto-create tables on startup (normal if DB not up yet): %s", exc)
    yield
    logger.info("Shutting down %s", settings.PROJECT_NAME)


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="IELTS Speaking AI Backend - Automated Rubric Scoring, Whisper STT, Feedback Engine",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [settings.CORS_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(questions_router, prefix=f"{settings.API_V1_STR}/questions", tags=["Question Bank"])
app.include_router(practice_router, prefix=f"{settings.API_V1_STR}/practice", tags=["Speaking Practice"])
app.include_router(history_router, prefix=f"{settings.API_V1_STR}/history", tags=["History & Analytics"])
app.include_router(profile_router, prefix=f"{settings.API_V1_STR}/profile", tags=["Profile"])
app.include_router(admin_router, prefix=f"{settings.API_V1_STR}/admin", tags=["Admin Management"])


@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.PROJECT_NAME,
        "status": "online",
        "mock_ai": settings.MOCK_AI,
        "docs": "/docs"
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "healthy"}
