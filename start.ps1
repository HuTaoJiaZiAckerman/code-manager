# Code Manager 启动脚本
# 使用方法: 右键 -> 使用 PowerShell 运行，或在 PowerShell 中执行 .\start.ps1

Write-Host "正在启动 Code Manager..." -ForegroundColor Green

# 启动后端服务器
Write-Host "启动后端服务器 (端口 3001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\server'; node index.js"

# 等待后端启动
Start-Sleep -Seconds 2

# 启动前端开发服务器
Write-Host "启动前端开发服务器 (端口 5174)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npx vite --port 5174"

# 等待前端启动
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Code Manager 已启动!" -ForegroundColor Green
Write-Host "前端地址: http://localhost:5174" -ForegroundColor Yellow
Write-Host "后端地址: http://localhost:3001" -ForegroundColor Yellow
Write-Host ""
Write-Host "按任意键关闭所有服务器..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# 关闭服务器
Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue
Write-Host "服务器已关闭" -ForegroundColor Red
