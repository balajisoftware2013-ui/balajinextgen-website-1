$ErrorActionPreference = "Stop"
$folder = $PSScriptRoot
$source = Join-Path $folder "worker-old.js"
$target = Join-Path $folder "worker.js"
if (!(Test-Path -LiteralPath $source)) { throw "worker-old.js not found in $folder" }
$code = [IO.File]::ReadAllText($source)
if ($code.Contains('if (path === "/api/v1/print-gateway")')) { throw "Print gateway already present" }
$patch = @'
      // BNX859 V6: secure print gateway (existing RPC and CORS)
      if (path === "/api/v1/print-gateway") {
        if (request.method !== "POST") return fail("METHOD_NOT_ALLOWED", 405);
        const match = String(request.headers.get("Authorization") || "").match(/^Bearer\s+(\S+)$/i);
        if (!match || !validToken(match[1])) return fail("AUTHENTICATION_REQUIRED", 401);
        const token = match[1];
        const body = await readBody(request);
        const action = String(body.action || "").trim().toUpperCase();
        const clientId = String(body.clientId || "").trim();
        const locationId = String(body.locationId || "").trim();
        const gatewayId = String(body.gatewayId || "").trim();
        const uuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ""));
        const allowed = ["REGISTER_GATEWAY","MY_GATEWAYS","GATEWAY_STATUS","GET_CONFIG","CLAIM_PRINT","FINISH_PRINT","RECOVER_PRINT"];
        if (!allowed.includes(action)) return fail("INVALID_PRINT_ACTION",400);
        if (action !== "MY_GATEWAYS" && (!validClient(clientId) || !validLocation(locationId)))
          return fail("VALID_CLIENT_AND_LOCATION_REQUIRED",400);
        if (!["REGISTER_GATEWAY","MY_GATEWAYS"].includes(action) && !uuid(gatewayId))
          return fail("VALID_GATEWAY_ID_REQUIRED",400);
        const scope = {p_client_id:clientId,p_location_id:locationId,p_gateway_id:gatewayId};
        let name, params;
        switch(action) {
          case "REGISTER_GATEWAY": {
            const gatewayName = String(body.gatewayName || "").trim();
            if (gatewayName.length < 3 || gatewayName.length > 100) return fail("INVALID_GATEWAY_NAME",400);
            name="bnx859_register_gateway_v1";
            params={p_client_id:clientId,p_location_id:locationId,p_gateway_name:gatewayName};
            break;
          }
          case "MY_GATEWAYS": name="bnx859_my_gateways_v1"; params={}; break;
          case "GATEWAY_STATUS": name="bnx859_gateway_status_v1"; params=scope; break;
          case "GET_CONFIG": name="bnx859_gateway_config_v1"; params=scope; break;
          case "CLAIM_PRINT": {
            const station=String(body.station || "").trim().toUpperCase();
            if (!["KITCHEN","BAR","HUKKA","BILL"].includes(station)) return fail("INVALID_PRINT_STATION",400);
            name="bnx859_claim_print_v1"; params={...scope,p_station:station,p_limit:1}; break;
          }
          case "FINISH_PRINT": {
            const result=String(body.result || "").trim().toUpperCase();
            if (!uuid(body.jobId) || !uuid(body.claimToken)) return fail("INVALID_PRINT_JOB",400);
            if (!["PRINTED","NOT_SENT","UNKNOWN"].includes(result)) return fail("INVALID_PRINT_RESULT",400);
            name="bnx859_finish_print_v1";
            params={...scope,p_job_id:body.jobId,p_claim_token:body.claimToken,p_result:result,p_error:String(body.error || "").slice(0,1000)};
            break;
          }
          case "RECOVER_PRINT": name="bnx859_recover_print_v1"; params=scope; break;
        }
        const printEnabled=env.PRINT_GATEWAY_ENABLED === "true";
        if (!printEnabled && action === "CLAIM_PRINT") return fail("PRINT_GATEWAY_DISABLED",403);
        const result=await rpc(name,params,token);
        if (!result.ok) {
          if (result.status >= 500 && ["CLAIM_PRINT","FINISH_PRINT","RECOVER_PRINT"].includes(action))
            return fail("PRINT_OUTCOME_UNCONFIRMED",result.status===504?504:502,{action,automaticReprint:false});
          return rpcError(result,"PRINT_GATEWAY_REQUEST_FAILED");
        }
        if (result.data === null || result.data?.success === false)
          return fail("INVALID_PRINT_GATEWAY_RESPONSE",502);
        return json({success:true,version:VERSION,action,clientId:clientId||null,locationId:locationId||null,
          printGatewayEnabled:printEnabled,databaseMs:result.latencyMs,latencyMs:Date.now()-start,requestId,data:result.data});
      }
'@
$marker = '// 12. ORIGINAL HEALTH API'
$index = $code.IndexOf($marker)
if ($index -lt 0 -or $index -ne $code.LastIndexOf($marker)) { throw "Router marker missing or duplicated" }
$tryIndex = $code.LastIndexOf('try {', $index)
if ($tryIndex -lt 0) { throw "Main router not found" }
$code = $code.Insert($tryIndex + 5, "`r`n" + $patch + "`r`n")
$code = $code.Replace('const VERSION = "BNX817_V1";','const VERSION = "BNX859_V6";')
if (!$code.Contains('const VERSION = "BNX859_V6";')) { throw "Unexpected worker version" }
$utf8 = New-Object System.Text.UTF8Encoding($false)
if (Get-Command node -ErrorAction SilentlyContinue) {
    $check = Join-Path $folder ("worker-check-" + [guid]::NewGuid().ToString() + ".mjs")
    try {
        [IO.File]::WriteAllText($check, $code, $utf8)
        & node --check $check
        if ($LASTEXITCODE -ne 0) { throw "Syntax check failed" }
    } finally { Remove-Item -LiteralPath $check -ErrorAction SilentlyContinue }
    Write-Host "SYNTAX CHECK PASSED" -ForegroundColor Green
} else { Write-Warning "Node.js unavailable; syntax check skipped." }
$backup = Join-Path $folder "worker-backup.js"
if (!(Test-Path -LiteralPath $backup)) { Copy-Item -LiteralPath $source -Destination $backup }
[IO.File]::WriteAllText($target, $code, $utf8)
Write-Host "BNX859 V6 WORKER GENERATED: $target" -ForegroundColor Green
notepad.exe $target
