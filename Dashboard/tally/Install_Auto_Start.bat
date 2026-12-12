@echo off
setlocal EnableExtensions
title Smart TallySync - Install auto start
cd /d "%~dp0"
set "DIR=%~dp0"

echo %DIR% | find /i "\Temp\" >nul
if not errorlevel 1 (
  echo.
  echo ZIP ke andar se mat chalao. Pehle zip par Right click - Extract All karo, phir folder kholke chalao.
  pause
  exit /b 1
)
if not exist "%DIR%server.js" (
  echo server.js is bat ke saath same folder mein nahi hai. Saari files ek folder mein rakho.
  pause
  exit /b 1
)

rem ---- keep a permanent copy, so the client can delete the download ----
set "APPDIR=%LOCALAPPDATA%\SmartTallySync"
if /i "%DIR%"=="%APPDIR%\" goto incopy
if not exist "%APPDIR%" mkdir "%APPDIR%"
for %%f in (server.js tally-sync-pro.html Install_Auto_Start.bat Diagnose_Tally.bat Start_Tally_Connector.bat) do if exist "%DIR%%%f" copy /y "%DIR%%%f" "%APPDIR%\%%f" >nul
if not exist "%APPDIR%\server.js" (
  echo Files copy nahi hui: %APPDIR%
  pause
  exit /b 1
)
call "%APPDIR%\Install_Auto_Start.bat"
exit /b
:incopy

rem ---- find node.exe ----
set "NODE="
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODE set "NODE=%%i"
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE=%LocalAppData%\Programs\nodejs\node.exe"
if defined NODE goto havenode

if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if defined NODE goto havenode
echo Node.js download ho raha hai (ek hi baar, internet chahiye)...
set "NEWNODE=%DIR%node_new.exe"
curl -fL -o "%NEWNODE%" https://nodejs.org/dist/latest-v24.x/win-x64/node.exe
powershell -NoProfile -Command "$s=Get-AuthenticodeSignature -LiteralPath $env:NEWNODE; if($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notlike '*OpenJS*'){exit 1}"
if not errorlevel 1 move /y "%NEWNODE%" "%DIR%node.exe" >nul
del "%NEWNODE%" >nul 2>nul
if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if defined NODE goto havenode
echo.
echo Node.js download nahi hua. Internet check karo, ya website se LTS install karke ye file dobara chalao.
start https://nodejs.org
pause
exit /b 1

:havenode
echo Node: %NODE%
set "VBS=%DIR%run_connector_hidden.vbs"
> "%VBS%" echo Set s = CreateObject("WScript.Shell")
>> "%VBS%" echo s.CurrentDirectory = "%DIR%"
>> "%VBS%" echo Do
>> "%VBS%" echo   code = s.Run("""%NODE%"" ""%DIR%server.js""", 0, True)
>> "%VBS%" echo   If code = 3 Then Exit Do
>> "%VBS%" echo   WScript.Sleep 5000
>> "%VBS%" echo Loop

set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
copy /y "%VBS%" "%STARTUP%\TallySync_Connector.vbs" >nul
if errorlevel 1 echo WARNING: Startup folder mein copy nahi hua: %STARTUP%

reg add "HKCU\Software\Classes\tallysync" /ve /d "URL:TallySync" /f >nul
reg add "HKCU\Software\Classes\tallysync" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\tallysync\shell\open\command" /ve /d "wscript.exe \"%VBS%\"" /f >nul
if errorlevel 1 echo WARNING: tallysync:// link register nahi hua.

set "DESK="
for /f "delims=" %%d in ('powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')" 2^>nul') do set "DESK=%%d"
if not defined DESK set "DESK=%USERPROFILE%\Desktop"
rem ---- Desktop icon: start the connector (if not running), wait for it, then open the app ----
set "OPEN=%DIR%open_tallysync.vbs"
> "%OPEN%" echo Set s = CreateObject("WScript.Shell")
>> "%OPEN%" echo s.Run "wscript.exe ""%VBS%""", 0, False
>> "%OPEN%" echo On Error Resume Next
set "TALLYDIR="
if exist "%ProgramFiles%\TallyPrime\tally.exe" set "TALLYDIR=%ProgramFiles%\TallyPrime"
if not defined TALLYDIR if exist "C:\TallyPrime\tally.exe" set "TALLYDIR=C:\TallyPrime"
if not defined TALLYDIR goto notally
>> "%OPEN%" echo Set w = GetObject("winmgmts:\\.\root\cimv2")
>> "%OPEN%" echo If w.ExecQuery("Select * From Win32_Process Where Name='tally.exe'").Count = 0 Then
>> "%OPEN%" echo   s.CurrentDirectory = "%TALLYDIR%"
>> "%OPEN%" echo   s.Run """%TALLYDIR%\tally.exe""", 1, False
>> "%OPEN%" echo End If
:notally
>> "%OPEN%" echo For i = 1 To 30
>> "%OPEN%" echo   ok = 0
>> "%OPEN%" echo   Set h = CreateObject("MSXML2.ServerXMLHTTP.6.0")
>> "%OPEN%" echo   h.Open "GET", "http://127.0.0.1:7070/ping", False
>> "%OPEN%" echo   h.Send
>> "%OPEN%" echo   ok = h.Status
>> "%OPEN%" echo   If ok = 200 Then Exit For
>> "%OPEN%" echo   WScript.Sleep 500
>> "%OPEN%" echo Next
>> "%OPEN%" echo If ok = 200 Then
>> "%OPEN%" echo   s.Run "http://127.0.0.1:7070/"
>> "%OPEN%" echo Else
>> "%OPEN%" echo   MsgBox "Smart TallySync did not start. Run Diagnose_Tally.bat in the TallySync folder."
>> "%OPEN%" echo End If

set "LNK=%TEMP%\tallysync_link.vbs"
> "%LNK%" echo Set s = CreateObject("WScript.Shell")
>> "%LNK%" echo Set l = s.CreateShortcut("%DESK%\Smart TallySync.lnk")
>> "%LNK%" echo l.TargetPath = "wscript.exe"
>> "%LNK%" echo l.Arguments = """%OPEN%"""
>> "%LNK%" echo l.Save
cscript //nologo "%LNK%"
if errorlevel 1 echo WARNING: Desktop icon nahi bana.
del "%LNK%" >nul 2>nul
if exist "%DESK%\Smart TallySync.lnk" del "%DESK%\Smart TallySync.url" >nul 2>nul

echo Connector start kar raha hoon...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:"127.0.0.1:7070 .*LISTENING"') do taskkill /F /FI "PID eq %%p" /IM node.exe >nul 2>nul
start "" wscript.exe "%VBS%"

set /a N=0
:wait
timeout /t 1 >nul
curl -s http://127.0.0.1:7070/ping 2>nul | find "ok" >nul
if not errorlevel 1 goto good
set /a N+=1
if %N% lss 12 goto wait

echo.
echo FAILED: connector start nahi hua. Neeche error dikhega:
echo ------------------------------------------------
"%NODE%" "%DIR%server.js"
echo ------------------------------------------------
echo Is error ka screenshot bhejo.
pause
exit /b 1

:good
echo.
echo DONE. Connector chal raha hai aur Windows ke saath auto start hoga.
echo Desktop par "Smart TallySync" icon se kholo.
start "" http://127.0.0.1:7070/
pause
