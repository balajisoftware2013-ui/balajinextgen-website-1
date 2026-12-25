@echo off
cd /d "%~dp0"
start "" http://localhost:9010
node tally-bridge.js
pause
