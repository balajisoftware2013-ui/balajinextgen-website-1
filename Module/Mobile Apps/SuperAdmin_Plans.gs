// ════════════════════════════════════════════════════════════════════════════════
// SUPER ADMIN — CLIENT PLANS (list / extend / change plan)
// DROP-IN BLOCK for Code.gs  ·  works on CLIENT_REGISTRY (the same row LOGIN reads)
//
// STEP 1 — Project Settings → Script properties → add:
//            SA_USER = <super admin username>     SA_PASS = <super admin password>
// STEP 2 — In doPost's switch, right after the CHECK_SUBSCRIPTION line, add these 2 lines:
//
//      case 'SA_LIST_CLIENTS':               out = saListClients(req); break;
//      case 'SA_UPDATE_CLIENT':              lock.waitLock(30000); lockAcquired = true; out = saUpdateClient(req); break;
//
// STEP 3 — Paste EVERYTHING BELOW THIS BANNER at the end of Code.gs.
// STEP 4 — Deploy → Manage deployments → Edit → New version → Deploy (same URL).
// ════════════════════════════════════════════════════════════════════════════════

function saAuth_(req){
  const p = PropertiesService.getScriptProperties();
  const u = p.getProperty('SA_USER'), w = p.getProperty('SA_PASS');
  if(!u || !w) throw new Error('SA_USER / SA_PASS are not set in Script properties');
  const ok = String(req.saUser||'').trim().toLowerCase() === String(u).trim().toLowerCase()
          && String(req.saPass||'') === String(w);
  if(!ok){ Utilities.sleep(1500); throw new Error('Unauthorized'); }   // slows brute-force guessing
}

function saExpiryMs_(v){
  if (v instanceof Date) return v.getTime();
  const t = new Date(v).getTime();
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

    // mobile numbers come from CLIENT_MASTER (best effort)
    const phoneById = {};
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

    const clients = [];
    rows.forEach(function(r){
      const id = String(r[h['CLIENT_ID']] || '').trim();
      if(!id) return;
      clients.push({
        clientId: id,
        bizName: h['COMPANY_NAME'] !== undefined ? String(r[h['COMPANY_NAME']] || '') : '',
        mobile: phoneById[id] || '',
        plan: String(r[h['PLAN_NAME']] || 'TRIAL').toUpperCase(),
        trialEnd: saExpiryMs_(r[h['EXPIRY_DATE']]),
        status: h['STATUS'] !== undefined ? String(r[h['STATUS']] || '') : ''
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
    for(let i = 0; i < data.length; i++){
      if(String(data[i][h['CLIENT_ID']]).trim() === id){ ri = i; break; }
    }
    if(ri < 0) throw new Error('Client not found: ' + id);

    const row = data[ri];
    let plan = String(row[h['PLAN_NAME']] || 'TRIAL').toUpperCase();
    let endMs = saExpiryMs_(row[h['EXPIRY_DATE']]);

    if(req.plan){
      const p = String(req.plan).toUpperCase();
      if(p !== 'PAID' && p !== 'TRIAL') throw new Error('plan must be PAID or TRIAL');
      plan = p;
    }
    if(req.extendDays !== undefined && req.extendDays !== null){
      const d = Number(req.extendDays);
      if(!isFinite(d) || d <= 0 || d > 3660) throw new Error('extendDays must be between 1 and 3660');
      endMs = Math.max(endMs, Date.now()) + d * 86400000;     // expired clients count from today
    }
    if(req.trialEnd !== undefined && req.trialEnd !== null){
      const t = Number(req.trialEnd);
      if(!isFinite(t) || t < Date.now() - 86400000) throw new Error('trialEnd must be a future date');
      endMs = t;
    }
    if(plan === 'PAID' && endMs <= Date.now()) endMs = Date.now() + 365 * 86400000;  // PAID must not stay expired

    const rowNum = ri + 2;
    sh.getRange(rowNum, h['PLAN_NAME'] + 1).setValue(plan);
    sh.getRange(rowNum, h['EXPIRY_DATE'] + 1).setValue(new Date(endMs).toISOString());   // same format registerClient writes
    if(h['STATUS'] !== undefined && String(row[h['STATUS']] || '').toUpperCase() === 'EXPIRED'){
      sh.getRange(rowNum, h['STATUS'] + 1).setValue('ACTIVE');
    }

    // keep CLIENT_MASTER in step (best effort — LOGIN does not read it)
    try{
      const cm = sheet(USER_SECURITY_SHEET_ID, 'CLIENT_MASTER');
      if(cm && cm.getLastRow() >= 2){
        const ch = getHeaderIndexMap_(cm);
        const cmRows = cm.getRange(2, 1, cm.getLastRow()-1, cm.getLastColumn()).getValues();
        for(let i = 0; i < cmRows.length; i++){
          if(String(cmRows[i][ch['CLIENT_ID']]).trim() === id){
            if(ch['PLAN'] !== undefined) cm.getRange(i+2, ch['PLAN']+1).setValue(plan);
            if(ch['LICENSE_STATUS'] !== undefined) cm.getRange(i+2, ch['LICENSE_STATUS']+1).setValue(plan);
            break;
          }
        }
      }
    }catch(e){ logError('saUpdateClient:clientMaster', 'clientId=' + id + ' | ' + e.toString()); }

    SpreadsheetApp.flush();
    logAuditEntry(USER_SECURITY_SHEET_ID, 'SA_UPDATE_CLIENT', 'CLIENT_REGISTRY', id,
      'plan=' + plan + ' | ends=' + new Date(endMs).toISOString() +
      (req.extendDays ? ' | +' + req.extendDays + 'd' : ''), 'SUCCESS');
    return {success:true, clientId:id, plan:plan, trialEnd:endMs};
  }catch(e){
    return {success:false, message:String(e && e.message || e)};
  }
}

// ── SELF-TEST ────────────────────────────────────────────────────────────────
// Run saSelfTest from the Apps Script editor (select it, press Run, then open View → Logs).
//   Logs "OK … clients"        → code is correct; only the deployment needs a NEW VERSION.
//   Logs "Unknown action"      → the two case lines are missing from doPost's switch (or not saved).
//   Logs "Unauthorized"        → SA_USER / SA_PASS Script properties differ from what the test sends.
function saSelfTest(){
  const p = PropertiesService.getScriptProperties();
  const out = doPost({postData:{contents: JSON.stringify({
    action:'SA_LIST_CLIENTS', saUser:p.getProperty('SA_USER'), saPass:p.getProperty('SA_PASS')
  })}});
  const r = JSON.parse(out.getContent());
  Logger.log(r.success ? ('OK — ' + r.clients.length + ' clients') : ('FAILED: ' + r.message));
}
