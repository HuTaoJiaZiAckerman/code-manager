@echo off
chcp 65001 >nul
echo 正在启动 Code Manager...

echo 启动后端服务器...
start "Code Manager - Backend" cmd /k "cd /d %~dp0server && node index.js"

timeout /t 2 /nobreak >nul

echo 启动前端开发服务器...
start "Code Manager - Frontend" cmd /k "cd /d %~dp0 && npx vite --port 5174"

timeout /t 3 /nobreak >nul

echo.
echo Code Manager 已启动!
echo 前端地址: http://localhost:5174
echo 后端地址: http://localhost:3001
echo.
echo 关闭此窗口不会停止服务器
echo 要停止服务器，请关闭对应的命令行窗口
pause
