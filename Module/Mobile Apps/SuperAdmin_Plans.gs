// ════════════════════════════════════════════════════════════════════════════════
// SUPER ADMIN — CLIENT PLANS (list / extend / change plan)
// DROP-IN BLOCK for Code.gs · works on CLIENT_REGISTRY (the row LOGIN reads)
//
// ONE EDIT in code.gs (no switch lines needed):
//   Find   function doPost(e){        (near the top of code.gs, ~line 108)
//   Change to   function doPostMain_(e){        ← only the name changes, nothing else
// This file then provides the new doPost(e): it handles SA_LIST_CLIENTS / SA_UPDATE_CLIENT
// and passes every other action straight to doPostMain_(e) unchanged.
//
// SETUP:
//   1. Project Settings → Script properties → add  SA_USER  and  SA_PASS  (your Super Admin login).
//   2. Rename doPost → doPostMain_ in code.gs (above). Save all files.
//   3. Select saSelfTest → Run → Execution log must say "OK — N clients".
//   4. Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy.
// ════════════════════════════════════════════════════════════════════════════════

// ── ROUTER: wraps your existing doPost without touching its switch ───────────
function doPost(e){
  let req = null;
  try{ req = JSON.parse(e.postData.contents); }catch(err){ /* not JSON: let the main handler report it */ }
  if(req && req.action === 'SA_LIST_CLIENTS'){
    return saJson_(saListClients(req));
  }
  if(req && req.action === 'SA_UPDATE_CLIENT'){
    const lock = LockService.getScriptLock();
    try{
      lock.waitLock(30000);
      return saJson_(saUpdateClient(req));
    }catch(err){
      return saJson_({success:false, message:String(err && err.message || err)});
    }finally{
      try{ lock.releaseLock(); }catch(x){}
    }
  }
  return doPostMain_(e);
}
function saJson_(o){
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function saAuth_(req){
  const p = PropertiesService.getScriptProperties();
  const u = p.getProperty('SA_USER'), w = p.getProperty('SA_PASS');
  if(!u || !w) throw new Error('SA_USER / SA_PASS are not set in Script properties');
  const ok = String(req.saUser||'').trim().toLowerCase() === String(u).trim().toLowerCase()
          && String(req.saPass||'') === String(w);
  if(!ok){ Utilities.sleep(1500); throw new Error('Unauthorized'); }   // slows brute-force guessing
}

// Same parsing LOGIN uses (new Date(...)); falls back to dd-mm-yyyy text if that fails.
function saExpiryMs_(v){
  if (v instanceof Date) return v.getTime();
  let t = new Date(v).getTime();
  if (isNaN(t)) {
    const m = String(v||'').trim().match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (m) t = new Date(+m[3], +m[2]-1, +m[1], +(m[4]||0), +(m[5]||0), +(m[6]||0)).getTime();
  }
  return isNaN(t) ? 0 : t;
}

function saRegistryCols_(sh){
  const h = getHeaderIndexMap_(sh);
  ['CLIENT_ID','PLAN_NAME','EXPIRY_DATE'].forEach(function(k){
    if(h[k] === undefined) throw new Error('CLIENT_REGISTRY is missing column ' + k);
  });
  return h;
}

function saListClients(req){
  try{
    saAuth_(req);
    const sh = sheet(USER_SECURITY_SHEET_ID, 'CLIENT_REGISTRY');
    if(!sh || sh.getLastRow() < 2) return {success:true, clients:[]};
    const h = saRegistryCols_(sh);
    const rows = sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).getValues();

    // mobile: CLIENT_REGISTRY.MOBILE_NO first, CLIENT_MASTER.PHONE as fallback
    const phoneById = {};
    if(h['MOBILE_NO'] === undefined){
      try{
        const cm = sheet(USER_SECURITY_SHEET_ID, 'CLIENT_MASTER');
        if(cm && cm.getLastRow() >= 2){
          const ch = getHeaderIndexMap_(cm);
          if(ch['CLIENT_ID'] !== undefined && ch['PHONE'] !== undefined){
            cm.getRange(2, 1, cm.getLastRow()-1, cm.getLastColumn()).getValues().forEach(function(r){
              phoneById[String(r[ch['CLIENT_ID']]).trim()] = String(r[ch['PHONE']] || '');
            });
          }
        }
      }catch(e){ logError('saListClients:phones', e.toString()); }
    }

    const clients = [];
    rows.forEach(function(r, i){
      const id = String(r[h['CLIENT_ID']] || '').trim();
      if(!id) return;
      clients.push({
        rowKey: i + 2,                       // sheet row number — unique even if a CLIENT_ID is duplicated
        clientId: id,
        bizName: h['COMPANY_NAME'] !== undefined ? String(r[h['COMPANY_NAME']] || '') : '',
        mobile: h['MOBILE_NO'] !== undefined ? String(r[h['MOBILE_NO']] || '') : (phoneById[id] || ''),
        plan: String(r[h['PLAN_NAME']] || 'TRIAL').toUpperCase(),
        trialEnd: saExpiryMs_(r[h['EXPIRY_DATE']]),
        status: h['LICENSE_STATUS'] !== undefined ? String(r[h['LICENSE_STATUS']] || '')
              : (h['STATUS'] !== undefined ? String(r[h['STATUS']] || '') : '')
      });
    });
    return {success:true, clients: clients};
  }catch(e){
    return {success:false, message:String(e && e.message || e)};
  }
}

function saUpdateClient(req){
  try{
    saAuth_(req);
    const id = String(req.clientId || '').trim();
    if(!id) throw new Error('clientId required');

    const sh = sheet(USER_SECURITY_SHEET_ID, 'CLIENT_REGISTRY');
    if(!sh || sh.getLastRow() < 2) throw new Error('CLIENT_REGISTRY is empty');
    const h = saRegistryCols_(sh);
    const data = sh.getRange(2, 1, sh.getLastRow()-1, sh.getLastColumn()).getValues();

    let ri = -1;
    const rk = Number(req.rowKey);
    if(rk >= 2 && rk - 2 < data.length && String(data[rk-2][h['CLIENT_ID']]).trim() === id){
      ri = rk - 2;                                                   // exact row from the panel
    } else {
      for(let i = 0; i < data.length; i++){
        if(String(data[i][h['CLIENT_ID']]).trim() === id){ ri = i; break; }
      }
    }
    if(ri < 0) throw new Error('Client not found: ' + id);

    const row = data[ri];
    let plan = String(row[h['PLAN_NAME']] || 'TRIAL').toUpperCase();
    let endMs = saExpiryMs_(row[h['EXPIRY_DATE']]);

    if(req.plan){
      const p = String(req.plan).trim().toUpperCase();
      if(!/^[A-Z0-9_]{2,20}$/.test(p)) throw new Error('Plan name: 2-20 letters/numbers (e.g. TRIAL, GROWTH, ENTERPRISE)');
      plan = p;
    }
    if(req.extendDays !== undefined && req.extendDays !== null){
      const d = Number(req.extendDays);
      if(!isFinite(d) || d <= 0 || d > 3660) throw new Error('extendDays must be between 1 and 3660');
      endMs = Math.max(endMs, Date.now()) + d * 86400000;            // expired clients count from today
    }
    if(req.trialEnd !== undefined && req.trialEnd !== null){
      const t = Number(req.trialEnd);
      if(!isFinite(t) || t < Date.now() - 86400000) throw new Error('trialEnd must be a future date');
      endMs = t;
    }
    if(plan !== 'TRIAL' && endMs <= Date.now()) endMs = Date.now() + 365 * 86400000;   // a paid plan must not stay expired

    const rowNum = ri + 2;
    sh.getRange(rowNum, h['PLAN_NAME'] + 1).setValue(plan);
    sh.getRange(rowNum, h['EXPIRY_DATE'] + 1).setValue(new Date(endMs).toISOString());   // same format registerClient writes
    ['LICENSE_STATUS','STATUS'].forEach(function(col){
      if(h[col] !== undefined && String(row[h[col]] || '').toUpperCase() === 'EXPIRED'){
        sh.getRange(rowNum, h[col] + 1).setValue('ACTIVE');
      }
    });

    // keep CLIENT_MASTER.PLAN in step (best effort — LOGIN does not read it)
    try{
      const cm = sheet(USER_SECURITY_SHEET_ID, 'CLIENT_MASTER');
      if(cm && cm.getLastRow() >= 2){
        const ch = getHeaderIndexMap_(cm);
        if(ch['CLIENT_ID'] !== undefined && ch['PLAN'] !== undefined){
          const cmRows = cm.getRange(2, 1, cm.getLastRow()-1, cm.getLastColumn()).getValues();
          for(let i = 0; i < cmRows.length; i++){
            if(String(cmRows[i][ch['CLIENT_ID']]).trim() === id){ cm.getRange(i+2, ch['PLAN']+1).setValue(plan); break; }
          }
        }
      }
    }catch(e){ logError('saUpdateClient:clientMaster', 'clientId=' + id + ' | ' + e.toString()); }

    SpreadsheetApp.flush();
    logAuditEntry(USER_SECURITY_SHEET_ID, 'SA_UPDATE_CLIENT', 'CLIENT_REGISTRY', id,
      'row=' + rowNum + ' | plan=' + plan + ' | ends=' + new Date(endMs).toISOString() +
      (req.extendDays ? ' | +' + req.extendDays + 'd' : ''), 'SUCCESS');
    return {success:true, clientId:id, rowKey:rowNum, plan:plan, trialEnd:endMs};
  }catch(e){
    return {success:false, message:String(e && e.message || e)};
  }
}

// ── SELF-TEST ────────────────────────────────────────────────────────────────
// Select saSelfTest in the function dropdown → Run → View → Logs.
//   "OK — N clients"    → code is correct; deploy a NEW VERSION (step 4).
//   "Unknown action"    → code.gs still has "function doPost(e)" — rename it to doPostMain_ and save.
//   "doPostMain_ is not defined" → same fix: the rename in code.gs is missing.
//   "Unauthorized"      → SA_USER / SA_PASS Script properties are missing/different.
function saSelfTest(){
  const p = PropertiesService.getScriptProperties();
  const out = doPost({postData:{contents: JSON.stringify({
    action:'SA_LIST_CLIENTS', saUser:p.getProperty('SA_USER'), saPass:p.getProperty('SA_PASS')
  })}});
  const r = JSON.parse(out.getContent());
  Logger.log(r.success ? ('OK — ' + r.clients.length + ' clients') : ('FAILED: ' + (r.message || r.error)));
}
