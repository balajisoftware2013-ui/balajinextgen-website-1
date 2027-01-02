'use strict';
// Executes actual client code and callbacks against the HTTP server in a lightweight DOM shim.
// This checks markup and integration, not graphical browser layout.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'inven-ui-http-')),port=19043,base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:dir,BNX_DEMO_DEFAULT_INDUSTRY:'retail'},stdio:'inherit'});
let cookie='',nodes=new Map();const fake=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{toggle(){}},content:'',open:false,addEventListener(){},showModal(){this.open=true},close(){this.open=false}});
const document={documentElement:{style:{setProperty(){}}},querySelector(s){if(!nodes.has(s))nodes.set(s,fake());return nodes.get(s)},addEventListener(){}};
const context=vm.createContext({document,location:{origin:base,search:'',pathname:'/'},URL,URLSearchParams,localStorage:{getItem(){return null},setItem(){}},Intl,Date,Math,Number,console,window:{scrollTo(){}},setTimeout(){},clearTimeout(){},fetch:async (url,opts)=>{let res=await fetch(url,{...opts,headers:{...opts?.headers,Origin:base,...(cookie?{Cookie:cookie}:{})}});let c=res.headers.get('set-cookie');if(c)cookie=c.split(';')[0];return res;}});
const run=s=>vm.runInContext(s,context);
(async()=>{try{
 for(let i=0;i<100;i++){try{if((await fetch(base+'/api/info')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 let homepage=await (await fetch(base)).text();assert.ok(homepage.includes('bnx-server-app')&&homepage.includes('/app.js'));
 let centre=await (await fetch(base+'/demo.html')).text();assert.ok(centre.includes('Business Owner')&&centre.includes('demoRole'));
 run(await (await fetch(base+'/i18n.js')).text());run((await (await fetch(base+'/app.js')).text()).replace(/^\(async\(\)=>\{try\{demo=\(await api\('info'\)\)\.demo;[^\n]+$/m,''));
 await run("api('info')");await run("api('login',{email:'owner@balaji.demo',password:'DemoOwner!2027'})");await run("refresh()");assert.equal(run("S.stocks.length"),100);assert.ok(nodes.get('#root').innerHTML.includes('Industry stock workspace'));
 await run("changeDemoIndustry('electronics')");assert.equal(run("S.stocks.length"),100);assert.ok(nodes.get('#root').innerHTML.includes('Matching stock lines')&&nodes.get('#root').innerHTML.includes('Category'));
 run("stockCategory='Mobile';filterItems('')");assert.equal(run("stockSelection(S.stocks).length"),30);run("stockCategory='';stockStatus='Out of stock';filterItems('')");assert.ok(run("stockSelection(S.stocks).every(x=>x.qty<=0)"));
 run("stockStatus='All';filterItems('')");await run("act('item',{client:S.me.client,name:'UI sample',sku:'UI-1',category:'UI',qty:12,cost:20,price:25,unit:'Nos',location:'Main'})");assert.equal(run("S.stocks.length"),101);
 await run("previewDemoTally()");assert.ok(nodes.get('#dialog').innerHTML.includes('SIMULATION')&&nodes.get('#dialog').innerHTML.includes('Confirm demo sync'));
 await run("act('demoTallySync',demoTallyPreview)");assert.equal(run("S.stocks.length"),111);await run("previewDemoTally()");await run("act('demoTallySync',demoTallyPreview)");assert.equal(run("S.stocks.length"),111);
 await run("changeDemoIndustry('restaurant')");assert.ok(nodes.get('#root').innerHTML.includes('Basmati rice'));await run("changeDemoIndustry('electronics')");assert.equal(run("S.stocks.length"),111);assert.ok(nodes.get('#root').innerHTML.includes('UI sample'));
 console.log('PASS: served server entry and demo centre; actual app.js HTTP login, default General Retail, sector loading, filters, add stock, Tally preview and confirmed repeat, retained changes, UI rendering.');
}catch(e){console.error(e);process.exitCode=1}finally{child.kill();fs.rmSync(dir,{recursive:true,force:true})}})();
