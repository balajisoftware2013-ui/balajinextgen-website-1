param([ValidateSet('Register','Check','Test')][string]$Mode='Check')
$ErrorActionPreference='Stop'
$path=Join-Path $PSScriptRoot 'gateway-config.json'
$c=Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
if ($c.apiUrl -ne 'https://balaji-nextgen-api.balajisoftware2013.workers.dev/api/v1/print-gateway') { throw 'Unexpected API URL' }
if ($Mode -eq 'Test') {
  Get-Printer | Format-Table Name,DriverName,PortName,PrinterStatus -AutoSize
  Get-PrinterPort | Format-Table Name,PrinterHostAddress,PortNumber -AutoSize
  Write-Host 'Detection only. No paper printed.'
  exit 0
}
$secret=Read-Host 'Enter current Supabase user access token (not API key)' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $token=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  function Call-Gateway($body) {
    $r=Invoke-RestMethod -Uri $c.apiUrl -Method Post -Headers @{Authorization="Bearer $token"} -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 8) -TimeoutSec 25
    if ($r.success -ne $true) { throw 'Gateway request rejected' }
    return $r.data
  }
  if ($Mode -eq 'Register') {
    $client=Read-Host 'Client ID (e.g. CL00010)'
    $loc=Read-Host 'Location ID (e.g. LOC00001)'
    if ($client -notmatch '^CL[0-9]{5,12}$' -or $loc -notmatch '^LOC[0-9]{5,12}$') { throw 'Invalid client or location' }
    $r=Call-Gateway @{action='REGISTER_GATEWAY';clientId=$client;locationId=$loc;gatewayName=$env:COMPUTERNAME}
    $id=[guid]::Empty
    if ($r.success -ne $true -or $r.clientId -ne $client -or $r.locationId -ne $loc -or ![guid]::TryParse([string]$r.gatewayId,[ref]$id)) { throw 'Invalid registration response' }
    $c.clientId=$client; $c.locationId=$loc; $c.gatewayId=[string]$id
    $c | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $path -Encoding UTF8
    $r | ConvertTo-Json -Depth 8
    Write-Host 'Registration saved locally. Approval may be required.'
  } else {
    $r=Call-Gateway @{action='MY_GATEWAYS'}
    $r | ConvertTo-Json -Depth 8
    if ($c.gatewayId) {
      $match=@($r.gateways | Where-Object { $_.gatewayId -eq $c.gatewayId -and $_.clientId -eq $c.clientId -and $_.locationId -eq $c.locationId -and $_.enabled -eq $true })
      if ($match.Count -eq 1) {
        $settings=Call-Gateway @{action='GET_CONFIG';clientId=$c.clientId;locationId=$c.locationId;gatewayId=$c.gatewayId}
        $settings | ConvertTo-Json -Depth 8
      } else { Write-Host 'Gateway not approved or not accessible.' }
    }
  }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  Remove-Variable token -ErrorAction SilentlyContinue
}
Write-Host 'Verification only. No jobs claimed or printed.'
