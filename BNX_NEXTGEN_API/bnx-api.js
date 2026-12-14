/* BNX812: isolated authenticated staging reader. Never intercepts legacy requests. */
(function(W){'use strict';
const base='https://balaji-nextgen-api.balajisoftware2013.workers.dev';
let token='';
async function call(path,body){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:c.signal,cache:'no-store',credentials:'omit'});const j=await r.json();if(!r.ok||j.success!==true)throw Error(j.error||('HTTP '+r.status));return j;}finally{clearTimeout(t);}}
async function read(action,client,location='LOC00001',payload={}){if(!['GET_TABLE_FLOOR','GET_PENDING_KOT'].includes(action))throw Error('Read-only staging');return call('/api',{action,clientId:client,locationId:location,payload});}
W.BNX812=Object.freeze({setToken(v){if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(v))throw Error('Valid Supabase access token required');token=v;},logout(){token='';},health:()=>call('/health'),bootstrap:client=>call('/api/v1/bootstrap?client_id='+encodeURIComponent(client)),read,printers:(client,location='LOC00001')=>call('/api/v1/print-settings?client_id='+encodeURIComponent(client)+'&location_id='+encodeURIComponent(location))});
})(window);
