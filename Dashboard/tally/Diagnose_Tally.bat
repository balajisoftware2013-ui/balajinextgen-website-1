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
  echo [X] server.js is not in this folder. Extract the whole zip and run this from there.
  pause
  exit /b 1
)

set "NODE="
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE set "NODE=%%i"
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if not defined NODE if exist "%LOCALAPPDATA%\SmartTallySync\node.exe" set "NODE=%LOCALAPPDATA%\SmartTallySync\node.exe"
if not defined NODE goto setup
echo [OK] Node.js found: %NODE%
if not exist "%LOCALAPPDATA%\SmartTallySync\open_tallysync.vbs" goto setup
echo [OK] Setup and Windows auto start are done.

call :findapp
if defined APPPORT goto running
echo [..] The connector was off, starting it...
start "" wscript.exe "%LOCALAPPDATA%\SmartTallySync\run_connector_hidden.vbs"
timeout /t 4 >nul
call :findapp
if defined APPPORT goto running
echo [X] The connector did not start. Error:
echo ------------------------------------------------
"%NODE%" "%DIR%server.js"
echo ------------------------------------------------
pause
exit /b 1

:setup
echo [..] Setup is not complete, running it now...
call "%DIR%Install_Auto_Start.bat"
exit /b

:running
echo [OK] The connector is running on port %APPPORT%.
echo.
echo --- Tally status ---
curl -s http://127.0.0.1:%APPPORT%/status
echo.
echo.
tasklist /FI "IMAGENAME eq tally*" 2>nul | find /i "tally" >nul
if errorlevel 1 (
  echo [X] Tally is not open. Open TallyPrime and load your company.
) else (
  echo [OK] Tally is open.
)
netstat -ano | findstr /R /C:":9000 .*LISTENING" >nul
if errorlevel 1 (
  echo [X] Tally port 9000 is off.
  echo     In Tally: F1 Help - Settings - Connectivity - Client/Server configuration
  echo     Set TallyPrime acts as = Both, Port = 9000. Close Tally, open it again and load the company.
) else (
  echo [OK] Tally is listening on port 9000.
)
echo.
echo Opening the app...
start "" http://127.0.0.1:%APPPORT%/
pause
exit /b 0

:findapp
set "APPPORT="
for %%p in (7070 17070 27070 37070) do call :tryport %%p
exit /b
:tryport
if defined APPPORT exit /b
curl -s -m 2 http://127.0.0.1:%1/ping 2>nul | find "tallysync" >nul && set "APPPORT=%1"
exit /b
