/* Balaji NextGen ERP — BNX840 V1: protected SQL reads */
(function(W){
'use strict';
if(W.BNX840)return;
const VERSION='BNX861_READ_V1',cache=new Map(),pending=new Map();
let generation=0;
function context(){
 if(!W.BNX839)throw new Error('SQL session bridge not loaded');
 const s=W.BNX839.status();
 if(!s.erpSession||!s.sqlConnected)throw new Error('Authenticated SQL connection required');
 return s;
}
function clear(){generation++;cache.clear();pending.clear();}
async function load(type,filter,force){
 const ctx=context(), key=JSON.stringify([ctx.client,ctx.location,ctx.sessionGeneration,type,filter]);
 const cached=cache.get(key);
 if(!force&&cached&&Date.now()-cached.time<2000)return structuredClone(cached.data);
 if(pending.has(key))return structuredClone(await pending.get(key));
 const session=generation,started=performance.now();
 const task=(async()=>{
 const result=type==='TABLES'?await W.BNX839.tables(filter):await W.BNX839.pendingKots(filter);
 const current=context();
 if(session!==generation||current.client!==ctx.client||current.location!==ctx.location||current.sessionGeneration!==ctx.sessionGeneration)throw new Error('Session changed during SQL read');
 if(result.success!==true)throw new Error('SQL read failed');
 const output={...result,readTimeMs:Math.round(performance.now()-started)};
 for(const [k,v] of cache)if(Date.now()-v.time>=2000)cache.delete(k);
 if(cache.size>=128)cache.delete(cache.keys().next().value);
 cache.set(key,{time:Date.now(),data:output});
 return output;
 })();
 pending.set(key,task);
 try{return structuredClone(await task);}finally{if(pending.get(key)===task)pending.delete(key);}
}
W.BNX840=Object.freeze({version:VERSION,clear,
 tables(myOnly=false,force=false){return load('TABLES',Boolean(myOnly),force);},
 pendingKots(station=null,force=false){return load('KOT',station,force);},
 status(){return {version:VERSION,cachedRequests:cache.size,pendingRequests:pending.size,productionWrites:false,sqlConnected:W.BNX839?.connected?.()||false};},
 async test(){clear();const results=await Promise.allSettled([this.tables(false,true),this.pendingKots(null,true)]);console.table(results.map((r,i)=>({action:i===0?'RUNNING_TABLES':'PENDING_KOT',status:r.status,timeMs:r.value?.readTimeMs??null,error:r.reason?.message??null})));return results;}
});
W.addEventListener('pagehide',clear);
console.info('[BNX840] Fast SQL read engine loaded.');
})(window);
