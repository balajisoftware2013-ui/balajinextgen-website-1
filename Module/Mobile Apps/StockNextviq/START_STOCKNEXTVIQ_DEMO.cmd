@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 20 or newer, then run this file again.
 pause
 exit /b 1
)
set BNX_MODE=demo
set PORT=9011
start "StockNextviq Demo Server" cmd /k node server.js
timeout /t 3 /nobreak >nul
start "" http://localhost:9011
