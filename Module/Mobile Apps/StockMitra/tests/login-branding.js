'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bnx-brand-')),port=19019,url='http://127.0.0.1:'+port;
const proc=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:dir,BNX_SEED_JOBS:'0'},stdio:'inherit'});
const nodes=new Map(),fake=()=>({innerHTML:'',style:{setProperty(){}},addEventListener(){},classList:{toggle(){}},content:''});
const document={documentElement:{style:{setProperty(){}}},querySelector(s){if(!nodes.has(s))nodes.set(s,fake());return nodes.get(s)}};
const ctx=vm.createContext({document,localStorage:{getItem(){return null},setItem(){}},Intl,Date,Math,Number,console,window:{scrollTo(){}},setTimeout(){},clearTimeout(){}});
(async()=>{try{
 for(let i=0;i<50;i++){try{await fetch(url+'/api/info');break}catch{await new Promise(r=>setTimeout(r,100))}}
 let logo=await fetch(url+'/balaji-brand.webp');assert.equal(logo.status,200);assert.equal(logo.headers.get('content-type'),'image/webp');
 let send=(role)=>fetch(url+'/api/login',{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify({email:'owner@balaji.demo',password:'DemoOwner!2027',role})});
 assert.equal((await send('admin')).status,403);assert.equal((await send('owner')).status,200);assert.equal((await send('')).status,200);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/i18n.js'),'utf8'),ctx);
 let js=fs.readFileSync(path.join(__dirname,'../public/app.js'),'utf8').replace(/\(async\(\)=>\{try\{demo=\(await api\('info'\)\)\.demo;await refresh\(\)\}catch\{login\(\)\}\}\)\(\);\s*(?=\nfunction feePlanner)/,'');
 vm.runInContext(js,ctx);let html=vm.runInContext("login(false);$('#root').innerHTML",ctx);
 for(let s of ['sm-wordmark','Powered by','balaji-brand.webp','Owner / Client','Staff / Partner','Fleet Coach','Super Admin','Approval Authority','Remember email','Show password','Join as Staff'])assert.ok(html.includes(s),s);
 assert.ok(!html.includes('Mobile / Email / Employee Code'),'must not advertise unsupported login');
 let registration=vm.runInContext("login(true);$('#root').innerHTML",ctx);assert.ok(registration.includes('adultConfirmed'));assert.ok(registration.includes('referralCode'));
 console.log('PASS: branding asset, role mismatch rejection, matching and optional role login, all five login cards and staff registration render.');
 }catch(e){console.error(e);process.exitCode=1}finally{proc.kill();fs.rmSync(dir,{recursive:true,force:true})}})();
