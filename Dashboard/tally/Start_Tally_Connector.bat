@echo off
title Smart TallySync connector
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org then run this again.
  pause
  exit /b 1
)
node server.js %*
echo.
echo Connector band ho gaya. Upar ka error dekho.
pause
