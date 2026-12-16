# Code Manager startup script
Write-Host "Starting Code Manager..." -ForegroundColor Green

Write-Host "Starting backend server (port 3001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\server'; node index.js"

Start-Sleep -Seconds 2

Write-Host "Starting frontend dev server (port 5174)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npx vite --port 5174"

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Code Manager started!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:5174" -ForegroundColor Yellow
Write-Host "Backend:  http://localhost:3001" -ForegroundColor Yellow
Write-Host ""
Write-Host "To stop the servers, close the two server windows." -ForegroundColor Gray
