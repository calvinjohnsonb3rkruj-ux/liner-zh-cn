@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
set "TARGET=C:\Program Files\liner\resources\app.asar"
set "BAK=%~dp0app.asar.backup"
if not exist "%BAK%" (
    echo [FAIL] app.asar.backup not found. Nothing to restore.
    pause
    exit /b 1
)
echo Restoring app.asar (version before lyrics patch)...
copy /Y "%BAK%" "%TARGET%"
if %errorlevel% equ 0 (
    echo.
    echo [OK] Original restored.
) else (
    echo.
    echo [FAIL] Could not restore.
)
echo.
pause
