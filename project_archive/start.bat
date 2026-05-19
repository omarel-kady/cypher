@echo off
title Cypher Dev Environment

echo Starting Cypher Backend (port 8000)...
start "Cypher Backend" cmd /k "cd /d "%~dp0cypher-backend" && venv\Scripts\activate && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 3 /nobreak >nul

echo Starting Celery Worker...
start "Celery Worker" cmd /k "cd /d "%~dp0cypher-backend" && venv\Scripts\activate && celery -A app.tasks.celery_app worker --loglevel=info -P solo"

timeout /t 3 /nobreak >nul

echo Starting Cypher Frontend (port 5173)...
start "Cypher Frontend" cmd /k "cd /d "%~dp0cypher-frontend" && npm run dev"

echo.
echo Both servers and Celery worker are starting...
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   API Docs: http://localhost:8000/docs
echo.
echo You can close this window. The two server windows will keep running.
pause
