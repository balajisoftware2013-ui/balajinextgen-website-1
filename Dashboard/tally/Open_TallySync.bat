@echo off
cd /d "%~dp0"
wscript.exe //nologo hidden.vbs
set /a n=0
:wait
powershell -NoProfile -Command "try{[void](Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:7070/ping)}catch{exit 1}" >nul 2>nul
if not errorlevel 1 goto ready
set /a n+=1
if %n% GEQ 20 goto fail
ping -n 2 127.0.0.1 >nul
goto wait
:ready
start "" http://127.0.0.1:7070/
exit /b 0
:fail
echo.
echo  Smart TallySync could not start its connector.
echo  Most likely Node.js is missing: double-click Setup_Tally_Sync.bat once.
echo  Last messages (connector.log):
echo.
if exist connector.log powershell -NoProfile -Command "Get-Content -Tail 8 connector.log"
echo.
pause
