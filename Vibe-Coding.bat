@echo off
echo Starting Vibe Coding...
echo.

REM Open VS Code with Cypher
echo Opening VS Code...
start "" "code" "D:\cypher"

REM Wait a moment
ping -n 2 127.0.0.1 >nul

REM Open Windows Terminal with Ubuntu and Claude
echo Opening Claude in WSL...
start "" "wt" -p Ubuntu bash -lc "cd /mnt/d/cypher && claude"

REM Wait a moment
ping -n 2 127.0.0.1 >nul

REM Open PowerShell with npm run dev
echo Opening PowerShell with npm run dev...
start powershell -NoExit -Command "cd D:\cypher; npm run dev"

echo.
echo Vibe Coding started!
timeout /t 3
