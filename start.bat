@echo off
echo ========================================
echo   Hotel Management System - Start
echo ========================================
echo.

echo [1/2] Starting Backend (port 3000)...
start "Hotel Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"

timeout /t 2 /nobreak >nul

echo [2/2] Starting Frontend (port 8888)...
start "Hotel Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Services started! Visit: http://localhost:8888
echo Close the windows to stop services.
echo.
pause
