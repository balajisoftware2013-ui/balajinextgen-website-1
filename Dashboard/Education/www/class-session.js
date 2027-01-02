// Balaji Education Hub – interactive class workspace.
(() => {
'use strict';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const TOPICS=['GST Electronic Ledger','GST Reconciliation / ITC','GSTR-1 / GSTR-3B','GSTR-9 / GSTR-9C','RCM / E-Invoice','TallyPrime','Excel / Advanced Excel','Accounting / Finalisation','TDS / TCS','Stock / Inventory','AI / Business Automation','Career / Interview','Other'];
const DEFAULT={id:'class-20270102',title:'Live Interactive Class – Introduction & Practical Problem-Solving',start:'2027-01-02T14:30:00.000Z',end:'2027-01-02T16:00:00.000Z',description:'Introduce yourself, discuss workplace challenges and solve practical GST, reconciliation, TallyPrime and Excel problems.',status:'Scheduled'};
const AGENDA=[['8:00–8:10','Welcome and introductions'],['8:10–8:30','Name, workplace, designation and experience'],['8:30–8:40','Learning interests & individual requirements'],['8:40–8:55','GST electronic cash, credit & liability ledger; reconciliation'],['8:55–9:05','TallyPrime accounting problems'],['9:05–9:15','Excel / Advanced Excel & MIS'],['9:15–9:25','Live screen sharing and practical solutions'],['9:25–9:30','Feedback and next class planning']];
const call=(action,data={})=>window.behCall(action,data);
const key=()=>{let k;try{k=localStorage.getItem('beh-desk-key');if(!k||k.length<16){k=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('beh-desk-key',k);}}catch(e){throw Error('Enable local storage to access your private submission.');}return k;};
const date=(d,opts)=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',...opts}).format(new Date(d));
const day=d=>date(d,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const time=d=>date(d,{hour:'numeric',minute:'2-digit',hour12:true});
const local=d=>new Date(Date.parse(d)+330*60000).toISOString().slice(0,16);
const iso=s=>new Date(s+':00+05:30').toISOString();
const safe=url=>{try{let u=new URL(url);return u.protocol==='https:'?u.href:'';}catch(e){return '';}};
const link=(url,label)=>safe(url)?`<a class="cs-button cs-secondary" href="${esc(safe(url))}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`:'';
const select=(label,name,items,value,required=true)=>`<label>${label}<select name="${name}" ${required?'required':''}><option value="">Select</option>${items.map(t=>`<option ${t===value?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const input=(label,name,value,max=160,required=false)=>`<label>${label}<input name="${name}" value="${esc(value)}" maxlength="${max}" ${required?'required':''}></label>`;
const active=()=>location.hash==='#classroom';
let classes=[DEFAULT], selection=DEFAULT.id, pin='', roster=[], req=0, connected=false;
let chosen=DEFAULT, mine=null;
const status=(id,t)=>{const e=$(id);if(e)e.textContent=t;};
const find=id=>classes.find(c=>c.id===id)||DEFAULT;
const closed=c=>c.status!=='Scheduled'||Date.now()>Date.parse(c.end);
const sessionLabel=c=>`${day(c.start)} · ${time(c.start)} · ${c.title}`;
function hero(c) {
 const ended=closed(c), open=!ended&&Date.now()>=Date.parse(c.start)-600000;
 return `<section class="cs-hero"><div class="cs-kicker">BALAJI EDUCATION HUB · LIVE CLASS</div><span class="cs-pill">${c.status==='Completed'?'Completed':c.status==='Cancelled'?'Cancelled':ended?'Ended':open?'Join window open':'Scheduled'}</span><h1>${esc(c.title)}</h1><div class="cs-date">${day(c.start)} <span>•</span> ${time(c.start)} – ${time(c.end)} IST</div><p>${esc(c.description||'')}</p><div class="cs-actions">${!ended&&open?link(c.meet,'Join live class'):''}${link(c.classroom,'Google Classroom')}<a class="cs-button cs-secondary" href="#live">Live chat & existing lessons</a><button class="cs-button cs-secondary cs-invite" type="button">Copy class invitation</button></div><p class="cs-small">${!c.meet?'Meeting link has not been published by the teacher.':ended?'This class has ended.':open?'Join the meeting during the scheduled session.':'Join opens 10 minutes before class.'}</p></section>`;
}
function schedule(){return `<section class="cs-card"><h2>Class schedule</h2><label>Choose a session<select id="csSession">${classes.map(c=>`<option value="${esc(c.id)}" ${c.id===selection?'selected':''}>${esc(sessionLabel(c))}</option>`).join('')}</select></label><p class="cs-small">Upcoming classes are published by the teacher according to participant interests.</p></section>`;}
function agenda(c){return c.id===DEFAULT.id&&Date.parse(c.start)===Date.parse(DEFAULT.start)&&Date.parse(c.end)===Date.parse(DEFAULT.end)?`<section class="cs-card"><h2>Session plan</h2><p class="cs-small">2 January · All times IST (PM)</p><div class="cs-agenda">${AGENDA.map(([t,a])=>`<div><strong>${t}</strong><span>${esc(a)}</span></div>`).join('')}</div></section>`:'';}
function resource(c){return `<section class="cs-card"><h2>Learning resources</h2><div class="cs-actions">${link(c.recording,'Class recording')}${link(c.notes,'Notes / practice files')}${link(c.assignment,'Assignment')}<a class="cs-button cs-secondary" href="#videos">Video Academy</a><a class="cs-button cs-secondary" href="#files">Resource library</a></div>${!c.recording&&!c.notes&&!c.assignment?'<p class="cs-small">Session-specific resources will appear when the teacher publishes them.</p>':''}</section>`;}
function form(c,p={}){
 const ended=closed(c);
 const file=p.files?.[0];
 return `<section class="cs-card" id="cs-registration"><h2>Participant registration & interest survey</h2>${ended?'<p class="cs-note">Registration is closed. Your submitted details and teacher response remain available below.</p>':''}${p.id?'<p class="cs-ok">Registration received by server.</p>':''}
 <form id="csForm"><fieldset ${ended?'disabled':''}><div class="cs-grid">
 ${input('Full name *','name',p.name,100,true)}
 ${select('Current profession *','profession',['Student','Accountant','GST / Tax Professional','CA / CMA / Article Assistant','Business Owner','Job Seeker','Other Professional'],p.profession)}
 ${input('Company / workplace / institution','workplace',p.workplace)}
 ${input('Designation / role','designation',p.designation,100)}
 ${select('Experience *','experience',['Fresher','Below 1 year','1–3 years','3–5 years','Above 5 years'],p.experience)}
 ${select('Preferred future class timing','timing',['7:00 PM','8:00 PM','9:00 PM','Weekend','Flexible'],p.timing,false)}
 </div><h3>Learning interests *</h3><p class="cs-small">Select all subjects you want to learn.</p><div class="cs-topics">${TOPICS.map(t=>`<label class="cs-check"><input type="checkbox" name="interests" value="${esc(t)}" ${(p.interests||[]).includes(t)?'checked':''}><span>${esc(t)}</span></label>`).join('')}</div>
 <h3>Submit your practical problem</h3><label>What issue are you facing?<textarea name="problem" maxlength="2000" rows="4" placeholder="GST ledger mismatch, 2B reconciliation, Tally entries, Excel reports, etc.">${esc(p.problem)}</textarea></label>
 <label>What should we cover in the next class?<textarea name="preferred" maxlength="500" rows="2">${esc(p.preferred)}</textarea></label>
 <label>Optional screenshot (JPEG, PNG, WebP; max 4 MB)<input type="file" name="screenshot" accept="image/jpeg,image/png,image/webp"></label>
 ${file?`<div class="cs-actions"><button type="button" class="cs-button cs-secondary cs-attachment" data-person="${esc(p.id)}" data-file="${esc(file.id)}">View uploaded screenshot</button><label class="cs-check"><input type="checkbox" name="removeFile">Remove screenshot</label></div>`:''}
 <p class="cs-small">Please hide GSTINs, client names, balances, passwords and other confidential data before uploading or screen sharing.</p>
 <label class="cs-check"><input type="checkbox" name="consent" required ${p.consent?'checked':''}><span>I agree to share these details with the Balaji Education Hub teacher for class planning and problem-solving. If under 18, I have parent/guardian permission.</span></label>
 <button class="cs-button" type="submit" ${!connected?'disabled':''}>${p.id?'Update registration':'Register & submit interests'}</button>
 </fieldset></form><p id="csFormMsg" role="status" class="cs-small">${!connected?'Server not confirmed. Reconnect before submitting.':''}</p>
 ${p.id?`<div class="cs-note"><strong>Attendance:</strong> ${esc(p.attendance)}<br><strong>Teacher response:</strong> ${p.answer?esc(p.answer):p.problem?'Awaiting review':'No problem submitted'}</div>`:''}</section>`;
}
function admin(){return `<section class="cs-card"><details id="csTeacher"><summary>Teacher / Admin dashboard</summary><p class="cs-small">Use the existing Apps Script teacher or admin PIN. Participant data is private and only available after server verification.</p><form id="csLogin"><label>Teacher / admin PIN<input type="password" name="pin" required autocomplete="off"></label><button class="cs-button" type="submit">Open dashboard</button></form><div id="csAdmin"></div><p id="csAdminMsg" role="status" class="cs-small"></p></details></section>`;}
function paint(){
 if(!active()||!$('csRoot'))return;
 $('csRoot').innerHTML=hero(chosen)+`<p id="csConn" role="status" class="cs-connection">${connected?'Connected to class server':'Schedule preview only · server connection required'} <button class="cs-button cs-secondary" id="csRefresh" type="button">Refresh</button></p>`+schedule()+`<div class="cs-columns">${form(chosen,mine||{})}<div>${agenda(chosen)}${resource(chosen)}</div></div>`+admin();
 bind();
}
async function load(id, list=true){
 const n=++req;connected=false;mine=null;chosen=find(id);paint();
 status('csConn','Connecting to class server…');
 try{
   if(list){let r=await call('classGet');if(n!==req||!active())return;classes=r.classes;if(!classes.some(c=>c.id===id))id=classes.find(c=>!closed(c))?.id||classes[0]?.id||DEFAULT.id;}
   const r=await call('classGet',{id,key:key()});if(n!==req||!active())return;
   selection=id;chosen=r.session;mine=r.registration;connected=true;paint();
 }catch(e){if(n!==req||!active())return;selection=id;chosen=find(id);paint();status('csFormMsg','Unable to connect: '+e.message+'. Ask the teacher to deploy the updated class server.');}
}
const readFile=f=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f);});
async function pack(f){if(!f||!f.size)return [];if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>4*1024*1024)throw Error('Choose a JPEG, PNG or WebP screenshot under 4 MB');return [{name:f.name,type:f.type,data:await readFile(f)}];}
function bind(){
 $('csRefresh').onclick=()=>{pin='';roster=[];load(selection);};
 $('csSession').onchange=e=>{pin='';roster=[];selection=e.target.value;load(selection,false);};
 $('csForm').onsubmit=async e=>{
  e.preventDefault();if(!connected)return;
  const f=e.currentTarget,fd=new FormData(f),b=f.querySelector('[type=submit]'),sid=selection;
  const profile=Object.fromEntries(fd.entries());delete profile.screenshot;delete profile.removeFile;profile.interests=fd.getAll('interests');profile.consent=fd.get('consent')==='on';
  if(!profile.interests.length){status('csFormMsg','Select at least one learning interest.');return;}
  if(!profile.name.trim()){status('csFormMsg','Enter your full name.');return;}
  b.disabled=true;status('csFormMsg','Submitting to the server…');
  try{const r=await call('classRegister',{id:sid,key:key(),profile,files:await pack(fd.get('screenshot')),removeFile:fd.get('removeFile')==='on'});if(!active()||sid!==selection)return;mine=r;paint();status('csFormMsg','Saved successfully. Your registration and interests are now available to the teacher.');$('cs-registration').scrollIntoView({block:'start'});}
  catch(err){if(active()&&sid===selection){b.disabled=false;status('csFormMsg','Not saved: '+err.message);}}
 };
 $('csLogin').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,p=new FormData(f).get('pin'),sid=selection;f.reset();status('csAdminMsg','Verifying…');try{const r=await call('classAdmin',{pin:p,id:sid});if(!active()||selection!==sid)return;pin=p;roster=r.participants;classes=r.classes;drawAdmin(r.role);}catch(err){pin='';status('csAdminMsg',err.message);}};
}
function adminEditor(c){
 return `<form id="csEditor"><h3>${c.id?'Edit selected class':'Schedule a new class'}</h3><input type="hidden" name="id" value="${esc(c.id)}">${input('Class title','title',c.title,160,true)}<div class="cs-grid"><label>Start date & time (IST)<input name="start" type="datetime-local" required value="${c.start?local(c.start):''}"></label><label>End date & time (IST)<input name="end" type="datetime-local" required value="${c.end?local(c.end):''}"></label></div>${select('Status','status',['Scheduled','Completed','Cancelled'],c.status||'Scheduled')}<label>Session plan / description<textarea name="description" rows="3" maxlength="2000">${esc(c.description)}</textarea></label>${['meet','classroom','recording','notes','assignment'].map((n,i)=>`<label>${['Google Meet / live meeting link','Google Classroom link','Recording link','Notes / practice file link','Assignment link'][i]}<input type="url" name="${n}" placeholder="https://…" maxlength="500" value="${esc(c[n])}"></label>`).join('')}<button class="cs-button" type="submit">Publish class</button><p id="csEditorMsg" role="status"></p></form>`;
}
function drawAdmin(role){
 const pending=roster.filter(p=>p.problem&&!p.answer).length;
 const interest=TOPICS.map(t=>[t,roster.filter(p=>p.interests.includes(t)).length]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
 $('csLogin').hidden=true;$('csTeacher').open=true;
 $('csAdmin').innerHTML=`<p class="cs-ok">${esc(role)} verified</p><div class="cs-actions"><button class="cs-button cs-secondary" id="csLogout">Sign out</button><button class="cs-button cs-secondary" id="csNew">New class</button><button class="cs-button cs-secondary" id="csEdit">Edit class</button><button class="cs-button cs-secondary" id="csCSV">Export class CSV</button></div><div id="csEditorBox"></div><h3>Participant overview</h3><div class="cs-stats">${[['Registered',roster.length],['Present',roster.filter(p=>p.attendance==='Present').length],['Pending problems',pending],['Answered',roster.filter(p=>p.problem&&p.answer).length]].map(([l,n])=>`<div><b>${n}</b><span>${l}</span></div>`).join('')}</div><h3>Top learning interests</h3>${interest.length?'<ul>'+interest.map(([t,n])=>`<li>${esc(t)} — ${n}</li>`).join('')+'</ul>':'<p>No interests submitted yet.</p>'}<label>Search participants<input id="csSearch" placeholder="Name, workplace or interest"></label><label>Problem filter<select id="csFilter"><option value="">All</option><option value="pending">Pending</option><option value="answered">Answered</option><option value="no">No problem</option></select></label><div id="csPeople"></div>`;
 $('csLogout').onclick=()=>{pin='';roster=[];paint();};
 $('csNew').onclick=()=>editor({status:'Scheduled'});
 $('csEdit').onclick=()=>editor(chosen);
 $('csCSV').onclick=csv;
 $('csSearch').oninput=drawPeople;$('csFilter').onchange=drawPeople;drawPeople();
 status('csAdminMsg','');
}
function editor(c){
 $('csEditorBox').innerHTML=adminEditor(c);
 $('csEditor').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f).entries()),b=f.querySelector('button');b.disabled=true;status('csEditorMsg','Publishing…');
  try{d.start=iso(d.start);d.end=iso(d.end);const c=await call('classSave',{pin,session:d});pin='';roster=[];selection=c.id;await load(selection);status('csFormMsg','Class published.');}
  catch(err){b.disabled=false;status('csEditorMsg',err.message);}
 };
}
function drawPeople(){
 const q=$('csSearch').value.toLowerCase(),filter=$('csFilter').value;
 $('csPeople').innerHTML=roster.filter(p=>[p.name,p.workplace,p.designation,p.profession,...p.interests].join(' ').toLowerCase().includes(q)&&(!filter||(filter==='pending'&&p.problem&&!p.answer)||(filter==='answered'&&p.problem&&p.answer)||(filter==='no'&&!p.problem))).map(p=>`<article class="cs-person"><h3>${esc(p.name)}</h3><p>${esc([p.profession,p.workplace,p.designation,p.experience].filter(Boolean).join(' · '))}</p><p><strong>Interests:</strong> ${esc(p.interests.join(', '))}</p><p><strong>Preferred class:</strong> ${esc(p.timing||'Not specified')} · ${esc(p.preferred||'No suggestion')}</p><p class="cs-problem"><strong>Problem:</strong> ${esc(p.problem||'Not submitted')}</p>${(p.files||[]).map(f=>`<button type="button" class="cs-button cs-secondary cs-attachment" data-person="${esc(p.id)}" data-file="${esc(f.id)}">View screenshot</button>`).join('')}<form class="cs-review" data-person="${esc(p.id)}">${select('Attendance','attendance',['Not marked','Present','Absent'],p.attendance)}<label>Teacher solution / response<textarea name="answer" maxlength="3000" rows="3">${esc(p.answer)}</textarea></label><button class="cs-button" type="submit">Save review</button><p role="status" class="cs-small"></p></form></article>`).join('')||'<p>No matching participants.</p>';
}
function csv(){
 const columns=['Name','Profession','Workplace','Designation','Experience','Interests','Preferred timing','Next class preference','Problem','Attendance','Teacher response','Registered at'];
 const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@]/,m=>"'"+m).replace(/"/g,'""')+'"';
 const rows=[columns,...roster.map(p=>[p.name,p.profession,p.workplace,p.designation,p.experience,p.interests.join('; '),p.timing,p.preferred,p.problem,p.attendance,p.answer,p.registeredAt])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
 const a=document.createElement('a');a.href=url;a.download='Balaji_Class_'+selection+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.matches('.cs-review'))return;e.preventDefault();const b=f.querySelector('button'),s=f.querySelector('[role=status]'),fd=new FormData(f),sid=selection;b.disabled=true;s.textContent='Saving…';
 try{const data=await call('classReview',{pin,id:sid,participant:f.dataset.person,attendance:fd.get('attendance'),answer:fd.get('answer')});if(!active()||sid!==selection)return;roster=roster.map(p=>p.id===data.id?data:p);s.textContent='Saved.';drawAdmin('Teacher / admin');}
 catch(err){b.disabled=false;s.textContent=err.message;}
});
document.addEventListener('click',async e=>{
 const invite=e.target.closest('.cs-invite');if(invite){const message='BALAJI EDUCATION HUB\n'+chosen.title+'\n'+day(chosen.start)+' · '+time(chosen.start)+' – '+time(chosen.end)+' IST\nJoin our interactive session: introduce yourself, share workplace challenges and learning interests, and discuss practical GST, TallyPrime, Excel and reconciliation problems.\nRegister: https://www.balajinextgen.in/Dashboard/Education/Index.html#classroom'+(safe(chosen.meet)?'\nMeet: '+safe(chosen.meet):'\nMeeting link will be published by the teacher.')+'\nPlease join on time. – Suman Debnath, Balaji Education Hub';try{await navigator.clipboard.writeText(message);invite.textContent='Invitation copied';}catch(err){window.prompt('Copy this class invitation:',message);}return;}const b=e.target.closest('.cs-attachment');if(!b)return;b.disabled=true;const old=b.textContent;b.textContent='Loading screenshot…';
 try{const f=await call('classFile',{id:selection,key:key(),pin,participant:b.dataset.person,fileId:b.dataset.file});if(!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('Unsupported image');const img=document.createElement('img');img.src='data:'+f.type+';base64,'+f.data;img.alt='Uploaded screenshot';img.className='cs-screenshot';b.replaceWith(img);}
 catch(err){b.disabled=false;b.textContent=old;alert(err.message);}
});
views.classroom=()=>{setTimeout(()=>{if(active())load(selection);});return '<div id="csRoot"><p>Loading class workspace…</p></div>';};
const oldLive=views.live;
views.live=(...a)=>`<section class="cs-hero cs-compact"><h2>Interactive class workspace</h2><p>Register, choose learning interests and submit workplace problems before class.</p><a class="cs-button cs-secondary" href="#classroom">Open class workspace</a></section>`+oldLive(...a);
const home=views.home;
views.home=(...a)=>`<section class="cs-hero cs-compact"><div class="cs-kicker">INTERACTIVE PROFESSIONAL CLASSES</div><h2>Live class & practical problem-solving</h2><p>GST electronic ledger, reconciliation, TallyPrime, Excel and workplace problems.</p>${Date.now()<=Date.parse(DEFAULT.end)?'<p><strong>2 January 2027 · 8:00–9:30 PM IST</strong></p>':''}<a class="cs-button cs-secondary" href="#classroom">View class schedule & register →</a></section>`+home(...a);
const quick=document.querySelector('.beh-hub a[href="#live"]');if(quick)quick.href='#classroom';
const previousRender=render;
render=()=>{previousRender();const group=document.querySelector('#nav .groups');if(group&&!group.querySelector('a[href="#classroom"]')){const a=document.createElement('a');a.href='#classroom';a.textContent='Live class & survey';if(active())a.className='on';group.prepend(a);}};
setInterval(()=>{if(!active()||!$('csRoot'))return;const h=$('csRoot').querySelector('.cs-hero');if(h)h.outerHTML=hero(chosen);},30000);
addEventListener('hashchange',()=>{if(!active()){++req;pin='';roster=[];mine=null;connected=false;}});
render();
})();
