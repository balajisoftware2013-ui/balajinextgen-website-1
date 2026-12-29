import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const secret='b'.repeat(64);
class Sheet {
 constructor(){this.rows=[];}
 getLastRow(){return this.rows.length;}
 getMaxRows(){return 100;}
 getRange(row,col,n=1,m=1){const sheet=this;return {
 getValues(){return Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>sheet.rows[row+i-1]?.[col+j-1]??''));},
 getDisplayValues(){return this.getValues().map(x=>x.map(String));},
 setValues(values){for(let i=0;i<n;i++){let r=sheet.rows[row+i-1]??=[];for(let j=0;j<m;j++)r[col+j-1]=values[i][j];}return this;},
 setNumberFormat(){return this;},
 createTextFinder(value){return {
 matchEntireCell(){return this;},
 findAll(){const out=[];for(let i=0;i<n;i++)if(String(sheet.rows[row+i-1]?.[col-1])===value)out.push({getRow:()=>row+i});return out;},
 findNext(){return this.findAll()[0]??null;}
 }}
 };}
 appendRow(row){this.rows.push(row);}
}
const tabs={};
const ss={getSheetByName:n=>tabs[n]??null,insertSheet(n){return tabs[n]=new Sheet()}};
const c={Date,Number,PropertiesService:{getScriptProperties:()=>({getProperty:()=>secret})},SpreadsheetApp:{openById:()=>ss,flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},ContentService:{MimeType:{JSON:'json'},createTextOutput(s){return {setMimeType(){return JSON.parse(s)}}}},Logger:{log(){}}};
vm.createContext(c);vm.runInContext(readFileSync(new URL('./05_BNX_APP_USER_MASTER.gs',import.meta.url),'utf8'),c);
for(const [n,h] of Object.entries(c.BNX_APP_HEAD))tabs[n]=new Sheet(),tabs[n].rows.push(h);
const id='1a111111-1111-4111-8111-111111111111';
const makeEvent=(no,access,total)=>({action:'BNX_APP_SYNC',syncSecret:secret,user:{USER_ID:id,NAME:'Sample',MOBILE:'9876543210',EMAIL:'test@example.invalid',COMPANY_NAME:'Company',APP_NAME:'Balaji NextGen GST',FIRST_REGISTRATION:'2026-12-29T00:00:00Z',LAST_ACCESS:access,TOTAL_VISITS:total,PLATFORM:'Web',APP_VERSION:'2.2.0',TERMS_ACCEPTED:true,TERMS_VERSION:'v5',CONSENT_DATE:'2026-12-29T00:00:00Z',STATUS:'Active'},visit:{SESSION_ID:id+':'+no,ACCESS_DATE:access,PLATFORM:'Web',APP_VERSION:'2.2.0'}});
const newer=makeEvent('2a222222-2222-4222-8222-222222222222','2026-12-29T10:00:00Z',2);
const older=makeEvent('3a333333-3333-4333-8333-333333333333','2026-12-29T09:00:00Z',1);
assert.equal(c.BNX_APP_SYNC_({...newer,syncSecret:'wrong'}).status,'UNAUTHORIZED');
assert.equal(c.BNX_APP_SYNC_(newer).status,'SYNC_SUCCESS');
assert.equal(c.BNX_APP_SYNC_(newer).status,'SYNC_SUCCESS');
assert.equal(c.BNX_APP_SYNC_(older).status,'SYNC_SUCCESS');
assert.equal(tabs.BNX_APP_USERS.rows.length,2);
assert.equal(tabs.BNX_APP_USERS.rows[1][8],2);
assert.equal(tabs.BNX_APP_USAGE.rows.length,3);
assert.equal(c.BNX_APP_SYNC_({...newer,user:{...newer.user,TERMS_ACCEPTED:false}}).status,'INVALID_RECORD');
console.log('PASS: receiver secret check, explicit consent, master upsert, idempotent visit, and older snapshot preservation.');
