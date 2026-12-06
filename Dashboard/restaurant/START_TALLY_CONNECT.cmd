@echo off
cd /d "%~dp0"
py -3 BNX_Tally_Connector.py
if errorlevel 1 pause
