'use strict';
const crypto=require('node:crypto');
const QR=require('./QRCode');
const {M}=require('./QRCode/QRErrorCorrectLevel');
const token=()=>crypto.randomBytes(24).toString('hex');
const valid=t=>typeof t==='string'&&/^[a-f0-9]{48}$/.test(t);
const blank=()=>({enabled:false,ordersEnabled:false,images:true,prices:false,quantities:false,products:[],orders:[],token:''});
const error=(s,code=400)=>{throw Object.assign(Error(s),{code})};
const safe=(v,n)=>String(v??'').trim().slice(0,n);
const money=v=>Math.round(v*100)/100;
function settings(c){return c.customerShop||blank()}
function qr(url){let q=new QR(-1,M);q.addData(url);q.make();let n=q.getModuleCount(),p=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z');return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#000" d="'+p.join('')+'"/></svg>'}
function allowed(d,u,id){if(!['owner','admin'].includes(u.role))error('Access denied',403);let c=d.clients.find(x=>x.id===(u.role==='owner'?u.client:id));if(!c||u.role==='owner'&&id&&id!==u.client)error('Store not found',404);return c}
function shopByToken(d,t){if(!valid(t))error('Catalogue unavailable',404);let c=d.clients.find(c=>settings(c).enabled&&settings(c).token===t);if(!c)error('Catalogue unavailable',404);return c}
const stock=(d,c)=>d.stocks.filter(x=>x.client===c.id&&!x.sourceMissing);
function available(d,c,x){return stock(d,c).some(i=>i.id===x)&&settings(c).products.includes(x)}
function view(d,c,t){let s=settings(c);return {store:c.name,ordersEnabled:s.ordersEnabled,items:stock(d,c).filter(x=>s.products.includes(x.id)).map(x=>({id:x.id,name:x.name,unit:x.unit||'Nos',available:x.qty>0,qty:s.quantities?Math.max(0,x.qty):null,price:s.prices?x.price:null,image:s.images&&x.img?'/api/customer-shop/'+t+'/image/'+encodeURIComponent(x.id):''}))}}
function manage(d,u,c,origin){let s=settings(c),url=s.token?origin+'/shop.html#'+s.token:'';return{client:c.id,store:c.name,clients:u.role==='admin'?d.clients.map(x=>({id:x.id,name:x.name})):[],settings:{enabled:s.enabled,ordersEnabled:s.ordersEnabled,images:s.images,prices:s.prices,quantities:s.quantities},url,qr:url?qr(url):'',products:stock(d,c).map(x=>({id:x.id,name:x.name,sku:x.sku,qty:x.qty,unit:x.unit,price:x.price,hasImage:!!x.img,published:s.products.includes(x.id)})),orders:[...s.orders].reverse().map(({receipt,...o})=>o)}}
function config(d,u,c,b){let s=c.customerShop||=blank();switch(b.action){
case 'settings': for(let k of ['enabled','ordersEnabled','images','prices','quantities']){if(typeof b[k]!=='boolean')error('Invalid setting');s[k]=b[k]}if(s.enabled&&!s.token)s.token=token();break;
case 'rotate':s.token=token();break;
case 'publish':if(!Array.isArray(b.products)||b.products.length>5000||b.products.some(x=>typeof x!=='string'||!stock(d,c).some(i=>i.id===x)))error('Invalid product selection');s.products=[...new Set(b.products)];break;
case 'status':{let o=s.orders.find(x=>x.id===b.id);if(!o)error('Order not found',404);let next={New:['Accepted','Rejected'],Accepted:['Ready','Rejected'],Ready:['Completed','Rejected'],Completed:[],Rejected:[]};if(!next[o.status]?.includes(b.status))error('Invalid order status change');o.status=b.status;o.updated=new Date().toISOString();break}
default:error('Unknown action')}
}
function order(d,c,b){let s=settings(c);if(!s.ordersEnabled)error('Ordering is turned off',403);if(s.orders.length>=1000)error('Order register full. Contact store.',409);if(!Array.isArray(b.lines)||!b.lines.length||b.lines.length>40)error('Choose 1–40 products');let seen=new Set(),lines=b.lines.map(l=>{if(!l||!available(d,c,l.id)||seen.has(l.id))error('Product unavailable');seen.add(l.id);let x=stock(d,c).find(i=>i.id===l.id),qty=l.qty;if(typeof qty!=='number'||!Number.isFinite(qty)||qty<=0||qty>Math.min(9999,x.qty)||Math.abs(qty*1000-Math.round(qty*1000))>1e-6)error('Invalid quantity for '+x.name);return{id:x.id,name:x.name,unit:x.unit||'Nos',qty,price:s.prices?x.price:null,total:s.prices?money(x.price*qty):null}});
let o={id:crypto.randomUUID(),number:'QR-'+crypto.randomBytes(5).toString('hex').toUpperCase(),receipt:token(),name:safe(b.name,80),lines,total:s.prices?money(lines.reduce((a,l)=>a+l.total,0)):null,status:'New',created:new Date().toISOString()};s.orders.push(o);for(let u of d.users.filter(u=>u.role==='owner'&&u.client===c.id)){d.notices.push({id:crypto.randomUUID(),audience:u.id,title:'New customer QR order',body:o.number+' • '+lines.length+' item(s). Open Customer QR to review.',time:o.created})}return {receipt:o.receipt,number:o.number,status:o.status}}
function receipt(d,t){if(!valid(t))error('Order not found',404);for(let c of d.clients){const o=settings(c).orders.find(x=>x.receipt===t);if(o){let {name,receipt,...v}=o;return {...v,store:c.name}}}error('Order not found',404)}
function pending(d,u){if(!['owner','admin'].includes(u.role))error('Access denied',403);return {count:d.clients.filter(c=>u.role==='admin'||u.client===c.id).reduce((n,c)=>n+settings(c).orders.filter(o=>o.status==='New').length,0)}}
module.exports={settings,allowed,shopByToken,available,view,manage,config,order,receipt,pending};
