@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 20 or newer first.
 pause
 exit /b 1
)
set BNX_MODE=local
set PORT=9011
if not exist data-local\db.json if not defined BNX_ADMIN_PASSWORD (
 echo First run: set BNX_ADMIN_PASSWORD to a private password of 12 or more characters in Command Prompt, then run this file from that prompt.
 pause
 exit /b 1
)
start "StockNextviq Local Server" cmd /k node server.js
timeout /t 3 /nobreak >nul
start "" http://localhost:9011
