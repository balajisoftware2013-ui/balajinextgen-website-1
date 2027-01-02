@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 20 or newer, then run this file again.
 pause
 exit /b 1
)
set "BNX_MODE=demo"
set "PORT=9012"
set "BNX_DEMO_DEFAULT_INDUSTRY=retail"
set "BNX_DATA_DIR=%~dp0data-demo-industries"
set "BNX_CLOUD_URL="
set "BNX_CLOUD_TOKEN="
set "BNX_MEDIA_KEY="
set "BNX_PUBLIC_ORIGIN="
start "InvenNex Industry Demo Server" cmd /k node server.js
timeout /t 3 /nobreak >nul
start "" http://localhost:9012/demo.html
