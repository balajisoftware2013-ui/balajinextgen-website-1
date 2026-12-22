@echo off
cd /d "%~dp0"
call npm ci || exit /b 1
call npx cap sync android || exit /b 1
call npx cap open android
pause
