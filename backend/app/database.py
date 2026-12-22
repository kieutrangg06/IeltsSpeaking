import os
from typing import Any, Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, declared_attr, sessionmaker
from app.config import settings


class Base(DeclarativeBase):
    id: Any
    __name__: str

    @declared_attr.directive
    def __tablename__(cls) -> str:
        return cls.__name__.lower() + "s"


db_url = settings.DATABASE_URL
connect_args = {}

if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    if db_url.startswith("sqlite:///") and not db_url.startswith("sqlite:////") and ":/" not in db_url[10:]:
        backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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


def get_db() -> Generator[Session, None, None]:
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()
