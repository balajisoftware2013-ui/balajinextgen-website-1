import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync,spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {once} from 'node:events';
import worker from '../cloud/worker.mjs';
import cloudStore from '../lib/cloud-store.js';
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../cloud/schema.sql',import.meta.url),'utf8'));
function prep(sql,args=[]){const run=()=>{const s=db.prepare(sql);if(/^(SELECT|WITH)/i.test(sql.trim()))return {results:s.all(...args)};return {results:[],meta:s.run(...args)};};return {bind:(...a)=>prep(sql,a),run,first:()=>run().results[0]||null};}
const env={DB:{prepare:prep,batch:async q=>{db.exec('BEGIN');try{const a=q.map(x=>x.run());db.exec('COMMIT');return a;}catch(e){db.exec('ROLLBACK');throw e;}}},STORAGE_TOKEN:'x'.repeat(40),GOOGLE_BRIDGE_SECRET:'y'.repeat(40),GOOGLE_BRIDGE_URL:'https://script.google.com/macros/s/fake/exec',BACKUP_KEY_HEX:'a'.repeat(64)};
const original=globalThis.fetch,media=new Map(),backups=[],reports=[];
globalThis.fetch=async (url,opts)=>{
 if(new URL(url).hostname==='worker.example')return worker.fetch(new Request(url,opts),env);
 const b=JSON.parse(opts.body);assert.equal(b.sig,createHmac('sha256',env.GOOGLE_BRIDGE_SECRET).update(b.payload).digest('hex'));
 const data=JSON.parse(b.payload);
 if(data.op==='put')media.set(data.id,data.data);
 if(data.op==='sync')reports.push(data.tabs);
 if(data.op==='backup')backups.push(data);
 return Response.json({ok:true,...(data.op==='get'?{data:media.get(data.id)}:{})});
};
process.env.BNX_CLOUD_URL='https://worker.example';process.env.BNX_CLOUD_TOKEN=env.STORAGE_TOKEN;process.env.BNX_MEDIA_KEY='b'.repeat(64);
const c=cloudStore.createCloudStore(),stale=cloudStore.createCloudStore();
try{
 assert.equal((await worker.fetch(new Request('https://worker.example/health'),env)).status,401);
 assert.equal(await c.load(),null);assert.equal(await stale.load(),null);
 const state={users:[{id:randomUUID(),role:'staff',password:'NOT_FOR_SHEETS',profile:{identity:'SECRET',bank:'SECRET'}}],clients:[{id:randomUUID(),name:'Test client'}],stocks:[],jobs:[],withdrawals:[],tickets:[],media:[],config:{base:300},rewards:[],referrals:[{id:randomUUID(),referrer:randomUUID(),referred:randomUUID(),amount:300,status:'Approved',remark:'PRIVATE_REVIEW'}]};
 state.clients[0].customerShop={token:'PRIVATE_SHOP_TOKEN',enabled:true,orders:[{id:randomUUID(),number:'QR-TEST',status:'New',created:'2027-01-01',receipt:'PRIVATE_RECEIPT_TOKEN',name:'PRIVATE_CUSTOMER_NAME',lines:[{qty:2}],total:100}]};
 const mid=randomUUID(),bytes=randomBytes(256);await c.putMedia(mid,bytes);assert.deepEqual(await c.getMedia(mid),bytes);
 state.media.push({id:mid,kind:'attendance'});
 assert.equal(await c.commit(state),1);
 assert.equal((await c.load()).users[0].password,'NOT_FOR_SHEETS');assert.equal((await c.load()).referrals[0].amount,300);
 await assert.rejects(stale.commit(state),/Revision conflict/);
 state.users[0].status='Active';assert.equal(await c.commit(state),2);
 assert.equal((await c.sync()).synced,true);assert(!JSON.stringify(reports).includes('NOT_FOR_SHEETS'));assert(!JSON.stringify(reports).includes('SECRET'));assert(!JSON.stringify(reports).includes('PRIVATE_REVIEW'));assert(reports[0].some(t=>t.name==='Referrals'&&t.rows.some(row=>row.includes(300))));
 assert(reports[0].some(t=>t.name==='Customer Orders'&&t.rows.some(row=>row.includes('QR-TEST'))));for(const secret of ['PRIVATE_SHOP_TOKEN','PRIVATE_RECEIPT_TOKEN','PRIVATE_CUSTOMER_NAME'])assert(!JSON.stringify(reports).includes(secret));
 assert.equal((await c.sync()).unchanged,true);assert.equal(reports.length,1);
 const b=await c.backup();assert.equal(b.backedUp,true);assert.equal(b.parts,1);assert(!backups[0].data.includes('NOT_FOR_SHEETS'));
 const dir=mkdtempSync(join(tmpdir(),'sm-backup-'));
 try{for(const x of backups)writeFileSync(join(dir,'rev-'+x.revision+'_'+x.id+'_part-'+x.part+'-of-'+x.parts+'.enc'),Buffer.from(x.data,'base64'));
 const out=join(dir,'db.json'),r=spawnSync(process.execPath,['cloud/restore-export.js',dir,b.backup_id,out],{env:{...process.env,BACKUP_KEY_HEX:env.BACKUP_KEY_HEX},encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(readFileSync(out)).users[0].password,'NOT_FOR_SHEETS');}
 finally{rmSync(dir,{recursive:true,force:true});}
 state.media=[];assert.equal(await c.commit(state),3);assert.equal((await c.load()).media.length,0);
 assert.equal((await c.health()).revision,3);
 console.log('PASS: Worker auth, D1 atomic record patch + deletion + conflict, Google HMAC, media roundtrip, sanitized report sync, encrypted backup and offline restore.');
 // Test the actual Node application against a local test-only Worker transport.
 db.exec('DELETE FROM sm_records; UPDATE sm_meta SET revision=0; DELETE FROM sm_sync_log; DELETE FROM sm_backup_log;');
 const bridge=createServer(async(req,res)=>{
   try{let chunks=[];for await(const ch of req)chunks.push(ch);const body=Buffer.concat(chunks);
   const r=await worker.fetch(new Request('https://worker.example'+req.url,{method:req.method,headers:{Authorization:req.headers.authorization||''},...(req.method==='POST'?{body}:{})}),env);
   res.writeHead(r.status,{'Content-Type':'application/json'});res.end(await r.text());
   }catch{res.writeHead(500);res.end('{}');}
 });
 bridge.listen(0,'127.0.0.1');await once(bridge,'listening');
 const local=mkdtempSync(join(tmpdir(),'sm-cloud-app-')),preload=join(local,'test-transport.cjs');
 writeFileSync(preload,"const f=global.fetch;global.fetch=(u,o)=>f(String(u).startsWith('https://worker.example')?String(u).replace('https://worker.example',process.env.TEST_WORKER_ORIGIN):u,o);");
 const appPort=19017,base='http://127.0.0.1:'+appPort,appEnv={...process.env,TEST_WORKER_ORIGIN:'http://127.0.0.1:'+bridge.address().port,BNX_MODE:'local',PORT:String(appPort),BNX_ADMIN_EMAIL:'admin@example.test',BNX_ADMIN_PASSWORD:'Testing-Admin-2027',BNX_DATA_DIR:join(local,'must-not-exist')};
 let child;
 const start=async()=>{child=spawn(process.execPath,['--require',preload,'server.js'],{env:appEnv,stdio:'inherit'});for(let n=0;n<100;n++){try{if((await original(base+'/api/info')).ok)return;}catch{}await new Promise(r=>setTimeout(r,50));}throw Error('App startup failed');};
 const stop=async()=>{if(child&&child.exitCode===null){child.kill();await once(child,'exit');}};
 const call=async(route,data,cookie,expected=200)=>{
   const r=await original(base+'/api/'+route,{method:data===undefined?'GET':'POST',headers:{origin:base,'Content-Type':'application/json',...(cookie?{cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});
   const j=await r.json();assert.equal(r.status,expected,JSON.stringify(j));return {j,cookie:(r.headers.get('set-cookie')||'').split(';')[0]};
 };
 try{
   await start();
   await call('register',{name:'Synthetic Staff',email:'staff@example.test',password:'Testing-Staff-2027',terms:true,adultConfirmed:true,category:'Professional',preference:'Part-time'});
   let staff=(await call('login',{email:'staff@example.test',password:'Testing-Staff-2027'})).cookie;
   const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZkAAAAASUVORK5CYII=';
   await call('action',{action:'profile',identity:'1234',bankLast4:'5678',mobile:'0000000000',terms:true,photo:png,proof:png,bankProof:png},staff);
   const profile=(await call('state',undefined,staff)).j.me.profile;
   assert.ok(profile.photo);assert.notEqual(media.get(profile.photo),png.split(',')[1]);
   let r=await original(base+'/media/'+profile.photo,{headers:{cookie:staff}});assert.equal(r.status,200);assert.equal(Buffer.from(await r.arrayBuffer()).toString('base64'),png.split(',')[1]);
   let admin=(await call('login',{email:'admin@example.test',password:'Testing-Admin-2027'})).cookie;
   let client=(await call('action',{action:'createClient',name:'Cloud warehouse',industry:'Warehouse',address:'Test site',owner:'Cloud Owner',email:'owner@example.test',password:'Testing-Owner-2027',size:500},admin)).j.result;
   let owner=(await call('login',{email:'owner@example.test',password:'Testing-Owner-2027'})).cookie;
   let loc=(await call('action',{action:'storageLocation',client,area:'Warehouse',block:'A',rack:'01',shelf:'1',bin:'B1'},owner)).j.result;
   let dest=(await call('action',{action:'storageLocation',client,area:'Warehouse',block:'B',rack:'02'},owner)).j.result;
   await call('action',{action:'item',client,name:'Test item',sku:'CLOUD-001',storageId:loc,location:'Main',qty:20,cost:10,price:15,unit:'Nos'},owner);
   let source=(await call('state',undefined,owner)).j.stocks[0];
   await call('action',{action:'stockTransfer',id:source.id,to:dest,quantity:5,reason:'Private remark'},owner);
   const link=(await call('action',{action:'businessOsLink',client,companyId:'CL-CLOUD-001',origin:'https://business.example',enabled:true},owner)).j.result;
   const integration=async data=>{const r=await original(base+'/api/integrations/business-os',{method:'POST',headers:{Origin:'https://business.example',Authorization:'Bearer '+link.token,'Content-Type':'application/json'},body:JSON.stringify(data)});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://business.example');return r.json()};
   const synced=await integration({action:'sync',companyId:'CL-CLOUD-001',complete:true,items:[{id:'I001',sku:'CLOUD-BO',name:'Business OS synced',qty:9,cost:5,price:6,unit:'Nos'}]});
   assert.equal(synced.result.inserted,1);assert(!JSON.stringify((await call('state',undefined,admin)).j).includes(link.token));
   // New V3.7 records use the already-supported requests/jobs collections.
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const commercial=(await call('action',{action:'salesSave',client,type:'Quotation',date:today,requestKey:'CLOUD-Q',customer:{name:'PRIVATE_SALES_CUSTOMER'},lines:[{itemId:source.id,qty:2,rate:100,tax:18,discount:0}]},owner)).j.result;
   const service=(await call('action',{action:'serviceRequest',client,serviceId:'gst',scope:'PRIVATE_SERVICE_SCOPE',area:'Fictional test location',terms:true,requestKey:'CLOUD-SR'},owner)).j.result;
   const hiring=(await call('action',{action:'requestStaffing',client,service:'Delivery helper',reason:'One-time workload',startDate:today,endDate:today,startTime:'10:00',hours:4,people:1,site:'Test site',scope:'Fictional shift',safety:'Fictional requirements',terms:true,requestKey:'CLOUD-HR'},owner)).j.result;
   await c.load();await c.sync();let report=reports.at(-1);
   assert(report.find(t=>t.name==='Stock').rows.some(row=>row.includes('CLOUD-BO')&&row.includes('Business OS')));
   assert(!JSON.stringify(report).includes(link.token));
   assert(report.find(t=>t.name==='Storage Locations').rows.some(row=>row.includes(loc)));
   assert(report.find(t=>t.name==='Stock').rows.some(row=>row.includes('CLOUD-001')&&row.includes('B1')));
   assert(report.find(t=>t.name==='Stock Movements').rows.some(row=>row.includes('Transfer')&&row.includes(5)));
   assert(!JSON.stringify(report).includes('Private remark'));assert(!JSON.stringify(report).includes('PRIVATE_SALES_CUSTOMER'));assert(!JSON.stringify(report).includes('PRIVATE_SERVICE_SCOPE'));
   await stop();await start();
   owner=(await call('login',{email:'owner@example.test',password:'Testing-Owner-2027'})).cookie;
   let saved=(await call('state',undefined,owner)).j;
   assert.equal(saved.clients[0].storageLocations.length,2);assert.equal(saved.stocks.filter(x=>x.source==='Internal').reduce((n,x)=>n+x.qty,0),20);assert.equal(saved.stocks.find(x=>x.storage?.id===dest).qty,5);assert.equal(saved.stocks.find(x=>x.sku==='CLOUD-BO').qty,9);assert.equal((await integration({action:'verify',companyId:'CL-CLOUD-001'})).clientId,client);
   assert.equal(saved.salesDocs.find(x=>x.id===commercial).totals.total,236);assert.equal(saved.jobs.find(x=>x.staffingGroup===hiring).kind,'staffing');assert.equal((await call('services',undefined,owner)).j.requests.find(x=>x.id===service).status,'Requested');
   staff=(await call('login',{email:'staff@example.test',password:'Testing-Staff-2027'})).cookie;
   assert.equal((await call('state',undefined,staff)).j.me.profile.photo,profile.photo);
   r=await original(base+'/media/'+profile.photo,{headers:{cookie:staff}});assert.equal(r.status,200);
   assert.throws(()=>readFileSync(join(local,'must-not-exist','db.json')));
   console.log('PASS: cloud-mode app registration, encrypted media, stock, sales, staffing and service records persist via existing D1 collections after restart; no local db.json.');
 }finally{await stop();bridge.close();rmSync(local,{recursive:true,force:true});}

}finally{globalThis.fetch=original;db.close();}
