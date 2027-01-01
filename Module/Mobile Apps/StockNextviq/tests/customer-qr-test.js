'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const app=path.resolve(process.argv[2]||path.join(__dirname,'..','StockMitra')),root=fs.mkdtempSync(path.join(os.tmpdir(),'stocknextviq-qr-')),port=19037,url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(app,'server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:root,BNX_SEED_JOBS:'0'},stdio:'inherit'});
let cookies={};
async function req(r,b,role,status=200){const a=await fetch(url+r,b===undefined?{headers:{Cookie:cookies[role]||''}}:{method:'POST',headers:{Origin:url,'Content-Type':'application/json',Cookie:cookies[role]||''},body:JSON.stringify(b)});let v=await a.json();assert.equal(a.status,status,JSON.stringify(v));return {v,c:a.headers.get('set-cookie')?.split(';')[0]}}
const manage=(b,who='owner',status=200)=>req('/api/customer-shop/manage',b,who,status);
(async()=>{try{for(let i=0;i<50;i++){try{await fetch(url+'/api/info');break}catch{await new Promise(r=>setTimeout(r,100))}}
for(let [role,pw] of [['owner','DemoOwner!2027'],['staff','DemoStaff!2027'],['admin','DemoAdmin!2027'],['coach','DemoCoach!2027'],['approval','DemoApproval!2027']])cookies[role]=(await req('/api/login',{email:role+'@balaji.demo',password:pw})).c;
await manage(undefined,'staff',403);await manage(undefined,'coach',403);await manage(undefined,'approval',403);await manage(undefined,'none',401);
let o=(await manage()).v;assert.equal(o.settings.enabled,false);assert.equal(o.url,'');let id=o.products.find(x=>x.qty>=1).id;
await manage({action:'settings',enabled:true,ordersEnabled:true,images:true,prices:false,quantities:false});
await manage({action:'publish',products:[id]});
o=(await manage()).v;assert.ok(o.qr.startsWith('<svg'));const token=o.url.split('#')[1],r='/api/customer-shop/'+token;
let c=(await req(r)).v;assert.equal(c.items.length,1);assert.equal(c.items[0].id,id);assert.equal(c.items[0].price,null);assert.equal(c.items[0].qty,null);for(let k of ['cost','location','sku','client','customerShop'])assert.ok(!(k in c.items[0]));assert.equal(c.ordersEnabled,true);
await req(r,{lines:[{id,qty:100000}]},null,400);await req(r,{lines:[{id:'not-stock',qty:1}]},null,400);
let rr=(await req(r,{name:'Test visitor',lines:[{id,qty:1}]})).v;assert.equal(rr.status,'New');assert.equal((await req('/api/customer-shop/pending',undefined,'owner')).v.count,1);
let publicReceipt=(await req('/api/customer-shop/receipt/'+rr.receipt)).v;assert.ok(!('name' in publicReceipt));assert.equal(publicReceipt.status,'New');
let s=(await req('/api/state',undefined,'owner')).v;assert.ok(s.notices.some(x=>x.title==='New customer QR order'));assert.ok(s.clients.every(x=>!('customerShop'in x)));assert.ok((await req('/api/state',undefined,'coach')).v.clients.every(x=>!('customerShop'in x)));
o=(await manage()).v;assert.equal(o.orders[0].name,'Test visitor');assert.equal(o.orders[0].receipt,undefined);let oid=o.orders[0].id;
await manage({action:'status',id:oid,status:'Completed'},'owner',400);for(let status of ['Accepted','Ready','Completed'])await manage({action:'status',id:oid,status});
assert.equal((await req('/api/customer-shop/receipt/'+rr.receipt)).v.status,'Completed');assert.equal((await req('/api/customer-shop/pending',undefined,'owner')).v.count,0);assert.equal((await manage()).v.products.find(x=>x.id===id).qty,o.products.find(x=>x.id===id).qty);
await manage({action:'settings',enabled:true,ordersEnabled:false,images:false,prices:true,quantities:true});c=(await req(r)).v;assert.equal(c.ordersEnabled,false);assert.equal(c.items[0].image,'');await req(r,{lines:[{id,qty:1}]},null,403);
await manage({action:'rotate'});await req(r,undefined,null,404);o=(await manage()).v;assert.notEqual(o.url.split('#')[1],token);
for(let page of ['/shop.html','/shop-owner.html','/customer-shop.js','/customer-shop.css'])assert.equal((await fetch(url+page)).status,200);
const db=JSON.parse(fs.readFileSync(path.join(root,'db.json')));assert.ok(db.clients.some(x=>x.customerShop?.orders.some(o=>o.status==='Completed')));
console.log('PASS: private role-scoped catalogue, owner opt-in, SKU publishing, QR generation, stock privacy, server-validated order, owner notifications, receipt status, no stock deduction, disabled ordering, QR rotation and persisted order.');
}catch(e){console.error(e);process.exitCode=1}finally{child.kill();fs.rmSync(root,{recursive:true,force:true})}})();
