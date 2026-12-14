/* BNX841: unified authenticated staging API. Writes deliberately disabled. */
(function(W){'use strict';
const base='https://balaji-nextgen-api.balajisoftware2013.workers.dev';
let token='';
 async function login(email,password,client){
   W.BNX825.logout();
   const epoch=generation;
   const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
   try {
     const r=await fetch('https://pezyhjheqznkmrqblwgl.supabase.co/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:'sb_publishable_Aj-OrZZWsYM8DOekAY2R2g_3qNOsh5Y','Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:c.signal,credentials:'omit',cache:'no-store'});
     const j=await r.json(); if(!r.ok||!j.access_token)throw Error('Supabase login failed');
     if(epoch!==generation)throw Error('SESSION_CHANGED');
     W.BNX825.setToken(j.access_token); const active=generation;
     try {const result=await W.BNX825.bootstrap(client);if(active!==generation)throw Error('SESSION_CHANGED');return result;}catch(e){if(active===generation)W.BNX825.logout();throw e;}
   }finally{clearTimeout(t);}
 }

const pending=new Map();
const masters=new Map();
function bootstrap(client,refresh=false){if(!token)throw Error('Supabase login required');const hit=masters.get(client);if(!refresh&&hit&&Date.now()-hit.at<60000)return Promise.resolve(structuredClone(hit.data));return once('master:'+client,async()=>{const epoch=generation;const data=await call('/api/v1/bootstrap?client_id='+encodeURIComponent(client));if(epoch!==generation)throw Error("SESSION_CHANGED");masters.set(client,{at:Date.now(),data});return data;}).then(data=>structuredClone(data));}
let generation=0;
function once(key,fn){key=generation+':'+key;if(pending.has(key))return pending.get(key);const epoch=generation;const job=Promise.resolve().then(()=>{if(epoch!==generation)throw Error("SESSION_CHANGED");return fn();}).finally(()=>pending.delete(key));pending.set(key,job);return job;}
async function call(path,body){const epoch=generation;const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:c.signal,cache:'no-store',credentials:'omit'});const j=await r.json();if(epoch!==generation)throw Error("SESSION_CHANGED");if(!r.ok||j.success!==true)throw Error(j.error||('HTTP '+r.status));return j;}finally{clearTimeout(t);}}
const reads=['GET_TABLE_FLOOR','GET_PENDING_KOT','GET_DSR_RANGE','GET_HISTORY_BILLS'];
const writes=['SAVE_ORDER','SAVE_BILL','SAVE_PAYMENT','RECEIVE_DUE'];
function read(action,client,location='LOC00001',payload={}){
 if(!reads.includes(action))throw Error('Unsupported read');
 if(!token)throw Error('Supabase login required');
 if(typeof client!=='string'||!client||typeof location!=='string'||!location)throw Error('Client and location required');
 const body={action,clientId:client,locationId:location,payload:structuredClone(payload)};
 return once(JSON.stringify(body),async()=>{
   const j=await call('/api',body);
   if(['GET_TABLE_FLOOR','GET_PENDING_KOT','GET_HISTORY_BILLS'].includes(action)&&
      (j.clientId!==client||j.locationId!==location||j.action!==action||!j.data||typeof j.data!=='object'||Array.isArray(j.data)))throw Error('SQL_RESPONSE_MISMATCH');
   return j;
 }).then(j=>structuredClone(j));
}
function write(action,client,location,requestId,payload){
 if(!writes.includes(action)||!token||! /^[A-Za-z0-9_-]{16,100}$/.test(requestId))throw Error('Valid action, token and stable request ID required');
 // No browser-side switch can enable writes in this release.
 return Promise.reject(Object.assign(Error('STAGING_TRANSACTION_WRITES_DISABLED'),{code:'STAGING_TRANSACTION_WRITES_DISABLED',outcomeUnknown:false}));
}
function status(){return {version:'BNX842_V1',sqlConnected:!!token,writesEnabled:false,pendingRequests:pending.size,sessionGeneration:generation};}
W.BNX825=W.BNX818=W.BNX815=W.BNX814=W.BNX813=W.BNX812=Object.freeze({version:"BNX842_V1",status,requestId:()=>"BNX841-"+crypto.randomUUID(),login,connected:()=>!!token,history(client,location,from,to,limit=100,offset=0){return read("GET_HISTORY_BILLS",client,location,{from_date:from,to_date:to,limit,offset});},setToken(v){if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(v))throw Error('Valid Supabase access token required');token=v;generation++;pending.clear();masters.clear();},logout(){token='';generation++;pending.clear();masters.clear();},health:()=>call('/health'),bootstrap,read,write,printers:(client,location='LOC00001')=>call('/api/v1/print-settings?client_id='+encodeURIComponent(client)+'&location_id='+encodeURIComponent(location))});
})(window);
