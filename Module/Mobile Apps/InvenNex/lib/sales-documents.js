'use strict';
// Commercial estimates and orders. These records never post to Tally, POS, GST or stock.
const crypto=require('node:crypto');
const KIND='Sales document', TYPES=['Quotation','Customer order','Proforma invoice'], PREFIX={'Quotation':'QT','Customer order':'SO','Proforma invoice':'PI'};
const fail=(message,code=400)=>{throw Object.assign(Error(message),{code})}, text=(v,n=250)=>String(v??'').trim().slice(0,n), required=(v,n,label)=>{v=text(v,n);if(!v)fail(label+' required');return v}, stamp=()=>new Date().toISOString();
const all=d=>d.requests.filter(r=>r.kind===KIND);
function client(d,u,c){if(!['owner','admin'].includes(u.role))fail('Access denied',403);if(u.role==='owner'&&u.client!==c)fail('Access denied',403);let x=d.clients.find(x=>x.id===c);if(!x)fail('Client not found',404);return x}
function doc(d,u,id){let x=all(d).find(r=>r.id===id);if(!x)fail('Sales document not found',404);client(d,u,x.client);return x}
function decimal(v,scale,min,max,label){if(v===''||v==null||typeof v==='boolean')fail(label+' required');let n=Number(v),m=Math.round(n*scale);if(!Number.isFinite(n)||n<min||n>max||Math.abs(n*scale-m)>1e-5)fail('Invalid '+label);return m}
const cents=(v,label)=>decimal(v,100,0,100000000,label);
const amt=n=>n/100;
const date=(v,label)=>{let x=String(v??'');if(!/^\d{4}-\d{2}-\d{2}$/.test(x)||!Number.isFinite(Date.parse(x+'T00:00:00Z'))||new Date(x+'T00:00:00Z').toISOString().slice(0,10)!==x)fail('Invalid '+label);return x};
function party(o){o=o||{};return {name:required(o.name,120,'Customer name'),address:text(o.address,300),contact:text(o.contact,80),taxId:text(o.taxId,30)}}
function seller(c,b={}){return {name:c.name,address:c.address||'',taxId:text(b.taxId,30),contact:text(b.contact,80)}}
function calc(d,c,rows){
 if(!Array.isArray(rows)||!rows.length||rows.length>40)fail('Enter 1–40 line items');
 const seen=new Set();
 let lines=rows.map(r=>{
  if(!r||typeof r!=='object')fail('Invalid line');
  let stock=r.itemId?d.stocks.find(x=>x.id===r.itemId&&x.client===c.id):null;
  if(r.itemId&&!stock)fail('Stock item does not belong to this client',403);
  if(stock&&seen.has(stock.id))fail('Combine repeated stock lines');if(stock)seen.add(stock.id);
  const q=decimal(r.qty,1000,.001,1000000,'quantity'),rate=cents(r.rate,'rate'),disc=decimal(r.discount??0,100,0,100,'discount %'),tax=decimal(r.tax??0,100,0,100,'tax %');
  const gross=Math.round(q*rate/1000),discount=Math.round(gross*disc/10000),net=gross-discount,taxValue=Math.round(net*tax/10000),total=net+taxValue;
  // Keep all integer calculations within safe limits.
  if(!Number.isSafeInteger(total)||total>1e12)fail('Line amount exceeds limit');
  return {itemId:stock?.id||'',sku:stock?.sku||'',description:stock?stock.name:required(r.description,180,'Description'),unit:stock?.unit||required(r.unit||'Nos',30,'Unit'),hsn:text(r.hsn,20),qty:q/1000,rate:amt(rate),discount:disc/100,tax:tax/100,gross:amt(gross),discountAmount:amt(discount),net:amt(net),taxAmount:amt(taxValue),total:amt(total)};
 });
 return {lines,totals:totals(lines)}
}
function totals(lines){let s={gross:0,discount:0,net:0,tax:0,total:0};for(const l of lines){s.gross+=Math.round(l.gross*100);s.discount+=Math.round(l.discountAmount*100);s.net+=Math.round(l.net*100);s.tax+=Math.round(l.taxAmount*100);s.total+=Math.round(l.total*100)}if(s.total>1e13)fail('Document amount exceeds limit');return Object.fromEntries(Object.entries(s).map(([k,v])=>[k,amt(v)]))}
function number(d,c,type){let yr=new Date().getUTCFullYear(),tag=PREFIX[type]+'-'+c.id.slice(0,8).toUpperCase()+'-'+yr+'-',last=all(d).filter(x=>x.client===c.id&&x.number.startsWith(tag)).reduce((m,x)=>Math.max(m,Number(x.number.slice(tag.length))||0),0);return tag+String(last+1).padStart(5,'0')}
function make(d,u,c,type,fields){if(all(d).filter(x=>x.client===c.id).length>=2000)fail('Sales register pilot limit reached; archive via administrator',409);let t=stamp(),x={id:crypto.randomUUID(),kind:KIND,client:c.id,user:u.id,documentType:type,number:number(d,c,type),status:'Draft',created:t,time:t,updated:t,...fields};d.requests.push(x);return x}
function actions(d,u,b){
 if(!['admin','owner'].includes(u.role))fail('Access denied',403);
 if(b.action==='salesSave'){
  let c=client(d,u,b.client),type=b.type;if(!['Quotation','Customer order'].includes(type))fail('Choose quotation or customer order; generate proforma from confirmed order');
  let existing=b.id?doc(d,u,b.id):null;if(existing&&(existing.client!==c.id||existing.status!=='Draft'||existing.documentType!==type))fail('Only matching drafts can be edited',409);
  const dateValue=date(b.date,'document date'),validUntil=b.validUntil?date(b.validUntil,'validity / due date'):'';
  if(validUntil&&validUntil<dateValue)fail('Validity / due date cannot precede document date');
  let values={customer:party(b.customer),seller:seller(c,b.seller),date:dateValue,validUntil,terms:text(b.terms,1200),deliveryAddress:text(b.deliveryAddress,300),...calc(d,c,b.lines),updated:stamp()};
  if(existing){Object.assign(existing,values);return existing.id}
  // Retry of an identical creation request returns the existing record (no second number).
  let key=text(b.requestKey,80);if(key){let old=all(d).find(x=>x.client===c.id&&x.user===u.id&&x.requestKey===key);if(old)return old.id;}
  return make(d,u,c,type,{...values,requestKey:key}).id
 }
 if(b.action==='salesImportQr'){
  let c=client(d,u,b.client),q=c.customerShop?.orders?.find(x=>x.id===b.qrId);
  if(!q||!['Accepted','Ready','Completed'].includes(q.status))fail('Accept the QR order in Customer QR first');
  let old=all(d).find(x=>x.client===c.id&&x.qrId===q.id);if(old)return old.id;
  let lines=q.lines.map(l=>{let x=d.stocks.find(s=>s.client===c.id&&s.id===l.id);return {itemId:x?.id||'',description:l.name,unit:l.unit,qty:l.qty,rate:l.price??x?.price??0,tax:0,discount:0}});
  return make(d,u,c,'Customer order',{customer:party({name:q.name||'Walk-in customer'}),seller:seller(c),date:stamp().slice(0,10),validUntil:'',terms:'Review rates and customer details before confirming. Imported from QR order '+q.number,deliveryAddress:'',qrId:q.id,qrNumber:q.number,...calc(d,c,lines)}).id;
 }
 let x=doc(d,u,b.id),c=client(d,u,x.client);
 if(b.action==='salesStatus'){
  let allowed=x.documentType==='Quotation'?{Draft:['Issued','Cancelled'],Issued:['Accepted','Cancelled'],Accepted:['Cancelled']}:x.documentType==='Customer order'?{Draft:['Confirmed','Cancelled'],Confirmed:['Ready','Cancelled'],Ready:['Dispatched','Cancelled'],Dispatched:['Delivered'],Delivered:[]}: {Draft:['Issued','Cancelled'],Issued:['Cancelled']};
  if(!allowed[x.status]?.includes(b.status))fail('Invalid document status change',409);
  if(b.status==='Cancelled'&&all(d).some(y=>y.client===x.client&&y.parentId===x.id&&y.status!=='Cancelled'))fail('Cancel linked documents first',409);
  // A converted draft may be edited but the original document remains unchanged.
  x.status=b.status;x.updated=stamp();(x.history??=[]).push({status:x.status,at:x.updated,by:u.id,note:text(b.note,300)});return x.id;
 }
 if(b.action==='salesConvert'){
  const type=b.type;
  if(!((x.documentType==='Quotation'&&x.status==='Accepted'&&type==='Customer order')||(x.documentType==='Customer order'&&['Confirmed','Ready','Dispatched','Delivered'].includes(x.status)&&type==='Proforma invoice')))fail('Accept quotation / confirm order before conversion',409);
  let prior=all(d).find(y=>y.client===c.id&&y.parentId===x.id&&y.documentType===type&&y.status!=='Cancelled');if(prior)return prior.id;
  // Frozen original figures, not current master prices. Draft order may subsequently be edited.
  return make(d,u,c,type,{customer:structuredClone(x.customer),seller:structuredClone(x.seller),date:stamp().slice(0,10),validUntil:'',terms:x.terms,deliveryAddress:x.deliveryAddress,lines:structuredClone(x.lines),totals:structuredClone(x.totals),parentId:x.id,parentNumber:x.number}).id;
 }
 fail('Unknown sales action',404)
}
function view(d,u){if(!['owner','admin'].includes(u.role))return [];return all(d).filter(x=>u.role==='admin'||x.client===u.client).map(({requestKey,user,...x})=>x)}
function qrView(d,u){if(!['owner','admin'].includes(u.role))return [];const docs=all(d);return d.clients.filter(c=>u.role==='admin'||c.id===u.client).flatMap(c=>(c.customerShop?.orders||[]).filter(q=>['Accepted','Ready','Completed'].includes(q.status)).map(q=>({client:c.id,id:q.id,number:q.number,name:q.name,status:q.status,total:q.total,lines:q.lines.length,converted:docs.some(x=>x.client===c.id&&x.qrId===q.id)})))}
module.exports={KIND,actions,view,qrView,calc};
