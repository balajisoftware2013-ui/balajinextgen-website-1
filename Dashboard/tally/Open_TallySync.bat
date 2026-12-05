@echo off
cd /d "%~dp0"
wscript.exe //nologo hidden.vbs
ping -n 3 127.0.0.1 >nul
start "" http://127.0.0.1:7070/
