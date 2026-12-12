@echo off
setlocal
set "DIR=%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org then run this again.
  start https://nodejs.org
  pause
  exit /b 1
)
set "VBS=%DIR%run_connector_hidden.vbs"
> "%VBS%" echo CreateObject("WScript.Shell").Run "cmd /c cd /d " ^& Chr(34) ^& "%DIR%" ^& Chr(34) ^& " ^& node server.js", 0, False

rem start with Windows, no window
copy /y "%VBS%" "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\TallySync_Connector.vbs" >nul

rem page can start the connector by itself (tallysync://start)
reg add "HKCU\Software\Classes\tallysync" /ve /d "URL:TallySync" /f >nul
reg add "HKCU\Software\Classes\tallysync" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\tallysync\shell\open\command" /ve /d "wscript.exe \"%VBS%\"" /f >nul

rem desktop icon
> "%USERPROFILE%\Desktop\Smart TallySync.url" echo [InternetShortcut]
>> "%USERPROFILE%\Desktop\Smart TallySync.url" echo URL=http://127.0.0.1:7070/

rem start now and open the app
start "" wscript.exe "%VBS%"
timeout /t 3 >nul
start "" http://127.0.0.1:7070/

echo.
echo Done. The connector starts with Windows. Use the "Smart TallySync" icon on the Desktop.
pause
