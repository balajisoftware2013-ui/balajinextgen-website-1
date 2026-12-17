const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function authorized(req,env){
 const key=env.STAGING_API_KEY;
 if(typeof key!=='string'||key.length<32)return false;
 const supplied=req.headers.get('Authorization')||'';
 const enc=new TextEncoder();
 const a=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(supplied)));
 const b=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('Bearer '+key)));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const unhex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const equal=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;};
const now=()=>Math.floor(Date.now()/1000);
async function gate(req,env){return authorized(new Request(req.url,{headers:{Authorization:'Bearer '+(req.headers.get('X-Staging-Key')||'')}}),env);}
async function session(req,env){
 const token=(req.headers.get('Authorization')||'').match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)return null;
 const hash=await digest(token);
 const s=await env.CENTRAL.prepare(`SELECT s.user_id,s.client_id,s.expires_at,u.login_name FROM bnx_auth_sessions_v1124 s JOIN bnx_auth_users_v1124 u ON u.user_id=s.user_id JOIN bnx_auth_clients_v1124 c ON c.client_id=s.client_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND u.status='ACTIVE' AND u.must_reset=0 AND c.status='STAGING'`).bind(hash,now()).first();
 if(!s)return null;
 const roles=await env.CENTRAL.prepare('SELECT role FROM bnx_auth_members_v1124 WHERE user_id=? AND client_id=? AND enabled=1').bind(s.user_id,s.client_id).all();
 if(!roles.results.length)return null;return {...s,roles:roles.results.map(r=>r.role),hash};
}
async function authRoute(req,env,url){
 if(!await gate(req,env))return reply({error:'UNAUTHORIZED'},401);
 const db=env.CENTRAL;
 if(url.pathname==='/v1/auth/login'&&req.method==='POST'){
 const reader=req.body?.getReader();if(!reader)return reply({error:'INVALID_BODY'},400);
 let size=0, chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return reply({error:'BODY_TOO_LARGE'},413);}chunks.push(value);}
 let body;try{body=JSON.parse(await new Blob(chunks).text());}catch{return reply({error:'INVALID_BODY'},400);}
 const {login_name,password,client_id}=body||{};
 if(typeof login_name!=='string'||login_name.length>128||typeof password!=='string'||password.length>256||!['CL00010','CL00011'].includes(client_id))return reply({error:'INVALID_LOGIN'},401);
 const u=await db.prepare('SELECT user_id,login_name,password_hash,password_salt,password_iterations FROM bnx_auth_users_v1124 WHERE login_name=? AND status=\'ACTIVE\' AND must_reset=0').bind(login_name).first();
 if(!u||!/^([a-f0-9]{2})+$/i.test(u.password_salt)||!/^[a-f0-9]{64}$/i.test(u.password_hash)||u.password_iterations!==600000)return reply({error:'INVALID_LOGIN'},401);
 let actual;try{const k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);actual=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(u.password_salt),iterations:u.password_iterations},k,256));}catch{return reply({error:'PASSWORD_KDF_UNAVAILABLE'},503);}
 if(!equal(actual,u.password_hash.toLowerCase()))return reply({error:'INVALID_LOGIN'},401);
 const roles=await db.prepare("SELECT m.role FROM bnx_auth_members_v1124 m JOIN bnx_auth_clients_v1124 c ON c.client_id=m.client_id WHERE m.user_id=? AND m.client_id=? AND m.enabled=1 AND c.status='STAGING'").bind(u.user_id,client_id).all();
 if(!roles.results.length)return reply({error:'INVALID_LOGIN'},401);
 const token=hex(crypto.getRandomValues(new Uint8Array(32))), created=now(),expires=created+18000;
 await db.prepare('INSERT INTO bnx_auth_sessions_v1124(token_hash,user_id,client_id,created_at,expires_at) VALUES(?,?,?,?,?)').bind(await digest(token),u.user_id,client_id,created,expires).run();
 return reply({token,expires_at:expires,client_id,roles:roles.results.map(r=>r.role),mode:'STAGING'});
 }
 const s=await session(req,env);if(!s)return reply({error:'UNAUTHORIZED'},401);
 if(url.pathname==='/v1/auth/session'&&req.method==='GET'){const {hash,...safe}=s;return reply(safe);}
 if(url.pathname==='/v1/auth/clients'&&req.method==='GET'){const r=await db.prepare("SELECT DISTINCT c.client_id,c.company_name FROM bnx_auth_clients_v1124 c JOIN bnx_auth_members_v1124 m ON m.client_id=c.client_id WHERE m.user_id=? AND m.enabled=1 AND c.status='STAGING'").bind(s.user_id).all();return reply({clients:r.results});}
 if(url.pathname==='/v1/auth/logout'&&req.method==='POST'){await db.prepare('UPDATE bnx_auth_sessions_v1124 SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL').bind(now(),s.hash).run();return reply({logged_out:true});}
 return reply({error:'NOT_FOUND'},404);
}

export default {async fetch(req,env){
 const url=new URL(req.url);
 if(env.MODE!=='STAGING')return reply({error:'STAGING_REQUIRED'},503);
 if(url.pathname.startsWith('/v1/auth/')){try{return await authRoute(req,env,url);}catch{return reply({error:'AUTH_FAILED'},503);}}
 if(req.method!=='GET')return reply({error:'READ_ONLY'},405);
 if(url.pathname==='/health')return reply({version:'BNX1126_V1',mode:'STAGING',production_enabled:false});
 if(!await authorized(req,env))return reply({error:'UNAUTHORIZED'},401);
 try{
 if(url.pathname==='/v1/connections'){
 const result={};for(const k of ['CENTRAL','CL00010','CL00011']){const r=await env[k].prepare('SELECT 1 AS ok').first();result[k]=r.ok===1;}return reply({connections:result});}
 const client=url.searchParams.get('client');
 if(!['CL00010','CL00011'].includes(client))return reply({error:'INVALID_CLIENT'},400);
 const db=env[client];
 if(url.pathname==='/v1/items'){
 const raw=url.searchParams.get('limit')||'50';if(!/^\d{1,3}$/.test(raw)||Number(raw)<1||Number(raw)>100)return reply({error:'INVALID_LIMIT'},400);
 const after=url.searchParams.get('after')||'';if(after.length>200)return reply({error:'INVALID_CURSOR'},400);
 const r=await db.prepare('SELECT item_id,item_name,selling_rate_paise,is_active,item_group_id,category_id FROM bnx_item_master WHERE client_id=? AND item_id>? ORDER BY item_id LIMIT ?').bind(client,after,Number(raw)).all();
 return reply({client,mode:'STAGING',rates_verified_for_live:false,items:r.results,next_cursor:r.results.at(-1)?.item_id??null});}
 if(url.pathname==='/v1/history-summary'){
 const t=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='bnx_history_stage_v1117'").first();
 if(!t)return reply({client,initialized:false,counts:[]});
 const r=await db.prepare('SELECT source_sheet,COUNT(*) AS total FROM bnx_history_stage_v1117 GROUP BY source_sheet ORDER BY source_sheet').all();return reply({client,initialized:true,counts:r.results});}
 return reply({error:'NOT_FOUND'},404);
 }catch(e){return reply({error:'STAGING_QUERY_FAILED'},503);}
}};
