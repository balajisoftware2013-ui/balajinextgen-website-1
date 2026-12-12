@echo off
setlocal EnableExtensions
title Smart TallySync - Setup
cd /d "%~dp0"
set "DIR=%~dp0"

echo %DIR% | find /i "\Temp\" >nul
if not errorlevel 1 (
  echo.
  echo Do not run this from inside the zip. Right click the zip, choose Extract All, then run it from the new folder.
  pause
  exit /b 1
)
if not exist "%DIR%server.js" (
  echo server.js is missing. Keep all the files in one folder.
  pause
  exit /b 1
)

rem ---- keep a permanent copy, so the download can be deleted ----
set "APPDIR=%LOCALAPPDATA%\SmartTallySync"
if /i "%DIR%"=="%APPDIR%\" goto incopy
if not exist "%APPDIR%" mkdir "%APPDIR%"
for %%f in (server.js tally-sync-pro.html Install_Auto_Start.bat Diagnose_Tally.bat Start_Tally_Connector.bat) do if exist "%DIR%%%f" copy /y "%DIR%%%f" "%APPDIR%\%%f" >nul
if not exist "%APPDIR%\server.js" (
  echo Could not copy the files to %APPDIR%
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
if not defined NODE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE=%LocalAppData%\Programs\nodejs\node.exe"
if not defined NODE if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if defined NODE goto havenode

echo Downloading Node.js. This happens only once and needs internet...
set "NEWNODE=%DIR%node_new.exe"
curl -fL -o "%NEWNODE%" https://nodejs.org/dist/latest-v24.x/win-x64/node.exe
powershell -NoProfile -Command "$s=Get-AuthenticodeSignature -LiteralPath $env:NEWNODE; if($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notlike '*OpenJS*'){exit 1}"
if not errorlevel 1 move /y "%NEWNODE%" "%DIR%node.exe" >nul
del "%NEWNODE%" >nul 2>nul
if exist "%DIR%node.exe" set "NODE=%DIR%node.exe"
if defined NODE goto havenode
echo.
echo Node.js download failed. Check the internet, or install the LTS version from the website and run this again.
start https://nodejs.org
pause
exit /b 1

:havenode
echo Node.js: %NODE%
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
if errorlevel 1 echo WARNING: Could not add auto start: %STARTUP%

reg add "HKCU\Software\Classes\tallysync" /ve /d "URL:TallySync" /f >nul
reg add "HKCU\Software\Classes\tallysync" /v "URL Protocol" /d "" /f >nul
reg add "HKCU\Software\Classes\tallysync\shell\open\command" /ve /d "wscript.exe \"%VBS%\"" /f >nul
if errorlevel 1 echo WARNING: Could not register the tallysync:// link.

set "DESK="
for /f "delims=" %%d in ('powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')" 2^>nul') do set "DESK=%%d"
if not defined DESK set "DESK=%USERPROFILE%\Desktop"

rem ---- Desktop icon: start the connector, open Tally, then open the app ----
set "OPEN=%DIR%open_tallysync.vbs"
set "TALLYDIR="
if exist "%ProgramFiles%\TallyPrime\tally.exe" set "TALLYDIR=%ProgramFiles%\TallyPrime"
if not defined TALLYDIR if exist "C:\TallyPrime\tally.exe" set "TALLYDIR=C:\TallyPrime"
> "%OPEN%" echo Set s = CreateObject("WScript.Shell")
>> "%OPEN%" echo s.Run "wscript.exe ""%VBS%""", 0, False
>> "%OPEN%" echo On Error Resume Next
if not defined TALLYDIR goto notally
>> "%OPEN%" echo Set w = GetObject("winmgmts:\\.\root\cimv2")
>> "%OPEN%" echo If w.ExecQuery("Select * From Win32_Process Where Name='tally.exe'").Count = 0 Then
>> "%OPEN%" echo   s.CurrentDirectory = "%TALLYDIR%"
>> "%OPEN%" echo   s.Run """%TALLYDIR%\tally.exe""", 1, False
>> "%OPEN%" echo End If
:notally
>> "%OPEN%" echo found = 0
>> "%OPEN%" echo For i = 1 To 20
>> "%OPEN%" echo   For Each p In Array(7070, 17070, 27070, 37070)
>> "%OPEN%" echo     body = ""
>> "%OPEN%" echo     Set h = CreateObject("MSXML2.ServerXMLHTTP.6.0")
>> "%OPEN%" echo     h.setTimeouts 1000, 1000, 1000, 1000
>> "%OPEN%" echo     h.Open "GET", "http://127.0.0.1:" ^& p ^& "/ping", False
>> "%OPEN%" echo     h.Send
>> "%OPEN%" echo     body = h.responseText
>> "%OPEN%" echo     If body = "ok tallysync" Then found = p
>> "%OPEN%" echo     If found ^> 0 Then Exit For
>> "%OPEN%" echo   Next
>> "%OPEN%" echo   If found ^> 0 Then Exit For
>> "%OPEN%" echo   WScript.Sleep 500
>> "%OPEN%" echo Next
>> "%OPEN%" echo If found ^> 0 Then
>> "%OPEN%" echo   s.Run "http://127.0.0.1:" ^& found ^& "/"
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
if errorlevel 1 echo WARNING: Could not create the Desktop icon.
del "%LNK%" >nul 2>nul
if exist "%DESK%\Smart TallySync.lnk" del "%DESK%\Smart TallySync.url" >nul 2>nul

echo Starting the connector...
for %%p in (7070 17070 27070 37070) do for /f "tokens=5" %%k in ('netstat -ano ^| findstr /R /C:"127.0.0.1:%%p .*LISTENING"') do taskkill /F /FI "PID eq %%k" /IM node.exe >nul 2>nul
start "" wscript.exe "%VBS%"

set /a N=0
:wait
timeout /t 1 >nul
call :findapp
if defined APPPORT goto good
set /a N+=1
if %N% lss 12 goto wait

echo.
echo FAILED: the connector did not start. The error is shown below:
echo ------------------------------------------------
"%NODE%" "%DIR%server.js"
echo ------------------------------------------------
echo Please send a screenshot of this error.
pause
exit /b 1

:good
echo.
echo DONE. The connector is running on port %APPPORT% and will start with Windows.
echo Open the app with the "Smart TallySync" icon on the Desktop.
start "" http://127.0.0.1:%APPPORT%/
pause
exit /b 0

:findapp
set "APPPORT="
for %%p in (7070 17070 27070 37070) do call :tryport %%p
exit /b
:tryport
if defined APPPORT exit /b
curl -s -m 2 http://127.0.0.1:%1/ping 2>nul | find "tallysync" >nul && set "APPPORT=%1"
exit /b
