# Điểm khởi chạy chính của Backend FastAPI
import os
from contextlib import asynccontextmanager  # Quản lý sự kiện khi server bật/tắt (lifespan)
from fastapi import FastAPI                   # Tạo ứng dụng web API chính
from fastapi.middleware.cors import CORSMiddleware  # Mở CORS cho Frontend (:3000) gọi Backend (:8000)
from fastapi.staticfiles import StaticFiles   # Phục vụ file tĩnh (phát lại audio trong uploads/)

from app.database import BACKEND_DIR, init_db
from app.routes import router

UPLOAD_DIR = os.path.join(BACKEND_DIR, "uploads")


# Hàm chạy tự động khi server bật lên (tạo thư mục uploads và 4 bảng SQLite)
@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    init_db()
    yield

# Khởi tạo ứng dụng FastAPI chính (Uvicorn chạy biến app này) và tự sinh tài liệu /docs
app = FastAPI(title="IELTS Speaking AI", version="1.0.0", lifespan=lifespan)

# Cho phép Frontend (cổng 3000) gọi API sang Backend (cổng 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,   # Cho phép gửi kèm Header xác thực (Authorization: Bearer <token>)
    allow_methods=["*"],      # Cho phép mọi phương thức HTTP (GET, POST, PUT, DELETE...)
    allow_headers=["*"],      # Cho phép mọi Header gửi lên (Content-Type, Authorization...)
)

# Mở thư mục /uploads thành đường dẫn web để trình duyệt phát lại file ghi âm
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
