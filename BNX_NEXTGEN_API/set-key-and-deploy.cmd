@echo off
cd /d "%~dp0"
set /p "KEY=Paste the Firebase apiKey and press Enter: "
powershell -NoProfile -Command "$k=$env:KEY.Trim().Trim([char[]](34,39,44,32)); if($k -notmatch '^AIza[0-9A-Za-z_-]{35}$'){Write-Host 'This is not a complete Firebase apiKey.'; exit 1}; $q=[char]34; (Get-Content wrangler.d1-final.toml) -replace '^FIREBASE_WEB_API_KEY = .*', ('FIREBASE_WEB_API_KEY = '+$q+$k+$q) | Set-Content wrangler.d1-final.toml -Encoding ASCII"
if errorlevel 1 goto end
call npx.cmd wrangler deploy -c wrangler.d1-final.toml
:end
pause
