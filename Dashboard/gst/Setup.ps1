$ErrorActionPreference = 'Stop'
$dest = Join-Path $env:LOCALAPPDATA 'BalajiNextGenGST'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'gst.html') $dest -Force
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcut = Join-Path $desktop 'Balaji NextGen GST.url'
$url = ([System.Uri](Join-Path $dest 'gst.html')).AbsoluteUri
Set-Content -Path $shortcut -Value "[InternetShortcut]`r`nURL=$url" -Encoding ASCII
Write-Host 'Desktop shortcut created. Open Balaji NextGen GST from your desktop.'
