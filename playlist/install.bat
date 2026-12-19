@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)
set "TARGET=C:\Program Files\liner\resources\app.asar"
set "SRC=%~dp0app.asar"
set "BAK=%~dp0app.asar.backup"
if not exist "%SRC%" (
    echo [FAIL] app.asar not found next to this script.
    pause
    exit /b 1
)
if not exist "%BAK%" (
    echo Backing up current app.asar...
    copy /Y "%TARGET%" "%BAK%" >nul
)
echo Applying Liner Chinese lyrics patch...
copy /Y "%SRC%" "%TARGET%"
if %errorlevel% equ 0 (
    echo.
    echo [OK] Lyrics patch applied successfully. Restart Liner to take effect.
) else (
    echo.
    echo [FAIL] Could not write to %TARGET%
)
echo.
pause
