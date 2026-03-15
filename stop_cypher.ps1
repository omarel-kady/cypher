# stop_cypher.ps1

Write-Host "Stopping all Cypher services..." -ForegroundColor Yellow

# Kill Node.js (Frontend)
Write-Host "Stopping Frontend (node.exe)..."
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# Kill Python (Backend & Celery)
Write-Host "Stopping Backend & Celery (python.exe)..."
Get-Process -Name "python" -ErrorAction SilentlyContinue | Stop-Process -Force

# Stop Docker containers
Write-Host "Stopping Docker containers..."
cd d:\cypher\cypher-backend
docker-compose down

Write-Host "All services stopped successfully!" -ForegroundColor Green
