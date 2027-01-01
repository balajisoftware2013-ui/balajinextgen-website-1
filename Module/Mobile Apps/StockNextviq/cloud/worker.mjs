const collections = ['users','clients','stocks','jobs','tickets','media','withdrawals','requests','reviews','notices','audit','moves','resources','rewards','referrals','config'];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const json = (x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store'}});
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
async function equal(a,b){
  const aa=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(a||'')));
  const bb=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(b||'')));
  let diff=0; for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];return diff===0;
}
function chunks(items){
  let out=[],part=[],n=2;
  for(const x of items){let size=encoder.encode(JSON.stringify(x)).length+1;
    if(size>700000)fail('Individual record too large for pilot',413);
    if(n+size>700000){out.push(JSON.stringify(part));part=[];n=2;}
    part.push(x);n+=size;
  }if(part.length)out.push(JSON.stringify(part));return out;
}
async function load(env){
  const [m,r]=await env.DB.batch([env.DB.prepare('SELECT revision FROM sm_meta WHERE id=1'),env.DB.prepare('SELECT collection,record_id,ordinal,client_id,payload FROM sm_records ORDER BY collection,ordinal,record_id LIMIT 5001')]);
  if(r.results.length>5000)fail('Pilot record limit exceeded',413);
  const state={};for(const c of collections)if(c!=='config')state[c]=[];
  for(const row of r.results){if(row.collection==='config')state.config=JSON.parse(row.payload);else if(Array.isArray(state[row.collection]))state[row.collection].push(JSON.parse(row.payload));}
  return {revision:m.results[0].revision,state:m.results[0].revision===0?null:state};
}
async function commit(env,b){
  if(!Number.isInteger(b.revision)||b.revision<0||!Array.isArray(b.put)||!Array.isArray(b.remove)||b.put.length+b.remove.length>10000)fail('Invalid patch');
  for(const x of [...b.put,...b.remove])if(!collections.includes(x.collection)||typeof x.id!=='string'||!(uuid.test(x.id)||(x.collection==='config'&&x.id==='config')))fail('Invalid record key');
  for(const x of b.put){if(!Number.isInteger(x.ordinal)||!x.value||typeof x.value!=='object'||(x.collection!=='config'&&x.value.id!==x.id))fail('Invalid record');}
  let q=[env.DB.prepare('INSERT INTO sm_guard(ok) SELECT CASE WHEN revision=? THEN 1 ELSE 0 END FROM sm_meta WHERE id=1').bind(b.revision)];
  for(const part of chunks(b.remove))q.push(env.DB.prepare("DELETE FROM sm_records WHERE (collection,record_id) IN (SELECT json_extract(value,'$.collection'),json_extract(value,'$.id') FROM json_each(?))").bind(part));
  for(const part of chunks(b.put))q.push(env.DB.prepare(`INSERT INTO sm_records(collection,record_id,ordinal,client_id,payload)
    SELECT json_extract(value,'$.collection'),json_extract(value,'$.id'),json_extract(value,'$.ordinal'),coalesce(json_extract(value,'$.value.client'),''),json_extract(value,'$.value') FROM json_each(?) WHERE 1
    ON CONFLICT(collection,record_id) DO UPDATE SET ordinal=excluded.ordinal,client_id=excluded.client_id,payload=excluded.payload`).bind(part));
  q.push(env.DB.prepare('INSERT INTO sm_guard(ok) SELECT CASE WHEN COUNT(*)<=5000 AND coalesce(SUM(length(CAST(payload AS BLOB))),0)<=7000000 THEN 1 ELSE 0 END FROM sm_records'),
    env.DB.prepare('UPDATE sm_meta SET revision=revision+1 WHERE id=1'),env.DB.prepare('DELETE FROM sm_guard'));
  try{await env.DB.batch(q);}catch(e){
    const m=await env.DB.prepare('SELECT revision FROM sm_meta WHERE id=1').first();
    if(m.revision!==b.revision)fail('Revision conflict; restart application server and retry',409);
    throw e;
  }
  return {revision:b.revision+1};
}
async function google(env,op,data={}){
  const payload=JSON.stringify({op,at:Date.now(),nonce:crypto.randomUUID(),...data});
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.GOOGLE_BRIDGE_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const sig=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(payload)))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const dest=new URL(env.GOOGLE_BRIDGE_URL);
  if(dest.origin!=='https://script.google.com'||!dest.pathname.endsWith('/exec'))fail('Invalid Google bridge URL',503);
  const r=await fetch(dest,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,sig}),signal:AbortSignal.timeout(45000)});
  const result=await r.json();
  if(!r.ok||!result.ok)fail('Google storage/report bridge failed',503);return result;
}
function report(s){
  const map=(name,headers,rows)=>({name,headers,rows});
  return [
    map('Clients',['Client ID','Business','Industry','Stock source'],s.clients.map(x=>[x.id,x.name,x.industry,x.source])),
    map('Staff',['Staff ID','Account status','Manager verified','Coach verified','Availability','Transport','Last seen','Applicant category','Work preference'],s.users.filter(x=>x.role==='staff').map(x=>[x.id,x.status,!!x.profile?.verified,!!x.profile?.coachVerified,x.availability,x.travelMode,x.lastSeen,x.workCategory,x.workPreference])),
    map('Stock',['Stock ID','Client ID','SKU','Item','Book qty','Unit','Source','Updated','Source location','Physical location','Warehouse / shop','Block','Rack','Shelf','Bin','Business OS item ID','Missing from latest sync'],s.stocks.map(x=>[x.id,x.client,x.sku,x.name,x.qty,x.unit,x.source,x.updated,x.location,x.storage?.label||x.location,x.storage?.area,x.storage?.block,x.storage?.rack,x.storage?.shelf,x.storage?.bin,x.sourceItemId,!!x.sourceMissing])),
    map('Storage Locations',['Location ID','Client ID','Warehouse / shop','Block','Rack','Shelf','Bin','Physical location'],s.clients.flatMap(c=>(c.storageLocations||[]).map(l=>[l.id,c.id,l.area,l.block,l.rack,l.shelf,l.bin,l.label]))),
    map('Stock Movements',['Movement ID','Client ID','SKU','Item','Type','Quantity','Unit','From / location','To location','Time'],(s.moves||[]).map(x=>[x.id,x.client,x.sku,x.item,x.type,x.qty,x.unit,x.from||x.location,x.to,x.time])),
    map('Visits',['Job ID','Client ID','Staff ID','Status','Date','Check-in','Check-out','Fee','Paid','Tip'],s.jobs.map(x=>[x.id,x.client,x.staff,x.status,x.date,x.checkin?.time,x.checkout?.time,x.fee,x.paid,x.tip])),
    map('Withdrawals',['Request ID','Staff ID','Amount','Status','Created'],s.withdrawals.map(x=>[x.id,x.staff,x.amount,x.status,x.created])),
    map('Referrals',['Referral ID','Referrer ID','Referred ID','Reward INR','Status','Created','Reviewed'],(s.referrals||[]).map(x=>[x.id,x.referrer,x.referred,x.amount,x.status,x.created,x.reviewedAt])),
    map('Customer Orders',['Client ID','Order number','Status','Created','Updated','Line count','Displayed total INR'],s.clients.flatMap(c=>(c.customerShop?.orders||[]).map(o=>[c.id,o.number,o.status,o.created,o.updated,(o.lines||[]).length,o.total])).sort((a,b)=>String(b[3]).localeCompare(String(a[3]))).slice(0,5000)),
    map('Tickets',['Ticket ID','Client ID','Status','Created'],s.tickets.map(x=>[x.id,x.client,x.status,x.time])),
    map('Media Index',['Media ID','Type','Client ID','Job ID','Created'],s.media.map(x=>[x.id,x.kind,x.client,x.job,x.created]))
  ];
}
async function sync(env){
  const {revision,state}=await load(env);if(!state)return {revision,synced:false};
  const prev=await env.DB.prepare('SELECT revision,status FROM sm_sync_log WHERE id=1').first();
  if(prev?.revision===revision&&prev.status==='OK')return {revision,synced:true,unchanged:true};
  await google(env,'sync',{revision,tabs:report(state)});
  await env.DB.prepare("INSERT INTO sm_sync_log VALUES(1,?,?,'OK') ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,synced_at=excluded.synced_at,status='OK' WHERE excluded.revision>=sm_sync_log.revision").bind(revision,new Date().toISOString()).run();
  return {revision,synced:true};
}
// A separate key encrypts the complete D1 application-state backup, including
// private records. Drive receives only ciphertext and non-sensitive part names.
async function backup(env){
  if(!/^[a-f0-9]{64}$/i.test(env.BACKUP_KEY_HEX||''))fail('Set BACKUP_KEY_HEX secret before backup',503);
  const {revision,state}=await load(env);if(!state)return {revision,backedUp:false};
  const prev=await env.DB.prepare('SELECT revision,backup_id,parts,backed_up_at FROM sm_backup_log WHERE id=1').first();
  if(prev?.revision===revision)return {...prev,backedUp:true,unchanged:true};
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(env.BACKUP_KEY_HEX.match(/../g),x=>parseInt(x,16)),{name:'AES-GCM'},false,['encrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const plaintext=encoder.encode(JSON.stringify({format:'stockmitra-backup-v1',revision,created:new Date().toISOString(),state}));
  const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plaintext));
  const combined=new Uint8Array(12+enc.length);combined.set(iv);combined.set(enc,12);
  const size=2500000,parts=Math.ceil(combined.length/size),id=crypto.randomUUID();
  for(let i=0;i<parts;i++){
    const part=combined.subarray(i*size,(i+1)*size);
    let base='';for(let n=0;n<part.length;n+=32768)base+=String.fromCharCode(...part.subarray(n,n+32768));
    await google(env,'backup',{id,revision,part:i+1,parts,data:btoa(base)});
  }
  await env.DB.prepare('INSERT INTO sm_backup_log VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,backup_id=excluded.backup_id,parts=excluded.parts,backed_up_at=excluded.backed_up_at WHERE excluded.revision>=sm_backup_log.revision').bind(revision,id,parts,new Date().toISOString()).run();
  return {revision,backup_id:id,parts,backedUp:true};
}
export default {
 async fetch(req,env){
  try{
    if(!env.STORAGE_TOKEN||env.STORAGE_TOKEN.length<32||!await equal(req.headers.get('Authorization'),'Bearer '+env.STORAGE_TOKEN))return json({error:'Unauthorized'},401);
    const path=new URL(req.url).pathname;
    if(req.method==='GET'&&path==='/health'){const p=await env.DB.prepare('SELECT revision FROM sm_meta WHERE id=1').first();const log=await env.DB.prepare('SELECT revision,synced_at,status FROM sm_sync_log WHERE id=1').first();const backup=await env.DB.prepare('SELECT revision,backup_id,parts,backed_up_at FROM sm_backup_log WHERE id=1').first();return json({ok:true,revision:p.revision,sheets:log,backup});}
    if(req.method==='GET'&&path==='/storage/load')return json(await load(env));
    if(req.method!=='POST')return json({error:'Not found'},404);
    if(path==='/reports/sync')return json(await sync(env));
    if(path==='/reports/backup')return json(await backup(env));
    const body=await req.text();if(encoder.encode(body).length>8*1024*1024)fail('Request exceeds pilot limit',413);const b=JSON.parse(body);
    if(path==='/storage/commit')return json(await commit(env,b));
    if(path==='/media/put' || path==='/media/get'){
      if(!uuid.test(b.id))fail('Invalid media ID');
      if(path.endsWith('put')){
        if(typeof b.data!=='string'||b.data.length>4200000||!/^[A-Za-z0-9+/=]+$/.test(b.data))fail('Invalid encrypted file',413);
        return json(await google(env,'put',{id:b.id,data:b.data}));
      }
      return json(await google(env,'get',{id:b.id}));
    }
    return json({error:'Not found'},404);
  }catch(e){return json({error:e.status?e.message:'Storage operation failed'},e.status||503);}
 },
 async scheduled(event,env,ctx){ctx.waitUntil((event.cron==='0 20 * * *'?backup(env):sync(env)).catch(()=>console.error('StockNextviq scheduled sync or backup failed')));}
};
