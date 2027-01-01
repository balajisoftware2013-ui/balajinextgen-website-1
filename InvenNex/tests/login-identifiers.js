'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'snv-login-')),port=19039,url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[path.join(__dirname,'../server.js')],{env:{...process.env,PORT:String(port),BNX_MODE:'demo',BNX_DATA_DIR:root,BNX_SEED_JOBS:'0'},stdio:'inherit'});
async function req(r,b,cookie,expected=200){let resp=await fetch(url+r,b===undefined?{headers:{Cookie:cookie||''}}:{method:'POST',headers:{Origin:url,'Content-Type':'application/json',Cookie:cookie||''},body:JSON.stringify(b)});const v=await resp.json();assert.equal(resp.status,expected,JSON.stringify(v));return {v,cookie:resp.headers.get('set-cookie')?.split(';')[0]}}
async function login(identifier,password='DemoOwner!2027',role='owner',status=200){return req('/api/login',{identifier,password,role},null,status)}
(async()=>{try{
for(let i=0;i<50;i++){try{await fetch(url+'/api/info');break}catch{await new Promise(r=>setTimeout(r,100))}}
let admin=(await login('admin@balaji.demo','DemoAdmin!2027','admin')).cookie,owner=(await login('owner@balaji.demo')).cookie;
let s=(await req('/api/state',undefined,admin)).v,o=s.users.find(x=>x.role==='owner'),staff=s.users.find(x=>x.role==='staff'),mobile='9876501234';
await login('SNV-'+o.id.slice(0,8).toUpperCase());await login('SM-'+o.id.slice(0,8));await login(o.id);
await login(mobile,'DemoOwner!2027','owner',401);
await req('/api/action',{action:'setLoginMobile',user:o.id,mobile,confirmed:true},owner,403);
await req('/api/action',{action:'setLoginMobile',user:o.id,mobile,confirmed:false},admin,400);
await req('/api/action',{action:'setLoginMobile',user:o.id,mobile:'+91 '+mobile,confirmed:true},admin);
await login(mobile);await login('+91 '+mobile);await login(mobile,'WrongPassword!','owner',401);await login(mobile,'DemoOwner!2027','staff',403);
await req('/api/action',{action:'setLoginMobile',user:staff.id,mobile,confirmed:true},admin,400);
let other=(await req('/api/state',undefined,(await login('staff@balaji.demo','DemoStaff!2027','staff')).cookie)).v;assert.ok(other.users.every(u=>u.id!==o.id||!u.loginMobile));
await req('/api/action',{action:'setLoginMobile',user:o.id,mobile:'',confirmed:false},admin);
await login(mobile,'DemoOwner!2027','owner',401);await login('owner@balaji.demo');
await req('/api/action',{action:'accountStatus',staff:o.id,status:'Hold',remarks:'Test'},admin);
await login('SNV-'+o.id.slice(0,8),'DemoOwner!2027','owner',403);
console.log('PASS: email, employee code (new and legacy), full ID, verified mobile aliases, normalization, uniqueness, scope, role, removal and blocked-account enforcement.');
}catch(e){console.error(e);process.exitCode=1}finally{child.kill();fs.rmSync(root,{recursive:true,force:true})}})();
