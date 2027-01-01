'use strict';
const crypto=require('node:crypto');
function createCloudStore(){
 const root=String(process.env.BNX_CLOUD_URL||'').replace(/\/$/,'');
 if(!root)return null;
 const url=new URL(root),token=process.env.BNX_CLOUD_TOKEN||'',hex=process.env.BNX_MEDIA_KEY||'';
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||token.length<32||! /^[a-f0-9]{64}$/i.test(hex))throw Error('Cloud requires HTTPS Worker origin, 32+ character BNX_CLOUD_TOKEN and 64 hex BNX_MEDIA_KEY');
 const key=Buffer.from(hex,'hex');
 async function request(path,body){
  const r=await fetch(root+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(60000)});
  const data=await r.json();
  if(!r.ok)throw Object.assign(new Error('Cloud storage: '+(data.error||'failed')), {code:r.status===409?409:503});
  return data;
 }
 const flatten=s=>{const m=new Map();if(s)for(const [collection,v] of Object.entries(s)) {
   if(collection==='config')m.set('config:config',{collection,id:'config',ordinal:0,value:v});
   else if(Array.isArray(v))v.forEach((value,ordinal)=>m.set(collection+':'+value.id,{collection,id:value.id,ordinal,value}));
 }return m;};
 let previous=null,revision=0;
 return {key,
  async load(){const x=await request('/storage/load');previous=x.state?structuredClone(x.state):null;revision=x.revision;return x.state;},
  async commit(state){
    const old=flatten(previous),next=flatten(state),put=[],remove=[];
    if(next.size>5000)throw Object.assign(new Error('Cloud pilot limit: 5,000 total records. Upgrade storage before further records.'),{code:413});
    for(const [k,v] of next)if(JSON.stringify(old.get(k))!==JSON.stringify(v))put.push(v);
    for(const [k,v] of old)if(!next.has(k))remove.push({collection:v.collection,id:v.id});
    if(!put.length&&!remove.length)return revision;
    const payload={revision,put,remove};
    if(Buffer.byteLength(JSON.stringify(payload))>8*1024*1024)throw Object.assign(new Error('Cloud commit exceeds pilot size limit'),{code:413});
    const x=await request('/storage/commit',payload);previous=structuredClone(state);revision=x.revision;return revision;
  },
  async putMedia(id,bytes){return request('/media/put',{id,data:bytes.toString('base64')});},
  async getMedia(id){return Buffer.from((await request('/media/get',{id})).data,'base64');},
  health:()=>request('/health'), sync:()=>request('/reports/sync',{}), backup:()=>request('/reports/backup',{}),
 };
}
module.exports={createCloudStore};
