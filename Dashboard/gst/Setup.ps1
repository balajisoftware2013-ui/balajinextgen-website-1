$ErrorActionPreference = 'Stop'
$dest = Join-Path $env:LOCALAPPDATA 'BalajiNextGenGST'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'gst.html') $dest -Force
foreach ($file in @('gst.ico','gst-icon-192.png','gst-icon-512.png','gst.webmanifest','gst-sw.js')) { Copy-Item (Join-Path $PSScriptRoot $file) $dest -Force }
$icon = Join-Path $dest 'gst.ico'
$desktop = [Environment]::GetFolderPath('Desktop')
$shortcut = Join-Path $desktop 'Balaji NextGen GST.url'
$url = ([System.Uri](Join-Path $dest 'gst.html')).AbsoluteUri
Set-Content -Path $shortcut -Value "[InternetShortcut]`r`nURL=$url`r`nIconFile=$icon`r`nIconIndex=0" -Encoding ASCII
Write-Host 'Desktop shortcut created. Open Balaji NextGen GST from your desktop.'
