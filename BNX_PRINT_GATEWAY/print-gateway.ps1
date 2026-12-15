param([switch]$Test)
$ErrorActionPreference = 'Stop'
$c = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'gateway-config.json') -Raw | ConvertFrom-Json
if ($Test) {
  foreach ($p in $c.printers.PSObject.Properties) {
    $tcp = New-Object System.Net.Sockets.TcpClient
    try {
      $ar = $tcp.BeginConnect([string]$p.Value.host,[int]$p.Value.port,$null,$null)
      if (!$ar.AsyncWaitHandle.WaitOne(2000)) { throw 'Connection timeout' }
      $tcp.EndConnect($ar)
      Write-Host "$($p.Name): TCP reachable (no paper printed)"
    } catch { Write-Warning "$($p.Name): $($_.Exception.Message)" }
    finally { $tcp.Dispose() }
  }
  exit 0
}
# Fail closed: deployed API does not yet expose authenticated claim/finish
# and immutable rendered print payloads. Never claim or send live jobs.
Write-Warning 'Gateway not activated: authenticated print worker API and payload renderer required.'
exit 2
