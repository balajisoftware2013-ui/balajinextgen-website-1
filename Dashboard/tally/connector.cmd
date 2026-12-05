@echo off
cd /d "%~dp0"
if exist "%ProgramFiles%\nodejs\node.exe" ("%ProgramFiles%\nodejs\node.exe" tally-connector.js) else (node tally-connector.js)
