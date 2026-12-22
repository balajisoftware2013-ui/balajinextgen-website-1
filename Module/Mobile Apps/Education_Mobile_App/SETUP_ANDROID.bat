@echo off
cd /d "%~dp0"
call npm install || exit /b 1
if not exist android call npx cap add android || exit /b 1
call npx capacitor-assets generate --android || exit /b 1
call npx cap sync android || exit /b 1
call npx cap open android
pause
