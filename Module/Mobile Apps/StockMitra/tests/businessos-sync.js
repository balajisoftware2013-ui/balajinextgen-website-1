'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),os=require('node:os'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sm-businessos-')),port=19029,base='http://127.0.0.1:'+port,origin='https://www.balajinextgen.in',otherOrigin='https://other.example';
let child;
const start=async()=>{child=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:dir,BNX_SEED_JOBS:'0'},stdio:'inherit'});for(let i=0;i<100;i++){try{if((await fetch(base+'/api/info')).ok)return}catch{}await new Promise(r=>setTimeout(r,60))}throw Error('Server did not start')};
const stop=async()=>{if(child&&child.exitCode===null){child.kill();await once(child,'exit')}};
async function call(route,data,cookie,expected=200){const r=await fetch(base+'/api/'+route,{method:data===undefined?'GET':'POST',headers:{Origin:base,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});const v=await r.json();assert.equal(r.status,expected,JSON.stringify(v));return {v,cookie:r.headers.get('set-cookie')?.split(';')[0]}}
const login=async(email,password)=>(await call('login',{email,password})).cookie;
const state=async u=>(await call('state',undefined,u)).v;
const act=async(u,action,p={},status=200)=>(await call('action',{action,...p},u,status)).v.result;
const endpoint=base+'/api/integrations/business-os';
async function integrate(token,data,expect=200,o=origin){let r=await fetch(endpoint,{method:'POST',headers:{Origin:o,'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});let j=await r.json();assert.equal(r.status,expect,JSON.stringify(j));if(o===origin&&expect===200)assert.equal(r.headers.get('access-control-allow-origin'),origin);return j;}
(async()=>{try{
 await start();
 let owner=await login('owner@balaji.demo','DemoOwner!2027'),admin=await login('admin@balaji.demo','DemoAdmin!2027'),staff=await login('staff@balaji.demo','DemoStaff!2027'),approval=await login('approval@balaji.demo','DemoApproval!2027');
 const c=(await state(owner)).me.client,companyId='CL00999';
 await act(staff,'businessOsLink',{client:c,companyId,origin,enabled:true},403);
 await act(approval,'businessOsLink',{client:c,companyId,origin,enabled:true},403);
 await act(owner,'businessOsLink',{client:c,companyId,origin:'null',enabled:true},400);
 const key=await act(owner,'businessOsLink',{client:c,companyId,origin,enabled:true});
 assert.ok(/^smbo_[a-f0-9]{64}$/.test(key.token));
 for(const u of [owner,admin,staff,approval]){const x=JSON.stringify(await state(u));assert.ok(!x.includes(key.token)&&!x.includes('"hash"'))}
 let r=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),origin);
 r=await fetch(endpoint,{method:'OPTIONS',headers:{Origin:otherOrigin,'Access-Control-Request-Method':'POST'}});assert.equal(r.status,403);
 await integrate(key.token,{action:'verify',companyId},403,otherOrigin);
 await integrate('smbo_'+'b'.repeat(64),{action:'verify',companyId},403);
 await integrate(key.token,{action:'verify',companyId:'WRONG'},403);
 const verified=await integrate(key.token,{action:'verify',companyId});assert.equal(verified.clientId,c);
 const input=[{id:'I001',sku:'BO-TEST-1',name:'Business OS fractional',qty:3.25,cost:8.5,price:12,unit:'Kg'},{id:'I002',sku:'BO-TEST-2',name:'Business OS zero',qty:0,cost:1,price:2,unit:'Nos'},{id:'I003',sku:'BO-TEST-3',name:'Business OS negative',qty:-2,cost:3,price:4,unit:'Nos'}];
 const snapshot={action:'sync',companyId,complete:true,items:input};
 let result=(await integrate(key.token,snapshot)).result;assert.equal(result.inserted,3);assert.equal(result.updated,0);
 let S=await state(owner),items=S.stocks.filter(x=>x.source==='Business OS');assert.deepEqual(items.map(x=>x.qty),[3.25,0,-2]);assert.equal(items.length,3);const ids=items.map(x=>x.id),loc=S.clients[0].storageLocations[0].id;
 await act(owner,'item',{client:c,id:ids[0],name:items[0].name,sku:items[0].sku,qty:100,unit:'Kg',cost:999,price:12,location:items[0].location,storageId:loc});
 await act(owner,'movement',{id:ids[0],quantity:1,reason:'Not allowed'},400);
 await act(owner,'stockTransfer',{id:ids[0],to:loc,quantity:1,reason:'Not allowed'},400);
 const updated=input.map(x=>({...x,qty:x.qty+1}));
 result=(await integrate(key.token,{...snapshot,items:updated})).result;assert.equal(result.inserted,0);assert.equal(result.updated,3);
 S=await state(owner);items=S.stocks.filter(x=>x.source==='Business OS');assert.deepEqual(items.map(x=>x.id),ids);assert.equal(items[0].storage.id,loc);assert.equal(items[0].qty,4.25);assert.equal(items[0].cost,8.5);
 // Empty, malformed, duplicate and overlapping snapshots reject atomically.
 await integrate(key.token,{...snapshot,items:[]},400);
 await integrate(key.token,{...snapshot,items:[updated[0],{...updated[1],sku:updated[0].sku}]},400);
 await integrate(key.token,{...snapshot,items:[updated[0],{id:'I004',sku:'RICE5',name:'Rice',qty:1,cost:1,price:1,unit:'Nos'}]},409);
 assert.equal((await state(owner)).stocks.filter(x=>x.source==='Business OS').length,3);
 await integrate(key.token,{...snapshot,items:[{...updated[0],qty:7}]});
 items=(await state(owner)).stocks.filter(x=>x.source==='Business OS');assert.equal(items[1].sourceMissing,true);assert.equal(items[1].qty,1);assert.equal(items[0].qty,7);
 await act(owner,'item',{client:c,name:input[0].name,sku:'NEW-OTHER',qty:2,cost:1,price:1,unit:'Kg',location:'Another loc'},400);
 await act(owner,'businessOsLink',{client:c,companyId:'CL_OTHER',origin,enabled:true},400);
 // Rotation and disable must revoke the old secret, without touching synced records.
 const second=await act(owner,'businessOsLink',{client:c,companyId,origin,enabled:true});
 await integrate(key.token,{action:'verify',companyId},403);
 await integrate(second.token,{action:'verify',companyId});
 await stop();await start();owner=await login('owner@balaji.demo','DemoOwner!2027');
 await integrate(second.token,{action:'verify',companyId});
 assert.equal((await state(owner)).stocks.find(x=>x.id===ids[0]).qty,7);
 await act(owner,'businessOsLink',{client:c,enabled:false});
 await integrate(second.token,{action:'verify',companyId},403);
 assert.equal((await state(owner)).stocks.filter(x=>x.source==='Business OS').length,3);
 console.log('PASS: Business OS owner-only token, exact-origin CORS, company binding, no secret leakage, full positive/zero/negative stock sync, stable IDs, rack retention, source protection, duplicates and conflict rollback, missing warning, rotation, restart and revoke.');
}catch(e){console.error(e);process.exitCode=1}finally{await stop();fs.rmSync(dir,{recursive:true,force:true})}})();
