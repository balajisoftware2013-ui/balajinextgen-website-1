'use strict';
const crypto=require('node:crypto');
const SERVICES=['Delivery helper','Loading / unloading helper','Retail sales support','POS / billing support','Accounting / bookkeeping','Month-end accounting support','Event / festival support','Warehouse / packing','Restaurant service support','Data entry / office support','Stockroom support','Other specified support'];
const REASONS=['One-time workload','Daily temporary support','Weekly support','Month-end / year-end','Festival / seasonal','Special event','Emergency replacement','Other'];
const error=(message,code=400)=>{throw Object.assign(Error(message),{code})}, now=()=>new Date().toISOString(), text=(v,n=300)=>String(v??'').trim().slice(0,n), required=(v,n,label)=>{let s=text(v,n);if(!s)error(label+' required');return s};
function num(v,min,max,label,scale=100){let n=Number(v);if(v===''||v==null||typeof v==='boolean'||!Number.isFinite(n)||n<min||n>max||Math.abs(n*scale-Math.round(n*scale))>1e-5)error('Invalid '+label);return Math.round(n*scale)/scale}
function date(v){let s=String(v??'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T00:00:00Z'))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)error('Invalid shift date');return s}
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function range(a,b){a=date(a);b=date(b);let start=Date.parse(a+'T00:00:00Z'),end=Date.parse(b+'T00:00:00Z'),days=(end-start)/86400000+1;if(days<1||days>14)error('Choose 1–14 consecutive days per request');return Array.from({length:days},(_,i)=>new Date(start+i*86400000).toISOString().slice(0,10))}
const is=j=>j?.kind==='staffing';
function permitted(d,u,client){if(!['admin','owner'].includes(u.role)||u.role==='owner'&&u.client!==client)error('Access denied',403);let c=d.clients.find(x=>x.id===client);if(!c)error('Client not found',404);return c}
function group(d,u,key){let jobs=d.jobs.filter(j=>is(j)&&j.staffingGroup===key);if(!jobs.length)error('Staffing request not found',404);permitted(d,u,jobs[0].client);return jobs;}
function request(d,u,b){
 let c=permitted(d,u,b.client),service=b.service;if(!SERVICES.includes(service))error('Choose a staffing service');
 if(!REASONS.includes(b.reason))error('Choose workload type');let dates=range(b.startDate,b.endDate),people=num(b.people,1,10,'workers',1),hours=num(b.hours,1,12,'hours per shift',4);
 if(dates[0]<today())error('Start date cannot be in the past');if(dates.length*people>30)error('Maximum 30 individual shifts per request');
 let startTime=String(b.startTime||'');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime))error('Enter valid shift start time');
 let note=required(b.scope,1200,'Work scope'),site=required(b.site||c.address,300,'Work address'),safety=required(b.safety,600,'Workplace / safety requirements');
 if(b.terms!==true)error('Confirm role suitability and safe working arrangements');
 let key=text(b.requestKey,80);if(key){let old=d.jobs.find(j=>is(j)&&j.client===c.id&&j.requestKey===key&&j.requestedBy===u.id);if(old)return old.staffingGroup}
 let g=crypto.randomUUID(),time=now(),configured=Number(d.config.staffingRates?.[service]||0),estimate=Math.round(configured*hours*100)/100;
 for(let day of dates)for(let slot=1;slot<=people;slot++){
  d.jobs.push({id:crypto.randomUUID(),kind:'staffing',staffingGroup:g,groupNumber:'HR-'+g.slice(0,8).toUpperCase(),staffingSlot:slot,staffingPeople:people,staffingDays:dates.length,requestedBy:u.id,requestKey:key,client:c.id,status:'Requested',frequency:'One-time',billing:'Per visit',mode:service,date:day,site,pin:null,note,quoteInputs:{hours,people,days:dates.length},estimate,fee:0,staffFee:0,tip:0,paid:0,created:time,staffing:{service,reason:b.reason,startTime,hours,startDate:dates[0],endDate:dates.at(-1),safety}});
 }
 return g
}
function groupActions(d,u,b){
 if(b.action==='requestStaffing')return request(d,u,b);
 if(b.action==='staffingRates'){
  if(u.role!=='admin')error('Access denied',403);let rates={};for(let service of SERVICES)rates[service]=num(b.rates?.[service]??0,0,100000,'quote rate');d.config.staffingRates=rates;return 'rates';
 }
 let L=group(d,u,b.group);
 if(b.action==='staffingQuote'){
  if(u.role!=='admin')error('Access denied',403);if(L.some(j=>!['Requested','Quoted'].includes(j.status)))error('Accepted quotation is locked',409);
  let clientFee=num(b.clientFee,.01,1000000,'client fee per shift'),staffFee=num(b.staffFee,.01,1000000,'partner fee per shift');if(staffFee>clientFee)error('Partner fee exceeds client fee; review quote');
  let note=required(b.note,700,'Quotation terms'),staffTerms=required(b.staffTerms,700,'Partner scope / compensation terms');
  for(let j of L){j.fee=clientFee;j.staffFee=staffFee;j.quoteNote=note;j.staffTerms=staffTerms;j.status='Quoted';j.quoted=now()}return L[0].staffingGroup;
 }
 if(b.action==='staffingAccept'){
  if(u.role!=='owner')error('Only the client owner can accept a staffing quote',403);if(b.terms!==true)error('Accept quotation terms first');if(L.some(j=>j.status!=='Quoted'))error('Quote not available',409);for(let j of L){j.status='Accepted';j.accepted=now()}return L[0].staffingGroup;
 }
 if(b.action==='staffingCancel'){
  if(L.some(j=>!['Requested','Quoted','Accepted'].includes(j.status)))error('Cancel only requests without assigned shifts; contact manager for active assignments',409);
  let note=required(b.note,300,'Cancellation reason');for(let j of L){j.status='Cancelled';j.cancelled=now();j.cancelNote=note}return L[0].staffingGroup;
 }
 error('Unknown staffing action',404)
}
function interval(j){if(is(j)){let a=Date.parse(j.date+'T'+j.staffing.startTime+':00+05:30');return [a,a+j.staffing.hours*3600000]}let a=Date.parse(j.date+'T00:00:00+05:30');return [a,a+86400000]}
function overlaps(j,x){let [a,b]=interval(j),[c,e]=interval(x);return Number.isFinite(a)&&Number.isFinite(c)&&a<e&&c<b}
function conflict(d,j,staff){if(!Number.isFinite(interval(j)[0]))return true;return d.jobs.some(x=>x.id!==j.id&&x.staff===staff&&['Assigned','In progress'].includes(x.status)&&overlaps(j,x))}
module.exports={SERVICES,REASONS,is,groupActions,conflict,overlaps};
