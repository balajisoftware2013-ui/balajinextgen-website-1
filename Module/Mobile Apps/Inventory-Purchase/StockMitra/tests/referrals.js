'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),crypto=require('node:crypto'),r=require('../lib/referrals');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sm-referral-')),base='http://127.0.0.1:19025',day=86400000;
let child;
const now=Date.now(),iso=d=>new Date(d).toISOString(),eligible=(id)=>({id,role:'staff',created:iso(now-50*day),status:'Active',profile:{verified:true,coachVerified:true}});
const a=eligible('inviter'),b=eligible('worker'),record={referrer:a.id,referred:b.id,status:'Pending',amount:300};
const job=(time,paid=1000,status='Approved')=>({id:crypto.randomUUID(),staff:b.id,status,fee:1000,tip:0,paid,checkout:{time:iso(time)},ownerReview:{time:iso(time)}});
const sample={users:[a,b],jobs:[job(now-35*day),job(now-6*day)]};
assert.equal(r.referralProgress(sample,record,now).eligible,false,'29-day span is not enough even after waiting');
sample.jobs[1].paid=999;assert.equal(r.referralProgress(sample,record,now).eligible,false);
sample.jobs.push(job(now-5*day));assert.equal(r.referralProgress(sample,record,now).eligible,true,'30-day span + fully paid later visit');
b.status='Hold';assert.equal(r.referralProgress(sample,record,now).eligible,false);b.status='Active';
assert.equal(r.referralProgress(sample,{...record,referrer:b.id},now).eligible,false);
assert.equal(r.referralProgress(sample,{...record,status:'Approved'},now).eligible,false);
async function start(){child=spawn(process.execPath,['server.js'],{cwd:path.join(__dirname,'..'),env:{...process.env,PORT:'19025',BNX_MODE:'demo',BNX_DATA_DIR:dir,BNX_SEED_JOBS:'0'},stdio:'inherit'});for(let i=0;i<100;i++){try{if((await fetch(base+'/api/info')).ok)return;}catch{}await new Promise(z=>setTimeout(z,50));}throw Error('Server did not start');}
async function stop(){if(child&&child.exitCode===null){child.kill();await once(child,'exit');}}
async function call(route,data,cookie,expected=200){const x=await fetch(base+'/api/'+route,{method:data===undefined?'GET':'POST',headers:{Origin:base,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});const v=await x.json();assert.equal(x.status,expected,JSON.stringify(v));return {v,cookie:x.headers.get('set-cookie')?.split(';')[0]};}
const login=async(email,password)=>(await call('login',{email,password})).cookie;
const state=async c=>(await call('state',undefined,c)).v;
const action=(c,name,data,expected=200)=>call('action',{action:name,...data},c,expected);
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZkAAAAASUVORK5CYII=';
(async()=>{try{
 await start();
 let admin=await login('admin@balaji.demo','DemoAdmin!2027'),referrer=await login('staff@balaji.demo','DemoStaff!2027'),coach=await login('coach@balaji.demo','DemoCoach!2027'),owner=await login('owner@balaji.demo','DemoOwner!2027');
 const code=(await state(referrer)).referral.code;assert.match(code,/^SMR-[A-F0-9]{12}$/);
 let applicant={name:'Sample Student',email:'student@example.test',password:'StudentTest2027!',category:'Student',preference:'Part-time',availabilityNote:'Weekends',adultConfirmed:true,terms:true,referralCode:code};
 await call('register',{...applicant,adultConfirmed:false},undefined,400);
 await call('register',{...applicant,referralCode:'INVALID'},undefined,400);
 await call('register',{...applicant,email:'staff@balaji.demo'},undefined,400);
 await call('register',applicant);
 await call('register',applicant,undefined,400);
 await call('register',{...applicant,email:'professional@example.test',name:'Sample Professional',category:'Professional',referralCode:''});
 const recruit=await login(applicant.email,applicant.password),professional=await login('professional@example.test',applicant.password);
 assert.equal((await state(recruit)).me.workCategory,'Student');assert.equal((await state(professional)).me.workCategory,'Professional');
 assert.equal((await state(recruit)).referral.code,'');assert.equal((await state(recruit)).referral.joinedViaReferral,true);assert.equal((await state(recruit)).referral.records.length,0);
 assert.equal((await state(owner)).referral,null);assert.equal((await state(coach)).referral,null);
 const ar=(await state(admin)).referral.records[0];assert.equal(ar.status,'Pending');assert.equal(ar.amount,300);assert.equal((await state(admin)).referral.records.length,1);
 await action(referrer,'referralReview',{id:ar.id,status:'Approved',remarks:'Test'},403);
 await action(admin,'referralReview',{id:ar.id,status:'Approved',remarks:'Too early'},409);
 assert.equal((await state(referrer)).wallet.available,0);
 await action(recruit,'profile',{identity:'1234',bankLast4:'5678',mobile:'0000000000',terms:true,photo:png,proof:png,bankProof:png});
 await action(admin,'verifyStaff',{staff:ar.referred,approve:true});await action(coach,'verifyStaff',{staff:ar.referred,approve:true});
 assert.ok((await state(recruit)).referral.code);
 await action(recruit,'workPreference',{category:'Student',preference:'Flexible',note:'Saturday'});assert.equal((await state(recruit)).me.workPreference,'Flexible');
 // Test-only fixture simulates work over a month without changing the production clock.
 await stop();const dbPath=path.join(dir,'db.json'),db=JSON.parse(fs.readFileSync(dbPath));const worker=db.users.find(x=>x.id===ar.referred);worker.created=iso(now-40*day);
 const jid=()=>crypto.randomUUID();
 for(const t of [now-35*day,now-5*day])db.jobs.push({id:jid(),client:db.clients[0].id,staff:worker.id,status:'Approved',fee:1000,paid:1000,tip:0,checkout:{time:iso(t)},ownerReview:{time:iso(t)},created:iso(t),date:iso(t).slice(0,10),frequency:'One-time',payments:[]});
 fs.writeFileSync(dbPath,JSON.stringify(db));await start();
 admin=await login('admin@balaji.demo','DemoAdmin!2027');referrer=await login('staff@balaji.demo','DemoStaff!2027');
 assert.equal((await state(admin)).referral.records[0].progress.eligible,true);assert.equal((await state(referrer)).wallet.available,0);
 await action(admin,'referralReview',{id:ar.id,status:'Approved',remarks:'Verified paid work, checked unique partner'});
 assert.equal((await state(referrer)).wallet.referralEarned,300);assert.equal((await state(referrer)).wallet.available,300);
 await action(admin,'referralReview',{id:ar.id,status:'Approved',remarks:'Duplicate'},400);
 await action(referrer,'withdraw',{amount:301},400);await action(referrer,'withdraw',{amount:300});
 assert.equal((await state(referrer)).wallet.available,0);assert.equal((await state(referrer)).wallet.reserved,300);
 await stop();await start();referrer=await login('staff@balaji.demo','DemoStaff!2027');assert.equal((await state(referrer)).wallet.referralEarned,300);assert.equal((await state(referrer)).wallet.reserved,300);
 console.log('PASS: adult Student/Professional registration, referral code, own records only, 30-day paid-work rule, role gates, one ₹300 credit, wallet withdrawal and persistence.');
}finally{await stop();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
