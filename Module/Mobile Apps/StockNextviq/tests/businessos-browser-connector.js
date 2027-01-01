'use strict';
// Test the actual inline connector shipped in the companion Business OS HTML.
// Uses synthetic source data in a VM and the real StockMitra HTTP endpoint.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process'),{once}=require('node:events');
const sourcePath=process.argv[2]||path.join(__dirname,'../../BusinessOS/balaji-business-os.html');
const html=fs.readFileSync(sourcePath,'utf8'),at=html.lastIndexOf('<script>'),script=html.slice(at+8,html.indexOf('</script>',at));
assert(script.includes('smBuildStockRows'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sm-bo-browser-')),port=19031,url='http://127.0.0.1:'+port,origin='https://www.balajinextgen.in';
const proc=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:dir,BNX_SEED_JOBS:'0'},stdio:'inherit'});
let owner;
async function call(route,data,cookie){const r=await fetch(url+'/api/'+route,{method:data===undefined?'GET':'POST',headers:{Origin:url,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});assert.equal(r.status,200,await r.clone().text());return {v:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
(async()=>{try{
 for(let n=0;n<100;n++){try{if((await fetch(url+'/api/info')).ok)break;}catch{}await new Promise(r=>setTimeout(r,60))}
 owner=(await call('login',{email:'owner@balaji.demo',password:'DemoOwner!2027'})).cookie;
 const client=(await call('state',undefined,owner)).v.me.client,token=(await call('action',{action:'businessOsLink',client,companyId:'DEMO',origin,enabled:true},owner)).v.result.token;
 const nodes=new Map(),getElementById=k=>{if(!nodes.has(k))nodes.set(k,{value:'',textContent:'',dataset:{},hidden:false,disabled:false});return nodes.get(k)},prefs=new Map();
 const fakeStore={getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)};
 let requests=[],database={items:[{id:'I1',name:'Connector test item',stock:5.25,pRate:12,sRate:20,unit:'Kg',openingStock:2,barcode:'BO-001'},{id:'I2',name:'Connector zero',stock:0,pRate:1,sRate:2,unit:'Nos'}],purchases:[{lineItems:[{id:'I1',qty:3,rate:20}]}]};
 const session={clientId:'DEMO',name:'Demo test',isDemo:true},ctx=vm.createContext({console,document:{getElementById},location:{origin},window:{confirm:()=>true},localStorage:fakeStore,SESSION:session,DB:database,setTimeout,clearTimeout,AbortController,URL,Date,fetch:async(u,opts)=>{requests.push({route:u,data:JSON.parse(opts.body),credentials:opts.credentials});return fetch(u,{...opts,headers:{...opts.headers,Origin:origin}})}});
 vm.runInContext(script,ctx);
 const w=ctx.window;assert.equal(getElementById('smEnabled').value,'no');assert.equal(getElementById('smSyncNow').disabled,true);
 getElementById('smEnabled').value='yes';w.smToggle();getElementById('smUrl').value=url;getElementById('smToken').value=token;
 await w.smRun(true);assert.match(getElementById('smResult').textContent,/Synced 2 item/);
 let stocks=(await call('state',undefined,owner)).v.stocks.filter(x=>x.source==='Business OS');assert.equal(stocks.length,2);assert.equal(stocks[0].qty,5.25);assert.equal(stocks[0].cost,16.8);assert.equal(stocks[1].qty,0);
 database.items[0].stock=8;await w.smRun(true);stocks=(await call('state',undefined,owner)).v.stocks.filter(x=>x.source==='Business OS');assert.equal(stocks.length,2);assert.equal(stocks[0].qty,8);
 assert(requests.every(r=>r.credentials==='omit'));assert(!JSON.stringify([...prefs.values()]).includes(token));
 assert(requests.filter(r=>r.data.action==='sync').every(r=>r.data.complete&&r.data.items.length===2));
 getElementById('smEnabled').value='no';w.smToggle();assert.equal(getElementById('smToken').value,'');assert.equal(getElementById('smSyncNow').disabled,true);
 assert.throws(()=>w.smBuildStockRows({items:[{id:'bad',name:'bad',stock:null}]}),/Invalid book stock/);
 console.log('PASS: shipped Business OS connector Yes/No, target verification, direct HTTP sync, moving-average cost, repeated click updates, no stored connection key.');
}catch(e){console.error(e);process.exitCode=1}finally{proc.kill();await once(proc,'exit');fs.rmSync(dir,{recursive:true,force:true})}})();
