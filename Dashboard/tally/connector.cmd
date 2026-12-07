@echo off
cd /d "%~dp0"
call "%~dp0node_path.cmd"
if not defined NODE (
  echo Node.js was not found on this PC. Double-click Setup_Tally_Sync.bat once to install it.
  exit /b 1
)
"%NODE%" tally-connector.js
