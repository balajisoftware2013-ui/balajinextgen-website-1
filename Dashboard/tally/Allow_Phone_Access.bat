@echo off
title Smart TallySync - allow phone access
net session >nul 2>&1
if errorlevel 1 (
  echo Asking Windows for permission once...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
netsh advfirewall firewall delete rule name="Smart TallySync Phone" >nul 2>&1
netsh advfirewall firewall add rule name="Smart TallySync Phone" dir=in action=allow protocol=TCP localport=7071 profile=any remoteip=LocalSubnet >nul
if errorlevel 1 (
  echo Could not add the rule. Right-click this file and choose Run as administrator.
) else (
  echo.
  echo Done. Phones on the same Wi-Fi can now reach Smart TallySync on port 7071.
  echo On the phone open the address shown in Smart TallySync under "Use on phone".
)
echo.
pause
