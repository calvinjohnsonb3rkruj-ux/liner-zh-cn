@echo off
setlocal
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    if "%~1"=="" (
        powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    ) else (
        powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '%*' -Verb RunAs"
    )
    exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0restore-all.ps1" %*
set "RC=%errorlevel%"
echo.
if %RC% neq 0 (
    echo [FAIL] Restore did not complete ^(exit code %RC%^).
) else (
    echo [DONE] Press any key to close this window.
)
pause
exit /b %RC%
