# Điểm khởi chạy chính của Backend FastAPI
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import BACKEND_DIR, init_db
from app.routes import router

UPLOAD_DIR = os.path.join(BACKEND_DIR, "uploads")


# Hàm chạy tự động khi server bật lên (tạo thư mục uploads và 4 bảng SQLite)
@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    init_db()
    yield


app = FastAPI(title="IELTS Speaking AI", version="1.0.0", lifespan=lifespan)

# Cho phép Frontend (cổng 3000) gọi API sang Backend (cổng 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mở thư mục /uploads để trình duyệt có thể phát lại file ghi âm .webm
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Gắn toàn bộ các route API vào tiền tố /api/v1
app.include_router(router, prefix="/api/v1")


# Endpoint kiểm tra trạng thái server
@app.get("/")
def root():
    return {"app": "IELTS Speaking AI", "status": "online", "docs": "/docs"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
