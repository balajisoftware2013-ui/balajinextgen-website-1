'use strict';
const crypto=require('node:crypto');
const SOURCE='Business OS', LIFE=30*86400000;
const digest=t=>crypto.createHash('sha256').update(t).digest('hex');
const norm=s=>String(s??'').trim().toLowerCase();
function httpOrigin(value,fail){
 let u;try{u=new URL(value)}catch{fail('Enter the exact Business OS website origin')}
 if(!u||u.origin!==value||u.username||u.password||!(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))))fail('Use the exact HTTPS origin (HTTP only on localhost)');
 return u.origin;
}
const usable=(link,t=Date.now())=>!!(link?.enabled&&link.hash&&Date.parse(link.expires)>t);
function publicLink(link){if(!link)return undefined;const {hash,...safe}=link;return {...safe,active:usable(link)}}
function issue(c,b,stocks,fail,demo=false){
 const company=String(b.companyId??'').trim();
 if(!/^[A-Za-z0-9_.:-]{1,120}$/.test(company)||(!demo&&company.toUpperCase()==='DEMO'))fail('Enter the Business OS client ID (not the spreadsheet ID)');
 if(stocks.some(x=>x.client===c.id&&x.source===SOURCE&&x.sourceCompanyId!==company))fail('This StockNextviq client already has stock from a different Business OS account; contact admin to reconcile');
 const origin=httpOrigin(String(b.origin??'').trim(),fail),token='smbo_'+crypto.randomBytes(32).toString('hex');
 const prev=c.businessOsLink;c.businessOsLink={companyId:company,origin,enabled:true,hash:digest(token),createdAt:new Date().toISOString(),expires:new Date(Date.now()+LIFE).toISOString(),lastSync:prev?.lastSync,lastResult:prev?.lastResult};
 return {token,clientId:c.id,clientName:c.name,companyId:company,origin,expires:c.businessOsLink.expires};
}
function authenticate(clients,users,origin,bearer,companyId,fail){
 if(!/^Bearer smbo_[a-f0-9]{64}$/.test(String(bearer||'')))fail('Valid StockNextviq connection key required',401);
 const hash=Buffer.from(digest(bearer.slice(7)),'hex');
 let c=clients.find(c=>{const l=c.businessOsLink;return usable(l)&&typeof l.hash==='string'&&/^[a-f0-9]{64}$/.test(l.hash)&&crypto.timingSafeEqual(Buffer.from(l.hash,'hex'),hash)});
 if(!c||c.businessOsLink.origin!==origin||c.businessOsLink.companyId!==companyId||!users.some(u=>u.role==='owner'&&u.client===c.id&&u.status==='Active'))fail('Connection key expired, disabled, or does not match this company / website',403);
 return c;
}
function text(value,max,label,fail,required=true){const s=String(value??'').trim();if((required&&!s)||s.length>max||/[\x00-\x1f]/.test(s))fail('Invalid '+label);return s;}
function number(value,min,max,label,fail){if(value==null||value===''||typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)fail('Invalid '+label);return value;}
// Planning is non-mutating. A collision or invalid row rejects the entire snapshot.
function plan(d,c,body,fail){
 const {items,companyId}=body;
 if(body.complete!==true||!Array.isArray(items)||items.length<1||items.length>5000)fail('A complete, non-empty snapshot of up to 5,000 item rows is required');
 const own=d.stocks.filter(x=>x.client===c.id),managed=own.filter(x=>x.source===SOURCE&&x.sourceCompanyId===companyId),byId=new Map();
 for(const x of managed){if(byId.has(x.sourceItemId))fail('Duplicate linked source ID; contact administrator');byId.set(x.sourceItemId,x)}
 const usedIds=new Set(),usedSku=new Set(),updates=[];
 for(const raw of items){
  if(!raw||typeof raw!=='object')fail('Invalid item row');
  const sourceItemId=text(raw.id,120,'Business OS item ID',fail),name=text(raw.name,160,'item name',fail),sku=text(raw.sku||sourceItemId,120,'SKU',fail),unit=text(raw.unit||'Nos',48,'unit',fail);
  if(usedIds.has(sourceItemId)||usedSku.has(norm(sku)))fail('Duplicate Business OS item ID / SKU: '+sku);
  usedIds.add(sourceItemId);usedSku.add(norm(sku));
  const qty=number(raw.qty,-1e9,1e9,'stock quantity: '+sku,fail),cost=number(raw.cost,0,1e12,'stock cost: '+sku,fail),price=number(raw.price,0,1e12,'selling price: '+sku,fail);
  const old=byId.get(sourceItemId);
  // Block collisions with unrelated internal/Tally/software items before a quantity is duplicated.
  if(own.some(x=>x.id!==old?.id&&(norm(x.sku)===norm(sku)||(x.source!==SOURCE&&norm(x.name)===norm(name)&&norm(x.unit)===norm(unit)))))fail('Existing stock conflicts with Business OS item '+sku+'; reconcile other source before syncing',409);
  updates.push({old,data:{name,sku,qty,cost,price,unit,source:SOURCE,sourceCompanyId:companyId,sourceItemId,sourceMissing:false}});
 }
 const missing=managed.filter(x=>!usedIds.has(x.sourceItemId));
 return {updates,missing};
}
function apply(d,c,body,{fail,id,now}){
 const {updates,missing}=plan(d,c,body,fail),time=now();
 let inserted=0,updated=0;
 for(const {old,data} of updates){
  if(old){Object.assign(old,data,{updated:time});updated++}
  else{d.stocks.push({id:id(),client:c.id,location:'Business OS book stock',img:'',...data,updated:time});inserted++}
 }
 // Keep missing rows with an explicit warning. Never delete or zero a possibly missing source item.
 for(const x of missing){x.sourceMissing=true;x.updated=time}
 const result={inserted,updated,missing:missing.length,total:updates.length,syncedAt:time,clientId:c.id,clientName:c.name};
 c.source=SOURCE;c.lastSync=time;c.businessOsLink.lastSync=time;c.businessOsLink.lastResult=result;
 return result;
}
module.exports={SOURCE,usable,publicLink,issue,authenticate,apply};
