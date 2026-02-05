@echo off
echo ========================================
echo Starting Learn Together Project
echo ========================================
echo.

echo [1/3] Starting Docker containers...
docker-compose up -d
if %errorlevel% neq 0 (
    echo Error: Failed to start Docker containers
    pause
    exit /b 1
)
echo Docker containers started successfully!
echo.

echo [2/3] Starting Backend server...
start "Backend Server" cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak >nul
echo.

echo [3/3] Starting Frontend server...
start "Frontend Server" cmd /k "cd frontend && npm run dev"
echo.

echo ========================================
echo All services started successfully!
echo ========================================
echo.
echo Backend:  http://localhost:5001
echo Frontend: http://localhost:5174
echo RabbitMQ: http://localhost:15672 (admin/admin123)
echo.
echo Press any key to exit...
pause >nul
