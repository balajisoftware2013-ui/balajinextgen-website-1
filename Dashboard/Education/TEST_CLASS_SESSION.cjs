const vm=require('vm'),fs=require('fs'),assert=require('assert');const tables={},cache={},files={};let ctr=0;
const rows=name=>(tables[name]||[]).map((v,i)=>({row:i+2,id:v[0].replace(/^'/,''),type:v[1],d:JSON.parse(v[2])}));
const tab=name=>({appendRow(v){(tables[name]||=[]).push(v)},getRange(row){return {setValues(v){tables[name][row-2]=v[0]}}}});
const ctx=vm.createContext({
 console,Date:class extends Date{static now(){return Date.parse('2027-01-02T14:00:00Z')}},
 liveRows_:rows,liveTab_:tab,deskText_:(v,n)=>String(v||'').trim().slice(0,n),deskRole_:p=>{if(p!=='valid')throw Error('Wrong PIN');return 'Teacher'},
 locked_:f=>f(),CacheService:{getScriptCache:()=>({get:k=>cache[k],put:(k,v)=>cache[k]=v})},
 Utilities:{getUuid:()=> 'id-'+(++ctr),base64Encode:b=>b},deskSave_:(fs)=>fs.map(f=>{let id='file-'+(++ctr);files[id]=f;return {id,name:f.name,type:f.type}}),
 deskTrash_:fs=>fs.forEach(f=>delete files[f.id]),DriveApp:{getFileById:id=>({getBlob:()=>({getName:()=>files[id].name,getContentType:()=>files[id].type,getBytes:()=>files[id].data})})}
});
vm.runInContext(fs.readFileSync('ClassSession.gs','utf8'),ctx);const call=(name,q)=>ctx[name](q);
const id='class-20270102',key='12345678901234567890',other='abcdefghijklmnopqrst';
assert.equal(call('classGet_',{}).classes[0].start,'2027-01-02T14:30:00.000Z');
assert.throws(()=>call('classAdmin_',{id,pin:'fake'}),/Wrong PIN/);
const profile={name:'Test User',profession:'Accountant',experience:'Fresher',interests:['GST Electronic Ledger'],problem:'Ledger mismatch',consent:true};
assert.throws(()=>call('classRegister_',{id,key,profile:{...profile,consent:false}}),/required/);
const first=call('classRegister_',{id,key,profile,files:[{type:'image/png',name:'test.png',data:'AAAA'}]});
assert.equal(first.key,undefined);assert.equal(first.attendance,'Not marked');assert.equal(first.files.length,1);assert.equal(call('classGet_',{id,key:other}).registration,null);
assert.throws(()=>call('classFile_',{id,participant:first.id,fileId:first.files[0].id,key:other}),/Wrong PIN/);
assert.equal(call('classFile_',{id,participant:first.id,fileId:first.files[0].id,key}).type,'image/png');
const again=call('classRegister_',{id,key,profile:{...profile,name:'Updated User'}});assert.equal(first.id,again.id);assert.equal(call('classAdmin_',{id,pin:'valid'}).participants.length,1);
const review=call('classReview_',{id,pin:'valid',participant:first.id,attendance:'Present',answer:'Reconcile ledger'});assert.equal(review.attendance,'Present');assert.equal(call('classGet_',{id,key}).registration.answer,'Reconcile ledger');
assert.throws(()=>call('classSave_',{pin:'valid',session:{...call('classGet_',{}).classes[0],meet:'javascript:alert(1)'}}),/HTTPS/);
let saved=call('classSave_',{pin:'valid',session:{...call('classGet_',{}).classes[0],meet:'https://example.com/test-only'}});assert.equal(saved.meet,'https://example.com/test-only');
saved=call('classSave_',{pin:'valid',session:{title:'Future session',start:'2027-01-03T14:30:00Z',end:'2027-01-03T16:00:00Z'}});assert.equal(call('classGet_',{}).classes.length,2);
call('classSave_',{pin:'valid',session:{...call('classGet_',{}).classes[0],status:'Completed'}});assert.throws(()=>call('classRegister_',{id,key,profile}),/closed/);
console.log('PASS: schedule, registration, deduplication, validation, private access, attachments, review, publishing future classes, closed registration');
