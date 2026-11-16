@echo off
chcp 65001 > nul
title Seed Database - IELTS Speaking AI
echo ===================================================
echo     KHOI TAO DU LIEU MAU (SEED DATABASE)
echo ===================================================
echo.
cd backend
venv\Scripts\python.exe seed.py
echo.
echo Hoan tat khoi tao du lieu mau!
pause
