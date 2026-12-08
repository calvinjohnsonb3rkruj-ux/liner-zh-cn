@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
echo Restoring original Liner app.asar...
copy /Y "%~dp0app.asar.backup" "C:\Program Files\liner\resources\app.asar"
if %errorlevel% equ 0 (
    echo.
    echo [OK] Original restored.
) else (
    echo.
    echo [FAIL] Could not restore.
)
echo.
pause
