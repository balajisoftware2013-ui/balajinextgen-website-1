@echo off
title Smart TallySync connector
cd /d "%~dp0"
set "NODE=node"
if exist "%~dp0node.exe" set "NODE=%~dp0node.exe"
if "%NODE%"=="node" where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Run START-HERE.bat first.
  pause
  exit /b 1
)
"%NODE%" server.js --open
echo.
echo The connector stopped. If there is an error above, send a screenshot of it.
pause
