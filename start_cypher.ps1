# start_cypher.ps1

Write-Host "===============================" -ForegroundColor Cyan
Write-Host "   Starting Cypher Platform    " -ForegroundColor Cyan
Write-Host "===============================" -ForegroundColor Cyan
Write-Host ""

# 0. Start XAMPP MySQL if not already running
Write-Host "[0/3] Checking MySQL..." -ForegroundColor Yellow
$mysqlRunning = Get-Process -Name "mysqld" -ErrorAction SilentlyContinue
if ($mysqlRunning) {
    Write-Host "      MySQL is already running." -ForegroundColor Green
} else {
    Write-Host "      MySQL not running. Starting via XAMPP..." -ForegroundColor DarkYellow
    $mysqlStart = "C:\xampp\mysql_start.bat"
    if (Test-Path $mysqlStart) {
        Start-Process "cmd.exe" -ArgumentList "/c `"$mysqlStart`"" -WindowStyle Minimized
    } else {
        # Fallback: start mysqld directly
        Start-Process "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList "--defaults-file=C:\xampp\mysql\bin\my.ini" -WindowStyle Minimized
    }
    # Wait for MySQL to be ready on port 3306
    Write-Host "      Waiting for MySQL on port 3306..." -ForegroundColor DarkYellow
    $mysqlTimeout = 30
    $mysqlElapsed = 0
    do {
        Start-Sleep -Seconds 1
        $mysqlElapsed++
        $tcpClient = New-Object System.Net.Sockets.TcpClient
        try {
            $tcpClient.Connect("127.0.0.1", 3306)
            if ($tcpClient.Connected) {
                Write-Host "      MySQL is ready! ($mysqlElapsed s)" -ForegroundColor Green
                $tcpClient.Close()
                break
            }
        } catch {}
        finally { $tcpClient.Dispose() }
        if ($mysqlElapsed -ge $mysqlTimeout) {
            Write-Host "      MySQL did not start in ${mysqlTimeout}s. Start XAMPP manually and retry." -ForegroundColor Red
            exit 1
        }
    } while ($true)
}

Write-Host ""

# 1. Start Celery Worker in a new window
Write-Host "[1/3] Starting Celery Worker..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\celery -A app.tasks.celery_app worker --loglevel=info --pool=solo"

# 2. Start FastAPI Backend in a new window
Write-Host "[2/3] Starting FastAPI Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-backend; .\venv\Scripts\python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

# Wait for backend to be ready on port 8000 (up to 30 seconds)
Write-Host "      Waiting for backend to be ready..." -ForegroundColor DarkYellow
$timeout = 30
$elapsed = 0
do {
    Start-Sleep -Seconds 1
    $elapsed++
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 1 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            Write-Host "      Backend is ready! ($elapsed s)" -ForegroundColor Green
            break
        }
    } catch {}
    if ($elapsed -ge $timeout) {
        Write-Host "      Backend did not respond in ${timeout}s - check the backend window for errors." -ForegroundColor Red
        break
    }
} while ($true)

Write-Host ""

# 3. Start Vite Frontend in a new window
Write-Host "[3/3] Starting React Frontend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd d:\cypher\cypher-frontend; npm run dev"

Write-Host ""
Write-Host "All services launched!" -ForegroundColor Green
Write-Host "Frontend:    http://localhost:5173" -ForegroundColor Green
Write-Host "Backend API: http://localhost:8000/docs" -ForegroundColor Green
Write-Host "PHPMyAdmin:  http://localhost/phpmyadmin" -ForegroundColor Green
Write-Host ""
