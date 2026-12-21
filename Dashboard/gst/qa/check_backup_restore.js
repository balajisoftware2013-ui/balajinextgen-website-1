const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('path').join(__dirname,'../gst.html'),'utf8').match(/<script id="gst-store-20261203">([\s\S]*?)<\/script>/)[1];
class Storage{constructor(){this.m=new Map()}getItem(k){return this.m.has(k)?this.m.get(k):null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}key(i){return [...this.m.keys()][i]||null}get length(){return this.m.size}}
const localStorage=new Storage(),persistent=new Map(),db={transaction(){const t={objectStore(){return {getAllKeys(){return {result:[...persistent.keys()]}},getAll(){return {result:[...persistent.values()]}},put(v,k){persistent.set(k,v)},delete(k){persistent.delete(k)}}}};setTimeout(()=>t.oncomplete&&t.oncomplete(),0);return t}};
const indexedDB={open(){const req={result:db};setTimeout(()=>req.onsuccess(),0);return req}};
const workKey='bnx_gst_workflow_v3_CL001_19ABCDE1234F1Z1';
localStorage.setItem(workKey,'{"sales":[]}');localStorage.setItem('bnx_gst_clients_local','[]');localStorage.setItem('bnx_gst_coupon','private-licence');localStorage.setItem('ERP_SESSION','private-session');
const context={Storage,localStorage,indexedDB,navigator:{storage:{}},console,addEventListener(){},setTimeout};context.window=context;
vm.createContext(context);vm.runInContext(src,context);
(async()=>{await context.bnxGstStoreReady;await new Promise(r=>setTimeout(r,20));const b=context.bnxGstStore.backup();assert(b.data[workKey]);assert(b.data.bnx_gst_clients_local);assert(!b.data.ERP_SESSION);assert(!b.data.bnx_gst_coupon);
 const n=await context.bnxGstStore.restore({app:'Balaji NextGen GST',data:{[workKey]:'{"sales":[{"invoiceNo":"A"}]}',bnx_gst_clients_local:'[]',bnx_gst_coupon:'evil'}});
 assert.equal(n,1);assert.equal(context.localStorage.getItem(workKey),'{"sales":[{"invoiceNo":"A"}]}');assert.equal(persistent.get(workKey),'{"sales":[{"invoiceNo":"A"}]}');assert.equal(localStorage.getItem('bnx_gst_coupon'),'private-licence');
 const reviewKey=workKey+'_ca_v1', otherKey='bnx_gst_workflow_v3_CL002_19ABCDE1234F1Z1_ca_v1';
 await context.bnxGstStore.saveReview(reviewKey,{clientId:'CL001',gstin:'19ABCDE1234F1Z1',periods:{'2026-12':{reviews:{A:'Reviewed'}}}});
 await context.bnxGstStore.saveReview(otherKey,{clientId:'CL002',gstin:'19ABCDE1234F1Z1',periods:{}});
 assert.equal(JSON.parse(context.localStorage.getItem(reviewKey)).clientId,'CL001');
 assert.equal(JSON.parse(context.localStorage.getItem(otherKey)).clientId,'CL002');
 const backup=context.bnxGstStore.backup();assert(backup.data[reviewKey]);assert(backup.data[otherKey]);
 await context.bnxGstStore.restore({app:'Balaji NextGen GST',data:{[reviewKey]:backup.data[reviewKey]}});
 assert.equal(persistent.get(reviewKey),backup.data[reviewKey]);
 await assert.rejects(context.bnxGstStore.saveReview('ERP_SESSION',{}));
 console.log('PASS: separate client review keys, confirmed storage, backup and restore, invalid storage key rejected');
 await assert.rejects(context.bnxGstStore.restore({app:'bad',data:{}}));
 console.log('PASS: backup scope excludes licence and ERP session, restore awaits transaction, current read reflects restored data, invalid backup rejected');
})().catch(e=>{console.error(e);process.exitCode=1})
