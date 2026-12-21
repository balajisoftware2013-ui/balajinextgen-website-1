const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const s=fs.readFileSync(require('path').join(__dirname,'../gst.html'),'utf8');
function segment(a,b){return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))}
function cl(){const x=new Set();return {toggle(k,on){if(on===undefined)on=!x.has(k);on?x.add(k):x.delete(k);return on},remove(...k){k.forEach(i=>x.delete(i))},contains(k){return x.has(k)}}}
function el(){const attrs={},events={},children={};return {classList:cl(),attrs,events,children,inert:false,hidden:false,contains(e){return e===this||Object.values(children).includes(e)},querySelector(k){return children[k]||(children[k]=el())},setAttribute(k,v){attrs[k]=v},addEventListener(k,c){events[k]=c},focus(){doc.activeElement=this}}}
const docEvents={};const ids={sidebar:el(),menuBtn:el(),sidebarOverlay:el()};
const main=el(),nav=ids.sidebar.querySelector('.sidebar-body');nav.scrollTop=0;
const doc={getElementById:k=>ids[k],querySelector:k=>k==='.main'?main:null,activeElement:null,addEventListener:(k,e)=>docEvents[k]=e};
const prefs={};const mq={matches:false,addEventListener(k,f){this.onChange=f}};const ctx={document:doc,matchMedia:()=>mq,localStorage:{getItem:k=>prefs[k],setItem:(k,v)=>prefs[k]=v}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(segment('function toggleSidebar(force)','function changeFY()'),ctx);
const label=ids.menuBtn.querySelector('.menu-text');
assert.equal(ids.sidebar.inert,false);assert.equal(ids.menuBtn.attrs['aria-expanded'],'true');assert.equal(label.textContent,'Hide sidebar');
nav.scrollTop=189;ctx.toggleSidebar();assert(ids.sidebar.classList.contains('hidden'));assert(ids.sidebar.inert);assert.equal(prefs.bnx_gst_side,'hidden');assert.equal(ids.menuBtn.attrs['aria-expanded'],'false');assert.equal(label.textContent,'Show sidebar');assert(!main.inert);
nav.scrollTop=0;ctx.toggleSidebar(false);assert(!ids.sidebar.classList.contains('hidden'));assert.equal(prefs.bnx_gst_side,'shown');assert.equal(nav.scrollTop,189);
ctx.toggleSidebar(true);mq.matches=true;mq.onChange();assert(!ids.sidebar.classList.contains('hidden'));assert(!ids.sidebar.classList.contains('mob-open'));assert(ids.sidebar.inert);
ctx.toggleSidebar();assert(ids.sidebar.classList.contains('mob-open'));assert(ids.sidebarOverlay.classList.contains('show'));assert.equal(ids.menuBtn.attrs['aria-expanded'],'true');assert(!ids.sidebar.inert);assert(main.inert);
ids.sidebarOverlay.events.click();assert(!ids.sidebar.classList.contains('mob-open'));assert(ids.sidebar.inert);assert(!main.inert);assert.equal(prefs.bnx_gst_side,'hidden');assert.equal(doc.activeElement,ids.menuBtn);
ctx.toggleSidebar(false);docEvents.keydown({key:'Escape'});assert(!ids.sidebar.classList.contains('mob-open'));assert(!main.inert);
mq.matches=false;mq.onChange();assert(ids.sidebar.classList.contains('hidden'));assert(!ids.sidebarOverlay.classList.contains('show'));ctx.toggleSidebar(false);
let prevented=false;docEvents.keydown({key:'m',altKey:true,target:{tagName:'BUTTON'},preventDefault(){prevented=true}});assert(prevented);assert(ids.sidebar.classList.contains('hidden'));assert.equal(doc.activeElement,ids.menuBtn);
assert.equal((s.match(/id="menuBtn"/g)||[]).length,1);assert(!s.includes('id="menuClose"'));assert(s.indexOf('class="workspace-header"')<s.indexOf('id="menuBtn"'));assert(s.indexOf('id="menuBtn"')<s.indexOf('class="db-bar"'));assert(s.includes('.shell-body>.sidebar.hidden{display:none!important'));
console.log('PASS: permanent left toggle, desktop full hide/show, persisted preference, scroll restore, mobile scrim/main inert, Escape, Alt+M, resize and single control');
const c=vm.createContext({});vm.runInContext(segment('function totals(list)','function validateDataset(d)')+'\n'+segment('function wfCompare(books,portal,tolerance=1)','function wfFiltered()'),c);
const r=(no,total=118,date='2026-12-01')=>({invoiceNo:no,date,gstin:'19ABCDE1234F1Z1',total,items:[{taxable:100,cgst:9,sgst:9,igst:0,cess:0}]});
assert.equal(c.reconcile([r('A')],[r('a')])[0].status,'Matched');
assert.equal(c.reconcile([r('A')],[r('A',125)])[0].status,'Amount mismatch');
assert.equal(c.reconcile([r('A')],[])[0].status,'Missing in 2B');
assert.equal(c.reconcile([],[r('A')])[0].status,'Missing in books');
const du=c.reconcile([r('A'),r('a')],[r('A'),r('a')]);assert.equal(du.length,1);assert.equal(du[0].status,'Ambiguous / duplicate');assert.equal(du[0].books,236);assert.equal(du[0].portal,236);
assert(c.wfCompare([r('A'),r('a')],[r('A')]).every(x=>x.status==='Ambiguous / duplicate'));
assert(c.wfCompare([r('A')],[r('A'),r('a')]).every(x=>x.status==='Ambiguous / duplicate'));
assert.equal(c.wfCompare([r('A')],[r('A',118,'2026-12-02')])[0].status,'Date mismatch — review');
assert(!s.includes('setInterval(function(){ hook();'));assert(!s.includes('id="sidebarToggle"'));assert(s.includes('const GST=window.GST='));
console.log('PASS: match, difference, both missing cases, exact-key duplicates preserved/no overwrite, date suggestion; single state and no polling rewrap');
