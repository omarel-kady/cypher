# start_cypher.ps1

Write-Host "===============================" -ForegroundColor Cyan
Write-Host "   Starting Cypher Platform    " -ForegroundColor Cyan
Write-Host "===============================" -ForegroundColor Cyan

# 1. Start Celery Worker in a new window
Write-Host "`n[1/3] Starting Celery Worker..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\celery -A app.tasks.celery_app worker --loglevel=info --pool=solo"

# 2. Start FastAPI Backend in a new window
Write-Host "[2/3] Starting FastAPI Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

# 3. Start Vite Frontend in a new window
Write-Host "[3/3] Starting React Frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-frontend; npm run dev"

Write-Host "`nAll services launched!" -ForegroundColor Green
Write-Host "NOTE: Make sure XAMPP MySQL is running." -ForegroundColor Yellow
Write-Host "Frontend:    http://localhost:5173" -ForegroundColor Green
Write-Host "Backend API: http://localhost:8000/docs" -ForegroundColor Green
Write-Host "PHPMyAdmin:  http://localhost/phpmyadmin`n" -ForegroundColor Green
