@echo off
setlocal
title Smart TallySync - one-time setup
cd /d "%~dp0"
echo.
echo  Setting up Smart TallySync (one time only)...
echo.
set "NODE="
where node >nul 2>nul && set "NODE=node"
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE (
  echo  Installing Node.js (needed once). Please wait, and click Yes if Windows asks...
  winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
  if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
)
if not defined NODE (
  echo.
  echo  Node.js could not be installed automatically.
  echo  A download page will open. Install the LTS version, then double-click this setup again.
  start "" https://nodejs.org
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$w=New-Object -ComObject WScript.Shell;$s=$w.CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Smart TallySync.lnk');$s.TargetPath='%~dp0Open_TallySync.bat';$s.WorkingDirectory='%~dp0';$s.IconLocation='%SystemRoot%\System32\shell32.dll,13';$s.WindowStyle=7;$s.Save();$t=$w.CreateShortcut([Environment]::GetFolderPath('Startup')+'\Smart TallySync connector.lnk');$t.TargetPath='wscript.exe';$t.Arguments='//nologo \"%~dp0hidden.vbs\"';$t.WorkingDirectory='%~dp0';$t.WindowStyle=7;$t.Save()"
reg add "HKCU\Software\Classes\tallysync" /ve /d "URL:TallySync" /f >nul
reg add "HKCU\Software\Classes\tallysync" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\tallysync\shell\open\command" /ve /d "wscript.exe \"%~dp0hidden.vbs\"" /f >nul
echo.
echo  Done. A "Smart TallySync" icon is now on your Desktop, and it starts by itself with Windows.
echo.
echo  ONE THING TO CHECK IN TALLY (once):
echo    F1 Help ^> Settings ^> Connectivity ^> Client/Server configuration
echo    TallyPrime acts as: Both    Port: 9000      then restart Tally.
echo.
call "%~dp0Open_TallySync.bat"
pause
