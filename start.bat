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

REM Start backend
echo [1/3] Starting backend server...
start "CodeManager-Backend" /min cmd /c "cd /d %~dp0server && node index.js"

REM Wait for backend to start
timeout /t 2 /nobreak >nul

REM Start frontend
echo [2/3] Starting frontend dev server...
start "CodeManager-Frontend" /min cmd /c "cd /d %~dp0 && npx vite --port 5174"

REM Wait for frontend to start
timeout /t 3 /nobreak >nul

REM Open browser
echo [3/3] Opening browser...
start http://localhost:5174

echo.
echo ========================================
echo   Code Manager is running!
echo   URL: http://localhost:5174
echo ========================================
echo.
echo You can close this window.
echo To stop the servers, close the "CodeManager-Backend" and "CodeManager-Frontend" windows.
echo.
pause
