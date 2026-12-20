# Same connector for Windows without Node.js (uses built-in PowerShell).
$tally = 'http://127.0.0.1:9000/'
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add('http://127.0.0.1:7070/')
try { $l.Start() } catch { Write-Host 'Connector is already running, or port 7070 is busy.'; exit }
Write-Host 'Tally connector running on http://127.0.0.1:7070 . Keep this window open.'
while ($l.IsListening) {
  $c = $l.GetContext(); $rq = $c.Request; $rs = $c.Response
  $rs.Headers.Add('Access-Control-Allow-Origin','*'); $rs.Headers.Add('Access-Control-Allow-Methods','GET,POST,OPTIONS')
  $rs.Headers.Add('Access-Control-Allow-Headers','*'); $rs.Headers.Add('Access-Control-Allow-Private-Network','true')
  try {
    if ($rq.HttpMethod -eq 'OPTIONS') { $rs.StatusCode = 204 }
    elseif ($rq.Url.AbsolutePath -eq '/ping') { $b=[Text.Encoding]::UTF8.GetBytes('ok tallysync'); $rs.OutputStream.Write($b,0,$b.Length) }
    elseif ($rq.Url.AbsolutePath -eq '/raw' -and $rq.HttpMethod -eq 'POST') {
      $sr = New-Object IO.StreamReader($rq.InputStream, [Text.Encoding]::UTF8); $body = $sr.ReadToEnd()
      try {
        $wc = New-Object Net.WebClient; $wc.Encoding = [Text.Encoding]::UTF8; $wc.Headers['Content-Type']='text/xml; charset=utf-8'
        $out = $wc.UploadString($tally, $body)
      } catch { $rs.StatusCode = 502; $out = 'Cannot reach Tally on port 9000. In Tally: F1 Help > Settings > Connectivity > Client/Server configuration > Server or Both, port 9000.' }
      $b=[Text.Encoding]::UTF8.GetBytes($out); $rs.ContentType='text/plain; charset=utf-8'; $rs.OutputStream.Write($b,0,$b.Length)
    } else { $rs.StatusCode = 404 }
  } catch {}
  $rs.Close()
}
