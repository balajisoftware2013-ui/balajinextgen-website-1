'use strict';
// Stable physical address, separate from the external system's book-stock key.
const keys=['area','block','rack','shelf','bin'];
const norm=v=>String(v??'').trim().toLowerCase();
const label=x=>[x.area,...['block','rack','shelf','bin'].filter(k=>x[k]).map(k=>k[0].toUpperCase()+k.slice(1)+' '+x[k])].join(' / ');
function makeLocation(b,id,now,fail){
 const out={id,created:now};
 for(const k of keys){const v=String(b[k]??'').trim();if(v.length>48||/[\/\r\n\x00-\x1f]/.test(v))fail('Location fields must be at most 48 characters, without slashes or control characters');out[k]=v;}
 if(!out.area)fail('Warehouse / shop is required');
 out.label=label(out);return out;
}
function findLocation(c,id,fail){const x=(c.storageLocations||[]).find(x=>x.id===id);if(!x)fail('Storage location not found for this client',404);return x;}
const display=x=>x.storage?.label||x.location||'Main location';
const same=(a,b)=>norm(a)===norm(b);
const round=n=>Math.round(n*1e6)/1e6;
const validQuantity=n=>Number.isFinite(n)&&Math.abs(n)<=1e9&&Math.abs(n-round(n))<1e-9;
module.exports={makeLocation,findLocation,display,same,round,validQuantity};
