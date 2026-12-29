const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
async function password(p,s){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(s),iterations:100000},k,256));}
const uid=()=>crypto.randomUUID();
const err=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const equal=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
// BNX user records only. Never export passwords, tokens, GST records or payments.
const BNX_TERMS='v5', BNX_APP='Balaji NextGen GST';
const validLaunch=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const safeText=(v,n)=>String(v??'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n);
const sheetText=(v,n)=>{const s=safeText(v,n);return /^[=+@-]/.test(s)?"'"+s:s};
const bnxQ=(db,s,...v)=>db.prepare(s).bind(...v);
const bnxOne=(db,s,...v)=>bnxQ(db,s,...v).first();
const bnxISO=v=>{if(!v)return '';const s=String(v);const d=new Date(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s)?s.replace(' ','T')+'Z':s);return Number.isFinite(d.valueOf())?d.toISOString():''};
async function bnxRecordVisit(env,u,p,{register=false,eventId,request}={}){
  const db=env.GST_DB, now=new Date().toISOString();
  const id=validLaunch(eventId)?eventId.toLowerCase():uid();
  const previous=await bnxOne(db,"SELECT consent_at,consent_version,company_name FROM gst_app_visits WHERE user_id=? AND consent_version=? AND consent_at IS NOT NULL ORDER BY consent_at DESC,access_at DESC LIMIT 1",u.id,BNX_TERMS);
  const accepted=p.terms_accepted===true&&p.terms_version===BNX_TERMS&&p.sync_consent===true;
  const consent=accepted?now:previous?.consent_at||null;
  const version=consent?BNX_TERMS:null;
  const ua=request?.headers.get('User-Agent')||'';
  const platform=['Web','Desktop','Mobile','Tablet'].includes(p.platform)?p.platform:/Mobile|Android|iPhone/i.test(ua)?'Mobile':'Web';
  const appVersion=safeText(p.app_version,40)||'Unknown';
  const company=accepted?safeText(p.company_name,150)||previous?.company_name||'':previous?.company_name||'';
  const registered=register?now:null;
  // Idempotent per authenticated account + launch. Only upgrade an existing event
  // if consent was actually supplied; ordinary heartbeat never creates duplicates.
  await bnxQ(db,`INSERT INTO gst_app_visits
    (user_id,event_id,access_at,registered_at,platform,app_version,company_name,consent_version,consent_at)
    VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(user_id,event_id) DO UPDATE SET
      consent_version=COALESCE(gst_app_visits.consent_version,excluded.consent_version),
      consent_at=COALESCE(gst_app_visits.consent_at,excluded.consent_at),
      company_name=CASE WHEN gst_app_visits.consent_at IS NULL AND excluded.consent_at IS NOT NULL
                        THEN excluded.company_name ELSE gst_app_visits.company_name END
    `,u.id,id,now,registered,platform,appVersion,company,version,consent).run();
  return {visit_recorded:true,consent_required:!consent,event_id:id};
}
async function bnxTryVisit(env,ctx,u,p,opts){
  try{
    const r=await bnxRecordVisit(env,u,p,opts);
    if(ctx&&!r.consent_required)ctx.waitUntil(bnxFlush(env,1).catch(()=>console.warn('BNX_BACKGROUND_SYNC_FAILED')));
    return r;
  }catch(e){console.warn('BNX_VISIT_RECORD_FAILED');return{visit_recorded:false,consent_required:true,error:'VISIT_STORAGE_UNAVAILABLE'};}
}
async function bnxSyncStatus(env){
  const db=env.GST_DB;
  const stats=await bnxOne(db,`SELECT COUNT(*) AS total_visits,
    COALESCE(SUM(CASE WHEN consent_at IS NULL THEN 1 ELSE 0 END),0) AS awaiting_consent,
    COALESCE(SUM(CASE WHEN consent_at IS NOT NULL AND synced_at IS NULL THEN 1 ELSE 0 END),0) AS pending,
    COALESCE(SUM(CASE WHEN synced_at IS NOT NULL THEN 1 ELSE 0 END),0) AS synced,
    COALESCE(SUM(CASE WHEN synced_at IS NULL AND last_error IS NOT NULL THEN 1 ELSE 0 END),0) AS retrying
    FROM gst_app_visits`);
  return {...stats,configured:!!env.BNX_APP_SYNC_SECRET&&!!env.BNX_GOOGLE_SYNC_URL};
}
async function bnxFlush(env,limit=3){
  const db=env.GST_DB,secret=String(env.BNX_APP_SYNC_SECRET||'');
  let url;
  try{url=new URL(String(env.BNX_GOOGLE_SYNC_URL||''));}catch{throw Error('SYNC_URL_NOT_CONFIGURED');}
  if(url.protocol!=='https:'||url.hostname!=='script.google.com'||url.port||url.username||url.password||url.search||url.hash||!/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)||!/^[a-f0-9]{64}$/i.test(secret))throw Error('SYNC_CONFIG_INVALID');
  const owner=uid(),now=Date.now();
  const lock=await bnxQ(db,"UPDATE gst_app_sync_lock SET owner=?,expires_at=? WHERE id=1 AND expires_at<?",owner,now+120000,now).run();
  if(!lock.meta.changes)return{busy:true};
  let sent=0,failed=0;
  try{
    const rows=(await bnxQ(db,`SELECT * FROM gst_app_visits
      WHERE consent_at IS NOT NULL AND synced_at IS NULL AND next_attempt<=?
      ORDER BY access_at,event_id LIMIT ?`,Date.now(),Math.min(3,Math.max(1,limit))).all()).results;
    for(const v of rows){
      try{
        const user=await bnxOne(db,'SELECT * FROM gst_users WHERE id=?',v.user_id);
        if(!user)throw Error('USER_NOT_FOUND');
        const newest=await bnxOne(db,'SELECT * FROM gst_app_visits WHERE user_id=? AND consent_at IS NOT NULL ORDER BY access_at DESC,event_id DESC LIMIT 1',v.user_id);
        const stats=await bnxOne(db,'SELECT COUNT(*) AS visits, MIN(registered_at) AS registered_at FROM gst_app_visits WHERE user_id=? AND consent_at IS NOT NULL',v.user_id);
        // Always send the current profile plus the particular pending visit; avoids
        // the receiver dropping older snapshots while allowing idempotent retries.
        const profile={USER_ID:user.id,NAME:sheetText(user.name,120),MOBILE:safeText(user.mobile,20),EMAIL:sheetText(user.email,254),COMPANY_NAME:sheetText(newest.company_name,150),APP_NAME:BNX_APP,
          FIRST_REGISTRATION:bnxISO(user.created_at)||bnxISO(stats.registered_at)||'',LAST_ACCESS:newest.access_at,TOTAL_VISITS:stats.visits,PLATFORM:newest.platform,APP_VERSION:sheetText(newest.app_version,40),
          TERMS_ACCEPTED:true,TERMS_VERSION:newest.consent_version,CONSENT_DATE:newest.consent_at,STATUS:user.enabled?'Active':'Inactive'};
        const visit={SESSION_ID:v.user_id+':'+v.event_id,ACCESS_DATE:v.access_at,PLATFORM:v.platform,APP_VERSION:sheetText(v.app_version,40)};
        const res=await fetch(url.toString(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'BNX_APP_SYNC',syncSecret:secret,user:profile,visit}),redirect:'follow',signal:AbortSignal.timeout(9000)});
        if(!res.ok)throw Error('GOOGLE_HTTP_ERROR');
        const result=await res.json();
        if(result?.ok!==true||result.status!=='SYNC_SUCCESS')throw Error('GOOGLE_SYNC_NOT_CONFIRMED');
        await bnxQ(db,'UPDATE gst_app_visits SET synced_at=?,last_error=NULL WHERE user_id=? AND event_id=?',new Date().toISOString(),v.user_id,v.event_id).run();
        sent++;
      }catch(e){
        // Never store a response body, user data, URL, or secret in error logs.
        const reason=['USER_NOT_FOUND','GOOGLE_HTTP_ERROR','GOOGLE_SYNC_NOT_CONFIRMED'].includes(e.message)?e.message:'GOOGLE_REQUEST_FAILED';
        await bnxQ(db,'UPDATE gst_app_visits SET attempts=attempts+1,next_attempt=?,last_error=? WHERE user_id=? AND event_id=?',Date.now()+Math.min(3600000,30000*2**Math.min(7,v.attempts)),reason,v.user_id,v.event_id).run();
        failed++;
      }
    }
    return {sent,failed};
  }finally{
    await bnxQ(db,"UPDATE gst_app_sync_lock SET owner='',expires_at=0 WHERE id=1 AND owner=?",owner).run();
  }
}

export default {async scheduled(controller,env,ctx){ctx.waitUntil(bnxFlush(env,3));},async fetch(req,env,ctx){
const origin=req.headers.get('Origin');const allowed=['https://www.balajinextgen.in','https://balajinextgen.in'];
const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS','X-Content-Type-Options':'nosniff'};if(allowed.includes(origin))headers['Access-Control-Allow-Origin']=origin;
const reply=(x,status=200)=>new Response(JSON.stringify(x),{status,headers});
try{if(origin&&!allowed.includes(origin))err('ORIGIN_DENIED',403);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
const db=env.GST_DB;if(!db)err('GST_DB_BINDING_MISSING',503);const q=(s,...a)=>db.prepare(s).bind(...a),one=(s,...a)=>q(s,...a).first(),all=async(s,...a)=>(await q(s,...a).all()).results;
const path=new URL(req.url).pathname;
if(req.method==='GET'&&['/','/health'].includes(path))return reply({success:true,app:'Balaji NextGen GST',version:'2.2.0',database:'CONNECTED',total_tables:(await one("SELECT COUNT(*) total FROM sqlite_master WHERE type='table' AND name LIKE 'gst_%'")).total});
if(req.method!=='POST')err('NOT_FOUND',404);const raw=await req.text();if(raw.length>250000)err('PAYLOAD_TOO_LARGE',413);let p;try{p=JSON.parse(raw)}catch{err('INVALID_JSON')}if(!p||typeof p!=='object'||Array.isArray(p))err('INVALID_JSON');
const audit=(u,a,e)=>q('INSERT INTO gst_audit(id,user_id,action,entity_id) VALUES(?,?,?,?)',uid(),u,a,e);
async function session(u,register=false){const token=random();await q("INSERT INTO gst_sessions VALUES(?,?,datetime('now','+1 day'))",await hash(token),u.id).run();const app_sync=await bnxTryVisit(env,ctx,u,p,{register,eventId:p.launch_id,request:req});return {token,user:{id:u.id,name:u.name,mobile:u.mobile,email:u.email,role:u.role},app_sync}}
if(path==='/register'){const mobile=String(p.mobile||'').trim(),email=String(p.email||'').trim().toLowerCase(),name=String(p.name||'').trim(),pw=p.password;if(!/^[6-9]\d{9}$/.test(mobile)||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!name||name.length>120||typeof pw!=='string'||pw.length<12||pw.length>128)err('INVALID_REGISTRATION');const id=uid(),salt=random(),ph=salt+':'+await password(pw,salt);try{await db.batch([q('INSERT INTO gst_users(id,mobile,email,name,password_hash) VALUES(?,?,?,?,?)',id,mobile,email,name,ph),audit(id,'REGISTER',id)])}catch{err('REGISTRATION_CONFLICT',409)}return reply({success:true,...await session({id,mobile,email,name,role:'USER'},true)});}
if(path==='/login'){const login=String(p.login||'').trim().toLowerCase();if(typeof p.password!=='string'||p.password.length>128)err('INVALID_LOGIN',401);const u=await one('SELECT * FROM gst_users WHERE mobile=? OR email=?',login,login);const [salt,h]=(u?.password_hash||'dummy:dummy').split(':');const actual=await password(p.password,salt);if(!u||!u.enabled||!equal(actual,h||''))err('INVALID_LOGIN',401);return reply({success:true,...await session(u)});}
const token=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)err('LOGIN_REQUIRED',401);const th=await hash(token);const u=await one("SELECT u.id,u.name,u.mobile,u.email,u.role FROM gst_sessions s JOIN gst_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>CURRENT_TIMESTAMP AND u.enabled=1",th);if(!u)err('SESSION_EXPIRED',401);
const admin=()=>{if(u.role!=='SUPER_ADMIN')err('ADMIN_REQUIRED',403)};
const premium=()=>one("SELECT MAX(s.expires_at) expires_at FROM gst_subscriptions s JOIN gst_payments p ON p.id=s.payment_id AND p.user_id=s.user_id WHERE s.user_id=? AND s.expires_at>CURRENT_TIMESTAMP AND s.starts_at<=CURRENT_TIMESTAMP AND p.status='APPROVED' AND p.amount_paise>0",u.id);
async function access(c,write=false){const a=await one('SELECT c.id,c.owner_id,a.role FROM gst_clients c LEFT JOIN gst_access a ON a.client_id=c.id AND a.user_id=? WHERE c.id=?',u.id,c);if(!a||!(a.owner_id===u.id||(!write&&a.role)))err('CLIENT_ACCESS_DENIED',403);}
if((path.startsWith('/clients/')||path.startsWith('/records/'))&&u.role!=='SUPER_ADMIN'&&!(await premium())?.expires_at)err('SUBSCRIPTION_REQUIRED',403);
let data;
switch(path){
case '/me':{data={user:u,subscription:await premium()};if(validLaunch(p.launch_id))data.app_sync=await bnxTryVisit(env,ctx,u,p,{eventId:p.launch_id,request:req});break;}
case '/app/visit':{if(!validLaunch(p.launch_id))err('INVALID_LAUNCH_ID');data=await bnxRecordVisit(env,u,p,{eventId:p.launch_id,request:req});if(ctx&&!data.consent_required)ctx.waitUntil(bnxFlush(env,1).catch(()=>console.warn('BNX_BACKGROUND_SYNC_FAILED')));break;}
case '/admin/app-sync/status':admin();data=await bnxSyncStatus(env);break;
case '/admin/app-sync/run':admin();data=await bnxFlush(env,3);break;
case '/logout':await q('DELETE FROM gst_sessions WHERE token_hash=?',th).run();data={logged_out:true};break;
case '/clients/create':{const name=String(p.name||'').trim(),gstin=String(p.gstin||'').trim().toUpperCase();if(!name||name.length>150||!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(gstin))err('INVALID_CLIENT');const id=uid();await db.batch([q('INSERT INTO gst_clients VALUES(?,?,?,?)',id,u.id,name,gstin),q("INSERT INTO gst_access VALUES(?,?,'OWNER')",u.id,id),audit(u.id,'CLIENT_CREATE',id)]);data={id,name,gstin};break;}
case '/clients/list':data=await all('SELECT DISTINCT c.* FROM gst_clients c LEFT JOIN gst_access a ON a.client_id=c.id WHERE c.owner_id=? OR a.user_id=?',u.id,u.id);break;
case '/records/save':{await access(p.client_id,true);if(!Array.isArray(p.records)||p.records.length<1||p.records.length>50)err('INVALID_RECORDS');const statements=p.records.map(r=>{if(!r||!['SALES','PURCHASE','GSTR1','GSTR2B','GSTR3B','GSTR9','GSTR9C','RECON'].includes(r.kind)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.period)||typeof r.source_id!=='string'||!r.source_id||r.source_id.length>150||!r.payload||typeof r.payload!=='object')err('INVALID_RECORD');return q('INSERT INTO gst_records(client_id,kind,period,source_id,payload) VALUES(?,?,?,?,?) ON CONFLICT(client_id,kind,period,source_id) DO UPDATE SET payload=excluded.payload,updated_at=CURRENT_TIMESTAMP',p.client_id,r.kind,r.period,r.source_id,JSON.stringify(r.payload));});await db.batch([...statements,audit(u.id,'RECORD_SAVE',p.client_id)]);data={saved:p.records.length};break;}
case '/records/list':await access(p.client_id);data=await all('SELECT * FROM gst_records WHERE client_id=? AND kind=? AND period=? ORDER BY source_id LIMIT 100 OFFSET ?',p.client_id,String(p.kind||''),String(p.period||''),Math.max(0,Math.min(1000000,Math.floor(Number(p.offset)||0))));break;
case '/plans':data=await all('SELECT * FROM gst_plans ORDER BY days');break;
case '/payments/submit':{const plan=await one('SELECT * FROM gst_plans WHERE id=?',String(p.plan_id||'').toUpperCase());if(!plan)err('INVALID_PLAN');let amount=plan.amount_paise,coupon=null;if(p.coupon){coupon=String(p.coupon).trim().toUpperCase();const c=await one('SELECT * FROM gst_coupons WHERE code=? AND plan_id=? AND enabled=1 AND (expires_at IS NULL OR expires_at>CURRENT_TIMESTAMP)',coupon,plan.id);if(!c||c.amount_paise>amount)err('INVALID_COUPON');amount=c.amount_paise;}if(amount<=0)err('FREE_COUPON_NOT_SUPPORTED');const rrn=String(p.rrn||'').trim();if(!/^\d{12}$/.test(rrn)||/^(\d)\1{11}$/.test(rrn))err('INVALID_RRN');const id=uid();try{await db.batch([q('INSERT INTO gst_payments(id,user_id,plan_id,coupon,amount_paise,rrn) VALUES(?,?,?,?,?,?)',id,u.id,plan.id,coupon,amount,rrn),audit(u.id,'PAYMENT_SUBMIT',id)])}catch{err('PAYMENT_CONFLICT',409)}data={id,amount_paise:amount,status:'PENDING'};break;}
case '/payments/list':data=await all('SELECT * FROM gst_payments WHERE user_id=? ORDER BY created_at DESC LIMIT 100',u.id);break;
case '/admin/payments':admin();data=await all('SELECT p.*,u.name,u.mobile FROM gst_payments p JOIN gst_users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 100');break;
case '/admin/approve':{admin();const pay=await one('SELECT p.*,l.days FROM gst_payments p JOIN gst_plans l ON l.id=p.plan_id WHERE p.id=?',String(p.id||''));if(!pay||p.bank_verified!==true||p.amount_paise!==pay.amount_paise||pay.amount_paise<=0)err('BANK_VERIFICATION_REQUIRED');if(pay.status==='APPROVED'){data={id:pay.id,status:'APPROVED',invoice:await one('SELECT * FROM gst_subscription_invoice WHERE order_id=?',pay.id)};break;}if(pay.status!=='PENDING')err('PAYMENT_NOT_PENDING',409);if(!(await one("SELECT name FROM sqlite_master WHERE type='trigger' AND name='gst_invoice_on_approval_v1'")))err('INVOICE_TRIGGER_MISSING',503);if((await one('SELECT no_gst_confirmed FROM gst_invoice_settings WHERE id=1'))?.no_gst_confirmed!==1)err('GST_TREATMENT_NOT_CONFIGURED',409);const id=uid();await db.batch([q("INSERT INTO gst_subscriptions(id,user_id,payment_id,starts_at,expires_at) SELECT ?,user_id,id,MAX(CURRENT_TIMESTAMP,COALESCE((SELECT MAX(expires_at) FROM gst_subscriptions WHERE user_id=gst_payments.user_id),CURRENT_TIMESTAMP)),datetime(MAX(CURRENT_TIMESTAMP,COALESCE((SELECT MAX(expires_at) FROM gst_subscriptions WHERE user_id=gst_payments.user_id),CURRENT_TIMESTAMP)),?) FROM gst_payments WHERE id=? AND status='PENDING'",id,'+'+pay.days+' days',pay.id),q("INSERT INTO gst_audit(id,user_id,action,entity_id) SELECT ?,?,'PAYMENT_APPROVE',id FROM gst_payments WHERE id=? AND status='PENDING'",uid(),u.id,pay.id),q("UPDATE gst_payments SET status='APPROVED',verified_at=CURRENT_TIMESTAMP,verified_by=? WHERE id=? AND status='PENDING'",u.id,pay.id)]);const invoice=await one('SELECT * FROM gst_subscription_invoice WHERE order_id=?',pay.id);if(!invoice)err('INVOICE_NOT_CREATED',409);data={id:pay.id,status:'APPROVED',invoice};break;}
case '/admin/reject':{admin();const r=await db.batch([q("INSERT INTO gst_audit(id,user_id,action,entity_id) SELECT ?,?,'PAYMENT_REJECT',id FROM gst_payments WHERE id=? AND status='PENDING'",uid(),u.id,String(p.id||'')),q("UPDATE gst_payments SET status='REJECTED',verified_at=CURRENT_TIMESTAMP,verified_by=? WHERE id=? AND status='PENDING'",u.id,String(p.id||''))]);data={updated:r[1].meta.changes>0};break;}
case '/invoices/list':data=await all('SELECT * FROM gst_subscription_invoice WHERE account_id=? ORDER BY paid_at DESC LIMIT 100',u.id);break;
case '/invoices/detail':case '/invoices/download':{data=await one('SELECT * FROM gst_subscription_invoice WHERE account_id=? AND invoice_no=?',u.id,String(p.invoice_no||''));if(!data)err('INVOICE_NOT_FOUND',404);if(path.endsWith('/download'))return new Response(invoicePDF(data),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+data.invoice_no.replace(/[^a-zA-Z0-9-]/g,'_')+'.pdf"'}});break;}
default:err('NOT_FOUND',404);
}return reply({success:true,data});
}catch(e){return reply({success:false,error:e.status?e.message:'DATABASE_OR_SERVER_ERROR'},e.status||500)}
}};
// Standalone ASCII PDF; non-Latin names require a future embedded Unicode font.
function invoicePDF(i){const clean=s=>String(s??'').replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');const money=n=>'INR '+(Number(n)/100).toFixed(2);let c='';const rect=(x,y,w,h,col)=>{c+=`${col} rg ${x} ${y} ${w} ${h} re f\n`};const t=(x,y,s,z=11,col='0.12 0.2 0.3')=>{c+=`BT /F1 ${z} Tf ${col} rg 1 0 0 1 ${x} ${y} Tm (${clean(s)}) Tj ET\n`};const center=(y,s,z,col)=>t(Math.max(35,297-s.length*z*.25),y,s,z,col);rect(35,685,525,120,'0.99 0.89 0.79');center(770,'Balaji',22,'0.65 0.31 0.09');center(735,'BALAJI NEXTGEN SOLUTIONS',19,'0.65 0.31 0.09');center(711,'www.balajinextgen.in',11,'0.15 0.35 0.55');rect(35,645,525,32,'0.16 0.35 0.53');center(656,'SUBSCRIPTION INVOICE',14,'1 1 1');t(45,620,'BILL TO',12);t(45,600,String(i.customer_name).slice(0,80));t(45,580,String(i.customer_email).slice(0,85));t(45,550,'Invoice: '+i.invoice_no);t(45,530,'Approved at (UTC): '+i.paid_at);rect(35,475,525,30,'0.16 0.35 0.53');t(45,485,'Description',11,'1 1 1');t(445,485,'Amount',11,'1 1 1');t(45,450,'Balaji NextGen GST - '+i.plan);t(425,450,money(i.amount_paise));t(45,425,'GST charged');t(425,425,money(i.tax_paise));rect(35,365,525,40,'1 0.95 0.86');t(45,380,'TOTAL PAID',14);t(425,380,money(i.amount_paise),14);rect(35,235,525,110,'0.93 0.96 0.99');t(45,325,'PAYMENT AND LICENCE DETAILS',12);t(45,303,'Verified UPI reference: '+i.provider_payment_id);t(45,281,'Valid until (UTC): '+i.valid_until);t(45,259,'Balance due: INR 0.00');center(170,'Thank you for choosing us!',15,'0.65 0.31 0.09');center(145,'Computer-generated invoice',10,'0.15 0.35 0.55');const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${c.length} >>\nstream\n${c}endstream`];let out='%PDF-1.4\n',offsets=[0];objs.forEach((o,j)=>{offsets.push(out.length);out+=`${j+1} 0 obj\n${o}\nendobj\n`});const x=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;return enc.encode(out);}
