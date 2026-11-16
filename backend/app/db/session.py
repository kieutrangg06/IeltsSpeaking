import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

db_url = settings.DATABASE_URL
connect_args = {}

if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    # If relative path, resolve to backend folder for consistency across working directories
    if db_url.startswith("sqlite:///") and not db_url.startswith("sqlite:////") and ":/" not in db_url[10:]:
        backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        rel_sub = db_url[10:].lstrip("./\\")
        abs_db = os.path.join(backend_root, rel_sub).replace("\\", "/")
        db_url = f"sqlite:///{abs_db}"
else:
    connect_args = {"connect_timeout": 3}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()
