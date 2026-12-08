@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
echo Applying Liner Chinese localization patch...
copy /Y "%~dp0app.asar" "C:\Program Files\liner\resources\app.asar"
if %errorlevel% equ 0 (
    echo.
    echo [OK] Patch applied successfully.
) else (
    echo.
    echo [FAIL] Could not write to C:\Program Files\liner\resources\app.asar
)
echo.
pause
