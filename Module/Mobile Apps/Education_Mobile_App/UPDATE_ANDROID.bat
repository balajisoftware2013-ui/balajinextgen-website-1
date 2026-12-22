@echo off
cd /d "%~dp0"
call npx cap sync android
if errorlevel 1 (echo Sync failed & pause & exit /b 1)
echo Sync successful. Build APK in Android Studio.
pause
