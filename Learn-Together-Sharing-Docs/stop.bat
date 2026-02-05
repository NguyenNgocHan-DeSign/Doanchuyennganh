@echo off
echo ========================================
echo Stopping Learn Together Project
echo ========================================
echo.

echo [1/2] Stopping Docker containers...
docker-compose down
echo Docker containers stopped!
echo.

echo [2/2] Killing Node processes...
taskkill /F /IM node.exe 2>nul
if %errorlevel% equ 0 (
    echo Node processes stopped!
) else (
    echo No Node processes found.
)
echo.

echo ========================================
echo All services stopped successfully!
echo ========================================
echo.
pause
