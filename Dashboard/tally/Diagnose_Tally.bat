@echo off
setlocal EnableExtensions
title Smart TallySync - Diagnose and fix
cd /d "%~dp0"
set "DIR=%~dp0"
echo ============================================
echo  Smart TallySync: auto diagnose and fix
echo ============================================
echo.

if not exist "%DIR%server.js" (
  echo [X] server.js is folder mein nahi hai. Poora zip Extract All karke yahin se chalao.
  pause
  exit /b 1
)

set "NODE="
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE set "NODE=%%i"
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if not defined NODE (
  echo [X] Node.js install nahi hai. Install_Auto_Start.bat chalao, wo khud install karega.
  pause
  exit /b 1
)
echo [OK] Node.js mila: %NODE%

if not exist "%DIR%open_tallysync.vbs" (
  echo [..] Auto start install nahi tha, ab install kar raha hoon...
  call "%DIR%Install_Auto_Start.bat"
  exit /b 0
)
echo [OK] Windows ke saath auto start installed hai.

curl -s http://127.0.0.1:7070/ping 2>nul | find "ok" >nul
if errorlevel 1 (
  echo [..] Connector band tha, start kar raha hoon...
  start "" wscript.exe "%DIR%run_connector_hidden.vbs"
  timeout /t 4 >nul
)
curl -s http://127.0.0.1:7070/ping 2>nul | find "ok" >nul
if errorlevel 1 (
  echo [X] Connector start nahi hua. Error:
  echo ------------------------------------------------
  "%NODE%" "%DIR%server.js"
  echo ------------------------------------------------
  pause
  exit /b 1
)
echo [OK] Connector chal raha hai (port 7070).
echo.
echo --- Tally status ---
curl -s http://127.0.0.1:7070/status
echo.
echo.
tasklist /FI "IMAGENAME eq tally*" 2>nul | find /i "tally" >nul
if errorlevel 1 (
  echo [X] Tally open nahi hai. TallyPrime kholo aur company load karo.
) else (
  echo [OK] Tally open hai.
)
netstat -ano | findstr /R /C:":9000 .*LISTENING" >nul
if errorlevel 1 (
  echo [X] Tally ka port 9000 band hai.
  echo     Tally mein: F1 Help - Settings - Connectivity - Client/Server configuration
  echo     TallyPrime acts as = Both, Port = 9000. Phir Tally band karke dobara kholo, company open karo.
) else (
  echo [OK] Tally port 9000 par sun raha hai.
)
echo.
echo Sab theek ho to app khul raha hai...
start "" http://127.0.0.1:7070/
pause
