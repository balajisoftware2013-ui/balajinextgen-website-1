@echo off
setlocal
set "DIR=%~dp0"
if not exist "%DIR%Start_Tally_Connector.bat" (
  echo Put this file in the SAME folder as Start_Tally_Connector.bat and run it again.
  pause
  exit /b 1
)
set "VBS=%DIR%run_connector_hidden.vbs"
> "%VBS%" echo CreateObject("WScript.Shell").Run Chr(34) ^& "%DIR%Start_Tally_Connector.bat" ^& Chr(34), 0, False

rem 1. start with Windows (no window)
copy /y "%VBS%" "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\TallySync_Connector.vbs" >nul

rem 2. let the page start it by itself (tallysync://start)
reg add "HKCU\Software\Classes\tallysync" /ve /d "URL:TallySync" /f >nul
reg add "HKCU\Software\Classes\tallysync" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\tallysync\shell\open\command" /ve /d "wscript.exe \"%VBS%\"" /f >nul

rem 3. start it now
start "" wscript.exe "%VBS%"

echo.
echo Done. The connector now starts with Windows and the page can start it itself.
echo Open Smart TallySync from http://127.0.0.1:7070 and it will connect.
pause
