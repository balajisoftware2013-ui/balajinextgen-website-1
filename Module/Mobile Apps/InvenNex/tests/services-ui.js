'use strict';
// Execute the actual service gallery and event callbacks with an HTTP server
// and a small DOM shim. This does not emulate visual layout or contact WhatsApp.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{spawn}=require('node:child_process'),crypto=require('node:crypto');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'inven-services-ui-')),port=19049,base='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:root},stdio:'inherit'});
const nodes=new Map(),doc={getElementById(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'',style:{},open:false,showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}},n=id=>doc.getElementById(id);
const routes=[];let cookie='',opened=0;
const context=vm.createContext({document:doc,crypto,console,window:{open(){opened++;throw Error('No actual WhatsApp navigation in test')}},FormData:class{constructor(f){this.data=f.values}[Symbol.iterator](){return Object.entries(this.data)[Symbol.iterator]()}},clearTimeout(){},setTimeout(){},fetch:async(route,opts)=>{routes.push(route);return fetch(base+route,{...opts,headers:{...opts?.headers,Origin:base,Cookie:cookie}})}});
(async()=>{try{
 for(let i=0;i<80;i++){try{if((await fetch(base+'/api/info')).ok)break}catch{}await new Promise(r=>setTimeout(r,50))}
 let login=await fetch(base+'/api/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email:'owner@balaji.demo',password:'DemoOwner!2027'})});cookie=login.headers.get('set-cookie').split(';')[0];
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/services.js'),'utf8'),context);
 for(let i=0;i<80&&!n('sv-cards').innerHTML.includes('Plumbing');i++)await new Promise(r=>setTimeout(r,50));
 assert.ok(n('services-root').innerHTML.includes('Balaji NextGen Services'));assert.ok(n('sv-cards').innerHTML.includes('Plumbing')&&n('sv-cards').innerHTML.includes('GST'));
 assert.ok(!routes.includes('/api/state'),'gallery must not load stock data');
 n('sv-category').value='Home & facility services';n('sv-category').onchange();assert.ok(n('sv-cards').innerHTML.includes('AC service')&&!n('sv-cards').innerHTML.includes('GST return'));
 n('sv-cards').onclick({target:{closest:()=>({dataset:{service:'plumbing'}})}});assert.ok(n('services-dialog').innerHTML.includes('Save demo request'));
 await n('sv-form').onsubmit({preventDefault(){},currentTarget:{values:{scope:'Fictional tap repair',area:'Demo location',terms:'on'}}});
 assert.ok(n('services-dialog').innerHTML.includes('Request saved'));assert.ok(n('services-dialog').innerHTML.includes('SR-'));assert.ok(n('services-dialog').innerHTML.includes('Open WhatsApp'));assert.ok(n('services-dialog').innerHTML.includes('https://wa.me/919002596512'));assert.equal(opened,0);assert.ok(n('sv-content').innerHTML.includes('Fictional tap repair'));
 console.log('PASS: service gallery loaded via lightweight API, category filter, request form, persisted reference, My requests, WhatsApp handoff link without automatic live contact in demo.');
}catch(e){console.error(e);process.exitCode=1}finally{child.kill();fs.rmSync(root,{recursive:true,force:true})}})();
