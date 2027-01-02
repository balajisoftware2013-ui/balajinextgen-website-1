'use strict';
const crypto=require('node:crypto');
const LIST='Client service listing',REQ='Client service request';
const CATEGORIES=['Business & accounting','GST & tax support','Digital & technology','Home & facility services','Staffing & operations'];
const CATALOG=[
 ['business-setup','Business & accounting','Business setup & advisory','Discuss business setup, operations and documentation requirements.'],
 ['accounts','Business & accounting','Accounting & bookkeeping','Monthly bookkeeping, reconciliations and closing support.'],
 ['stock-audit','Business & accounting','Stock audit & inventory review','Physical stock verification and process review.'],
 ['month-close','Business & accounting','Month-end accounts support','Request accounting close, ledger review and data preparation.'],
 ['business-docs','Business & accounting','Business documentation','Request help organising business records and process documentation.'],
 ['gst','GST & tax support','GST return & reconciliation support','Request assistance with books, reconciliation and return preparation.'],
 ['annual-gst','GST & tax support','Annual GST workpapers','GSTR-9 / 9C preparation and reconciliation enquiry.'],
 ['tds','GST & tax support','TDS & tax compliance support','Request support for reconciliation, records and filing preparation.'],
 ['gst-registration','GST & tax support','GST registration support','Discuss registration or amendment documentation and assistance.'],
 ['income-tax','GST & tax support','Income tax documentation','Request professional assistance with records and preparation.'],
 ['website','Digital & technology','Website & digital presence','Business website, online catalogue and digital setup enquiry.'],
 ['erp','Digital & technology','ERP, POS & app setup','Discuss Balaji NextGen software and implementation requirements.'],
 ['tally','Digital & technology','Tally & software integration','Stock import, connectivity and workflow support.'],
 ['digital-marketing','Digital & technology','Digital marketing & branding','Request social media, business branding and digital campaign assistance.'],
 ['computer','Digital & technology','Computer & network support','Request assessment for computers, office networks and device setup.'],
 ['cctv','Digital & technology','CCTV & IT installation','Request an installation assessment for business premises.'],
 ['plumbing','Home & facility services','Plumbing','Request a qualified provider for plumbing and maintenance.'],
 ['electrical','Home & facility services','Electrical service','Request an appropriately qualified electrician for assessment or repairs.'],
 ['ac','Home & facility services','AC service & maintenance','Request AC servicing, installation assessment or repair.'],
 ['cleaning','Home & facility services','Cleaning & maintenance','Request workplace or facility cleaning support.'],
 ['carpentry','Home & facility services','Carpentry & fixtures','Request a provider assessment for furniture and fixture repairs.'],
 ['appliance','Home & facility services','Appliance maintenance','Request servicing or repair assessment for appliances.'],
 ['water-purifier','Home & facility services','Water purifier service','Request maintenance or repair assessment.'],
 ['staffing','Staffing & operations','Temporary workforce support','Request delivery, packing, retail or office support through Hire Staff.'],
 ['training','Staffing & operations','Staff training & process support','Request practical training and workplace process assistance.']
].map(([id,category,title,description])=>({id,category,title,description,providerName:'Balaji NextGen Services Desk',providerClient:'',status:'Enquiry',official:true}));
const fail=(m,c=400)=>{throw Object.assign(Error(m),{code:c})}, text=(v,n=300)=>String(v??'').trim().slice(0,n), req=(v,n,label)=>{let s=text(v,n);if(!s)fail(label+' required');return s}, now=()=>new Date().toISOString();
const listings=d=>d.requests.filter(x=>x.kind===LIST), requests=d=>d.requests.filter(x=>x.kind===REQ);
function access(d,u,id){if(!['owner','admin'].includes(u.role)||u.role==='owner'&&u.client!==id)fail('Access denied',403);let c=d.clients.find(x=>x.id===id);if(!c)fail('Client not found',404);return c}
function number(){return 'SR-'+crypto.randomBytes(6).toString('hex').toUpperCase()}
function view(d,u){
 if(!['owner','admin'].includes(u.role))return null;
 const jobs=requests(d).filter(x=>!x.providerClient&&(u.role==='admin'||x.client===u.client)).map(x=>{let v={...x};delete v.requestKey;return v});
 return {viewer:{role:u.role,client:u.client||'',language:u.language||'en'},clients:d.clients.filter(c=>u.role==='admin'||c.id===u.client).map(c=>({id:c.id,name:c.name,address:c.address})),categories:CATEGORIES,catalog:CATALOG,requests:jobs};
}
function action(d,u,b){
 if(!['owner','admin'].includes(u.role))fail('Access denied',403);
 if(b.action==='serviceRequest'){
  let c=access(d,u,b.client),official=CATALOG.find(x=>x.id===b.serviceId);
  if(!official)fail('Service unavailable',404);
  if(b.terms!==true)fail('Confirm permission to share this service request with the Balaji NextGen Services Desk');
  let key=text(b.requestKey,80);if(key){const old=requests(d).find(x=>x.client===c.id&&x.requestKey===key&&x.user===u.id);if(old)return old.id}
  if(requests(d).filter(x=>x.client===c.id).length>=1000)fail('Service request pilot limit');
  let t=now(),x={id:crypto.randomUUID(),kind:REQ,number:number(),client:c.id,user:u.id,serviceId:b.serviceId,category:official.category,title:official.title,providerClient:'',providerName:official.providerName,requesterName:c.name,scope:req(b.scope,1000,'Requirement'),area:req(b.area,250,'Service area'),preferredDate:text(b.preferredDate,30),contact:text(b.contact,80),status:'Requested',requestKey:key,time:t,created:t,updated:t};d.requests.push(x);return x.id;
 }
 let x=requests(d).find(x=>x.id===b.id&&!x.providerClient);if(!x)fail('Request not found',404);
 let requester=u.role==='owner'&&u.client===x.client,provider=u.role==='admin'&&!x.providerClient;if(!requester&&!provider)fail('Access denied',403);
 if(b.action==='serviceQuote'){
  if(!provider||!['Requested','Quoted'].includes(x.status))fail('Cannot quote this request',403);
  let n=Number(b.amount);if(b.amount===''||!Number.isFinite(n)||n<=0||n>10000000||Math.abs(n*100-Math.round(n*100))>1e-5)fail('Enter valid quotation amount');
  x.amount=Math.round(n*100)/100;x.quoteNote=req(b.note,900,'Quotation scope and terms');x.status='Quoted';x.quoted=now();
 }else if(b.action==='serviceStatus'){
  const allowed=(provider&&((x.status==='Accepted'&&b.status==='Scheduled')||(x.status==='Scheduled'&&b.status==='Completed')||(['Requested','Quoted'].includes(x.status)&&b.status==='Declined')))||(requester&&((x.status==='Quoted'&&b.status==='Accepted'&&b.terms===true)||(['Requested','Quoted'].includes(x.status)&&b.status==='Cancelled')||(x.status==='Completed'&&b.status==='Closed')));
  if(!allowed)fail('Invalid service status change',409);x.status=b.status;x.statusNote=text(b.note,400);
 }else fail('Unknown services action',404);
 x.updated=now();(x.history??=[]).push({status:x.status,at:x.updated,by:u.id});return x.id;
}
module.exports={LIST,REQ,CATEGORIES,CATALOG,view,action};
