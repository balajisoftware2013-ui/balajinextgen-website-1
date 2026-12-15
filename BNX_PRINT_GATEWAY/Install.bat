@echo off
powershell.exe -NoProfile -File "%~dp0print-gateway.ps1" -Mode Register
set "RC=%ERRORLEVEL%"
pause
exit /b %RC%
