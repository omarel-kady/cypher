# start_cypher.ps1

Write-Host "===============================" -ForegroundColor Cyan
Write-Host "   Starting Cypher Platform    " -ForegroundColor Cyan
Write-Host "===============================" -ForegroundColor Cyan

# 1. Start Docker (MySQL & Redis)
Write-Host "`n[1/4] Starting Database and Redis (Docker)..." -ForegroundColor Yellow
cd d:\cypher\cypher-backend
docker-compose up -d

# Wait a few seconds for DB to be ready
Start-Sleep -Seconds 3

# 2. Start Celery Worker in a new window
Write-Host "[2/4] Starting Celery Worker..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\celery -A app.tasks.celery_app worker --loglevel=info --pool=solo"

# 3. Start FastAPI Backend in a new window
Write-Host "[3/4] Starting FastAPI Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

# 4. Start Vite Frontend in a new window
Write-Host "[4/4] Starting React Frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-frontend; npm run dev"

Write-Host "`nAll services have been launched in separate windows!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "Backend API: http://localhost:8000/docs`n" -ForegroundColor Green
