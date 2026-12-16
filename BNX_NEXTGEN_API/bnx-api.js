/* BNX841: unified authenticated staging API. Writes deliberately disabled. */
(function(W){'use strict';
const base='https://balaji-nextgen-api.balajisoftware2013.workers.dev';
let token='';
let expiresAt=0;
let refreshToken='', refreshJob=null;
const sessionKey='BNX_SQL_TAB_SESSION_V3';
function binding(){try{const session=localStorage.getItem('ERP_SESSION'),client=localStorage.getItem('ERP_CLIENT'),expiry=Number(localStorage.getItem('ERP_EXPIRY'));return session&&client&&expiry>Date.now()?JSON.stringify([session,client]):null;}catch(e){return null;}}
function persist(){try{const b=binding();if(b&&token&&refreshToken)sessionStorage.setItem(sessionKey,JSON.stringify({binding:b,token,refreshToken,expiresAt}));else sessionStorage.removeItem(sessionKey);}catch(e){}}
function restore(){try{const x=JSON.parse(sessionStorage.getItem(sessionKey)||'null');if(x&&binding()&&x.binding===binding()&&x.refreshToken&&typeof x.token==='string'){token=x.token;refreshToken=x.refreshToken;expiresAt=Number(x.expiresAt)||0;}else sessionStorage.removeItem(sessionKey);}catch(e){}}

const authBase='https://pezyhjheqznkmrqblwgl.supabase.co/auth/v1/token';
const authKey='sb_publishable_Aj-OrZZWsYM8DOekAY2R2g_3qNOsh5Y';
async function renew(){
 if(!refreshToken)throw Error('SQL sign-in required');
 if(refreshJob)return refreshJob;
 const epoch=generation, old=refreshToken;
 const c=new AbortController(), timer=setTimeout(()=>c.abort(),15000);
 const job=(async()=>{try{
 const r=await fetch(authBase+'?grant_type=refresh_token',{method:'POST',headers:{apikey:authKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:old}),signal:c.signal,credentials:'omit',cache:'no-store'});
 const j=await r.json();if(epoch!==generation)throw Error('SESSION_CHANGED');
 if(!r.ok||!j.access_token||!j.refresh_token){if(r.status===400||r.status===401)W.BNX825.logout();throw Error('SQL session renewal failed');}
 const exp=Number(j.expires_in);if(!Number.isFinite(exp)||exp<=0)throw Error('Invalid session expiry');
 token=j.access_token;refreshToken=j.refresh_token;expiresAt=Date.now()+exp*1000;persist();
 }finally{clearTimeout(timer);}})();
 refreshJob=job;try{return await job;}finally{if(refreshJob===job)refreshJob=null;}
}
async function ensure(){if(token&&Date.now()<expiresAt-60000)return;if(refreshToken)return renew();if(!validToken())throw Error('SQL sign-in required');}
function validToken(){return !!token && Date.now()<expiresAt;}
 async function login(email,password,client){
   W.BNX825.logout();
   const epoch=generation;
   const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
   try {
     const r=await fetch('https://pezyhjheqznkmrqblwgl.supabase.co/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:'sb_publishable_Aj-OrZZWsYM8DOekAY2R2g_3qNOsh5Y','Content-Type':'application/json'},body:JSON.stringify({email,password}),signal:c.signal,credentials:'omit',cache:'no-store'});
     const j=await r.json(); if(!r.ok||!j.access_token)throw Error('Supabase login failed');
     if(epoch!==generation)throw Error('SESSION_CHANGED');
     W.BNX825.setToken(j.access_token); refreshToken=j.refresh_token||''; const active=generation;
     try {const result=await W.BNX825.bootstrap(client);if(active!==generation)throw Error('SESSION_CHANGED');persist();return result;}catch(e){if(active===generation)W.BNX825.logout();throw e;}
   }finally{clearTimeout(t);}
 }

const pending=new Map();
const masters=new Map();
async function bootstrap(client,refresh=false){await ensure();const hit=masters.get(client);if(!refresh&&hit&&Date.now()-hit.at<60000)return Promise.resolve(structuredClone(hit.data));return once('master:'+client,async()=>{const epoch=generation;const data=await call('/api/v1/bootstrap?client_id='+encodeURIComponent(client));if(epoch!==generation)throw Error("SESSION_CHANGED");masters.set(client,{at:Date.now(),data});return data;}).then(data=>structuredClone(data));}
let generation=0;
function once(key,fn){key=generation+':'+key;if(pending.has(key))return pending.get(key);const epoch=generation;const job=Promise.resolve().then(()=>{if(epoch!==generation)throw Error("SESSION_CHANGED");return fn();}).finally(()=>pending.delete(key));pending.set(key,job);return job;}
async function call(path,body){if(path!=='/health')await ensure();const epoch=generation;const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:c.signal,cache:'no-store',credentials:'omit'});const j=await r.json();if(epoch!==generation)throw Error("SESSION_CHANGED");if(r.status===401){W.BNX825.logout();throw Error('SQL session rejected; sign in again');}if(!r.ok||j.success!==true)throw Error(j.error||('HTTP '+r.status));return j;}finally{clearTimeout(t);}}
const reads=['GET_TABLE_FLOOR','GET_PENDING_KOT','GET_DSR_RANGE','GET_HISTORY_BILLS'];
const writes=['SAVE_ORDER','SAVE_BILL','SAVE_PAYMENT','RECEIVE_DUE'];
async function read(action,client,location='LOC00001',payload={}){
 if(!reads.includes(action))throw Error('Unsupported read');
 await ensure();
 if(typeof client!=='string'||!client||typeof location!=='string'||!location)throw Error('Client and location required');
 const body={action,clientId:client,locationId:location,payload:structuredClone(payload)};
 return once(JSON.stringify(body),async()=>{
   const j=await call('/api',body);
   if(reads.includes(action)&&
      (j.clientId!==client||j.locationId!==location||j.action!==action||!j.data||typeof j.data!=='object'||Array.isArray(j.data)))throw Error('SQL_RESPONSE_MISMATCH');
   return j;
 }).then(j=>structuredClone(j));
}
// Explicit staging API only. Never called by legacy POS handlers.
async function stagingWrite(action,client,location,requestId,payload){
 if(!writes.includes(action)||!token||!client||!location||! /^[A-Za-z0-9_-]{16,100}$/.test(requestId))throw Error('Valid action, token, client, location and stable request ID required');
 if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid payload');
 const epoch=generation;
 await ensure();
 const health=await call('/health');
 if(epoch!==generation)throw Error('SESSION_CHANGED');
 if(health.mode!=='STAGING'||health.gatewayWritesEnabled!==true)throw Error('STAGING_TRANSACTION_WRITES_DISABLED');
 const body={action,clientId:client,locationId:location,requestId,payload:structuredClone(payload)};
 try{const j=await call('/api',body);
 if(j.clientId!==client||j.locationId!==location||j.action!==action||j.requestId!==requestId||!j.data||typeof j.data!=='object'||Array.isArray(j.data))throw Error('SQL_RESPONSE_MISMATCH');
 return j;
 }catch(e){throw Object.assign(Error('SQL write not confirmed: '+e.message),{outcomeUnknown:true,requestId});}
}
function write(){return Promise.reject(Error('LIVE_POS_SQL_ROUTING_NOT_ACTIVATED'));}
function status(){return {version:'BNX861_SESSION_V3',sqlConnected:validToken()||!!refreshToken,writesEnabled:false,pendingRequests:pending.size,sessionGeneration:generation};}
W.BNX825=W.BNX818=W.BNX815=W.BNX814=W.BNX813=W.BNX812=Object.freeze({version:"BNX861_SESSION_V3",status,requestId:()=>"BNX841-"+crypto.randomUUID(),login,connected:()=>validToken()||!!refreshToken,history(client,location,from,to,limit=100,offset=0){return read("GET_HISTORY_BILLS",client,location,{from_date:from,to_date:to,limit,offset});},setToken(v){if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(v))throw Error('Valid Supabase access token required');const claims=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(v.split('.')[1].replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(v.split('.')[1].length/4)*4,'=')),c=>c.charCodeAt(0)))); if(!Number.isFinite(claims.exp)||claims.exp*1000<=Date.now())throw Error('SQL session expired'); refreshToken='';refreshJob=null;expiresAt=claims.exp*1000;token=v;generation++;pending.clear();masters.clear();},logout(){try{sessionStorage.removeItem(sessionKey);}catch(e){}token='';refreshToken='';refreshJob=null;expiresAt=0;generation++;pending.clear();masters.clear();},health:()=>call('/health'),bootstrap,read,write,stagingWrite,printers:(client,location='LOC00001')=>call('/api/v1/print-settings?client_id='+encodeURIComponent(client)+'&location_id='+encodeURIComponent(location))});
restore();
W.addEventListener("storage",e=>{if(e.key===null||["ERP_SESSION","ERP_CLIENT","ERP_EXPIRY","ERP_USER","ERP_ROLE"].includes(e.key))W.BNX825.logout();});
})(window);
