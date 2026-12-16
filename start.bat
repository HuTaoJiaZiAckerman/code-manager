@echo off
echo Starting Code Manager...

echo Starting backend server (port 3001)...
start "CodeManager-Backend" cmd /k "cd /d %~dp0server && node index.js"

timeout /t 2 /nobreak >nul

echo Starting frontend dev server (port 5174)...
start "CodeManager-Frontend" cmd /k "cd /d %~dp0 && npx vite --port 5174"

timeout /t 3 /nobreak >nul

echo.
echo Code Manager started!
echo Frontend: http://localhost:5174
echo Backend:  http://localhost:3001
echo.
echo You can close this window now.
echo To stop the servers, close the two server windows.
pause
