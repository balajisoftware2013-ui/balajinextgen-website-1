@echo off
title Tally Connector - keep this window open
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 ( node tally-connector.js ) else ( powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tally-connector.ps1" )
pause
