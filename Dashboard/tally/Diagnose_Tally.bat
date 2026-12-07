@echo off
title Smart TallySync - connection check
cd /d "%~dp0"
call "%~dp0node_path.cmd"
if not defined NODE (
  echo Node.js was not found. Double-click Setup_Tally_Sync.bat first.
  pause
  exit /b 1
)
"%NODE%" tally-connector.js --diagnose
echo.
pause
