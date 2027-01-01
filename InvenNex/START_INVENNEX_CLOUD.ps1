$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Get-Secret([string]$Prompt) {
  $secure = Read-Host $Prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
$env:BNX_MODE = 'local'
$env:BNX_CLOUD_URL = Read-Host 'Worker HTTPS origin (https://...workers.dev)'
$env:BNX_CLOUD_TOKEN = Get-Secret 'Cloud storage API token'
$env:BNX_MEDIA_KEY = Get-Secret 'Original 64-character media encryption key'
$env:BNX_ADMIN_EMAIL = Read-Host 'Admin email (required for first setup)'
$env:BNX_ADMIN_PASSWORD = Get-Secret 'Admin password (12+ characters, used only on empty D1)'
try {
  node cloud/maintenance.js health
  if ($LASTEXITCODE -ne 0) { throw 'Worker health check failed. Verify schema and token.' }
  node server.js
} finally {
  Remove-Item Env:BNX_ADMIN_PASSWORD,Env:BNX_CLOUD_TOKEN,Env:BNX_MEDIA_KEY -ErrorAction SilentlyContinue
}
