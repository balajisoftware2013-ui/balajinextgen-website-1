import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from './02_GST_Worker.js';
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(`
CREATE TABLE gst_users(id TEXT PRIMARY KEY,mobile TEXT UNIQUE,email TEXT UNIQUE,name TEXT,password_hash TEXT,role TEXT DEFAULT 'USER',enabled INTEGER DEFAULT 1,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE gst_sessions(token_hash TEXT,user_id TEXT,expires_at TEXT);
CREATE TABLE gst_audit(id TEXT,user_id TEXT,action TEXT,entity_id TEXT);
CREATE TABLE gst_subscriptions(id TEXT,user_id TEXT,payment_id TEXT,starts_at TEXT,expires_at TEXT);
CREATE TABLE gst_payments(id TEXT,user_id TEXT,status TEXT,amount_paise INTEGER);
`);
const ddl=readFileSync(new URL('./01_D1_User_Sync.sql',import.meta.url),'utf8');
sqlite.exec(ddl);sqlite.exec(ddl);
const DB={
 prepare(sql){return {bind(...args){return {
  async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}},
  async first(){return sqlite.prepare(sql).get(...args)||null},
  async all(){return {results:sqlite.prepare(sql).all(...args)}}
 }}}},
 async batch(xs){sqlite.exec('BEGIN');try{const rs=[];for(const x of xs)rs.push(await x.run());sqlite.exec('COMMIT');return rs;}catch(e){sqlite.exec('ROLLBACK');throw e}}
};
const env={GST_DB:DB,BNX_APP_SYNC_SECRET:'a'.repeat(64),BNX_GOOGLE_SYNC_URL:'https://script.google.com/macros/s/LOCAL_TEST_ONLY/exec'};
const requests=[];let fail=false;
globalThis.fetch=async (url,req)=>{const p=JSON.parse(req.body);requests.push(p);if(fail)return new Response('failure',{status:503});return Response.json({ok:true,status:'SYNC_SUCCESS',userId:p.user.USER_ID})};
let tasks=[];
const ctx={waitUntil(p){tasks.push(p)}};
const drain=async()=>{const batch=tasks;tasks=[];await Promise.all(batch)};
const api=async(path,p={},token)=>{const r=await worker.fetch(new Request('https://local.test'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(p)}),env,ctx);return {status:r.status,...await r.json()}};
const id=crypto.randomUUID();
const credentials={name:'Example User',mobile:'9876543210',email:'test@example.invalid',password:'LocalTestPassword1',launch_id:id};
const reg=await api('/register',credentials);
assert.equal(reg.success,true);assert.equal(reg.app_sync.consent_required,true);assert.equal(requests.length,0);
const token=reg.token;
await api('/me',{launch_id:id},token);
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gst_app_visits').get().n,1);
const consent=await api('/app/visit',{launch_id:id,terms_accepted:true,terms_version:'v5',sync_consent:true,company_name:'Example'},token);
assert.equal(consent.success,true);await drain();
assert.equal(requests.length,1);assert.equal(requests[0].user.TOTAL_VISITS,1);assert.equal(requests[0].user.TERMS_ACCEPTED,true);
assert.equal(requests[0].user.COMPANY_NAME,'Example');
assert(!JSON.stringify(requests).includes(credentials.password));assert(!JSON.stringify(requests).includes(token));
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gst_app_visits WHERE synced_at IS NOT NULL').get().n,1);
const id2=crypto.randomUUID();fail=true;
const login=await api('/login',{login:credentials.mobile,password:credentials.password,launch_id:id2});
assert.equal(login.success,true);await drain();
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gst_app_visits WHERE synced_at IS NULL').get().n,1);
assert.equal(sqlite.prepare('SELECT attempts FROM gst_app_visits WHERE event_id=?').get(id2).attempts,1);
fail=false;sqlite.prepare('UPDATE gst_app_visits SET next_attempt=0').run();
await worker.scheduled({},env,ctx);await drain();
assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM gst_app_visits WHERE synced_at IS NOT NULL').get().n,2);
assert.equal(requests.at(-1).user.TOTAL_VISITS,2);
assert.equal((await api('/admin/app-sync/status',{},token)).status,403);
assert.equal((await api('/app/visit',{launch_id:crypto.randomUUID()})).status,401);
assert.equal((await api('/login',{login:credentials.mobile,password:'wrong'})).status,401);
sqlite.prepare("UPDATE gst_users SET role='SUPER_ADMIN'").run();
const status=await api('/admin/app-sync/status',{},token);
assert.equal(status.data.synced,2);assert.equal(status.data.pending,0);
console.log('PASS: migration rerun, authenticated registration, consent, one visit per launch, duplicate prevention, existing login, retry, scheduled sync, admin restriction, and secret/token/password exclusion.');
