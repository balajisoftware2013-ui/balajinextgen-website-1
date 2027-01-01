'use strict';
const {createCloudStore}=require('../lib/cloud-store');
const fs=require('node:fs'),path=require('node:path');
async function main(){
 const c=createCloudStore();if(!c)throw Error('Set cloud environment variables first.');
 const op=process.argv[2];
 if(op==='health')console.log(await c.health());
 else if(op==='sync')console.log(await c.sync());
 else if(op==='backup')console.log(await c.backup());
 else if(op==='migrate'){
   const root=process.argv[3];if(!root||process.argv[4]!=='CONFIRM_NEW_EMPTY_D1')throw Error('Usage: node cloud/maintenance.js migrate PATH CONFIRM_NEW_EMPTY_D1');
   const existing=await c.load();if(existing)throw Error('D1 already has data; refusing to overwrite.');
   const state=JSON.parse(fs.readFileSync(path.join(root,'db.json'),'utf8'));
   const key=fs.readFileSync(path.join(root,'media.key'));
   if(!key.equals(c.key))throw Error('BNX_MEDIA_KEY must match existing media.key; preserve it securely.');
   if(!state.users?.length||state.users.some(u=>u.email.endsWith('@balaji.demo')&&u.role!=='admin'))throw Error('Refusing sample demo data.');
   state.rewards??=[];state.config._mediaKeyFingerprint=require('node:crypto').createHash('sha256').update(c.key).digest('hex');
   for(const m of state.media){if(!/^[0-9a-f-]{36}$/i.test(m.id))throw Error('Invalid media ID');const b=fs.readFileSync(path.join(root,m.id+'.enc'));await c.putMedia(m.id,b);}
   const revision=await c.commit(state);console.log('Migration committed to D1 revision',revision);
 }else throw Error('Use health, sync, backup, or migrate.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
