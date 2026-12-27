@echo off
chcp 65001 >nul
title Code Manager

echo ========================================
echo   Code Manager - Starting...
echo ========================================
echo.

REM Check if node is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

REM Configure g++ path
echo [1/3] Checking g++ configuration...
powershell -ExecutionPolicy Bypass -File "%~dp0setup-gpp.ps1"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to configure g++ path.
    pause
    exit /b 1
)
echo.

REM Start backend
echo [2/3] Starting backend server...
start "CodeManager-Backend" /min cmd /c "cd /d %~dp0server && node index.js"

REM Wait for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend (if in dev mode) or just open browser
echo [3/3] Opening browser...
start http://localhost:3001

echo.
echo ========================================
echo   Code Manager is running!
echo   URL: http://localhost:3001
echo ========================================
echo.
echo You can close this window.
echo To stop the server, close the "CodeManager-Backend" window.
echo.
pause
