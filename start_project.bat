@echo off
chcp 65001 > nul
title Khoi dong IELTS Speaking AI (Local)
echo ===================================================
echo     IELTS SPEAKING AI - HE THONG CHAY LOCAL
echo     Sinh vien: Le Thi Kieu Trang (MSV: 24IT280)
echo ===================================================
echo.

echo [1/2] Dang khoi dong Backend FastAPI (Port 8000)...
start "IELTS AI - Backend (Port 8000)" cmd /k "cd backend && venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"

echo [2/2] Dang khoi dong Frontend Next.js (Port 3000)...
start "IELTS AI - Frontend (Port 3000)" cmd /k "cd frontend && npm run dev"

echo.
echo ===================================================
echo   He thong dang khoi chay thanh cong!
echo   - Backend API Docs: http://localhost:8000/docs
echo   - Frontend Website : http://localhost:3000
echo   - Tai khoan Admin Demo: demo@example.com / Demo123456!
echo ===================================================
pause
