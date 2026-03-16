# stop_cypher.ps1

Write-Host "Stopping all Cypher services..." -ForegroundColor Yellow

# Kill Node.js (Frontend)
Write-Host "Stopping Frontend (node.exe)..."
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# Kill Python (Backend & Celery)
Write-Host "Stopping Backend & Celery (python.exe)..."
Get-Process -Name "python" -ErrorAction SilentlyContinue | Stop-Process -Force

# Stop Redis (use taskkill to bypass access-denied on system-owned process)
Write-Host "Stopping Redis..."
taskkill /F /IM redis-server.exe 2>$null | Out-Null

Write-Host "All services stopped!" -ForegroundColor Green
Write-Host "NOTE: Stop XAMPP MySQL manually from the XAMPP Control Panel." -ForegroundColor Yellow
