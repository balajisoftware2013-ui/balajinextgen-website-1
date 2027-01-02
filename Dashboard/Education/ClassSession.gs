// Interactive classes: public schedule; participant-specific private registration;
// teacher-controlled attendance, replies and class resources. Uses existing Desk helpers.
const CLASS_TOPICS_ = ['GST Electronic Ledger','GST Reconciliation / ITC','GSTR-1 / GSTR-3B','GSTR-9 / GSTR-9C','RCM / E-Invoice','TallyPrime','Excel / Advanced Excel','Accounting / Finalisation','TDS / TCS','Stock / Inventory','AI / Business Automation','Career / Interview','Other'];
const CLASS_DEFAULT_ = {id:'class-20270102',title:'Live Interactive Class – Introduction & Practical Problem-Solving',start:'2027-01-02T14:30:00.000Z',end:'2027-01-02T16:00:00.000Z',meet:'',classroom:'',recording:'',notes:'',assignment:'',description:'Meet each other, discuss workplace challenges and learning interests, and solve practical GST, reconciliation, TallyPrime and Excel problems together.',status:'Scheduled'};
function classRows_(tab) { return liveRows_(tab); }
function classSchedule_() {
  const saved = classRows_('Class_Schedule').map(r=>r.d);
  if (!saved.some(c=>c.id===CLASS_DEFAULT_.id)) saved.push(Object.assign({},CLASS_DEFAULT_));
  return saved.sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
}
function classGet_(q) {
  const classes = classSchedule_();
  if (!q.id) return {classes:classes};
  const session=classes.find(c=>c.id===q.id);
  if (!session) throw Error('Class not found');
  const key=classKey_(q.key);
  const mine=classRows_('Class_Participants').find(r=>r.d.session===session.id && r.d.key===key);
  return {session:session,registration:mine?classPublic_(mine.d):null};
}
function classKey_(key) { if (!/^[\w-]{16,60}$/.test(key||'')) throw Error('Invalid device key'); return key; }
function classPublic_(d) { const out=Object.assign({},d); delete out.key; return out; }
function classLink_(v) {
  const s=deskText_(v,500);
  if (s && !/^https:\/\/[^\s<>"']+$/i.test(s)) throw Error('Links must be valid HTTPS URLs');
  return s;
}
function classSave_(q) {
  deskRole_(q.pin);
  return locked_(function(){
    const c=q.session||{}, id=c.id||Utilities.getUuid();
    if (!/^[\w-]{1,60}$/.test(id)) throw Error('Invalid class ID');
    const title=deskText_(c.title,160), start=Date.parse(c.start), end=Date.parse(c.end);
    if (!title || !Number.isFinite(start)||!Number.isFinite(end)||end<=start) throw Error('Enter a title and valid start/end times');
    const status=['Scheduled','Completed','Cancelled'].includes(c.status)?c.status:'Scheduled';
    const d={id:id,title:title,start:new Date(start).toISOString(),end:new Date(end).toISOString(),status:status,description:deskText_(c.description,2000),meet:classLink_(c.meet),classroom:classLink_(c.classroom),recording:classLink_(c.recording),notes:classLink_(c.notes),assignment:classLink_(c.assignment)};
    const old=classRows_('Class_Schedule').find(r=>r.id===id), sh=liveTab_('Class_Schedule'), row=["'"+id,'session',JSON.stringify(d)];
    if(old) sh.getRange(old.row,1,1,3).setValues([row]); else sh.appendRow(row);
    return d;
  });
}
function classRegister_(q) {
  const key=classKey_(q.key), session=deskText_(q.id,60), p=q.profile||{};
  const name=deskText_(p.name,100), profession=deskText_(p.profession,80), workplace=deskText_(p.workplace,160), designation=deskText_(p.designation,100), experience=deskText_(p.experience,50);
  const interests=Array.isArray(p.interests)?CLASS_TOPICS_.filter(t=>p.interests.includes(t)):[];
  if(!name||!profession||!experience||!interests.length||p.consent!==true) throw Error('Name, profession, experience, learning interests and consent are required');
  const problem=deskText_(p.problem,2000), preferred=deskText_(p.preferred,500), timing=deskText_(p.timing,50);
  const files=q.files||[];
  if (!Array.isArray(files)||files.length>1||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type))) throw Error('Attach at most one JPEG, PNG or WebP screenshot');
  if(files.length&&!problem) throw Error('Describe the problem before attaching a screenshot');
  return locked_(function(){
    const c=classSchedule_().find(c=>c.id===session);
    if(!c||c.status!=='Scheduled'||Date.now()>Date.parse(c.end)) throw Error('Registration has closed for this class');
    const rows=classRows_('Class_Participants'), old=rows.find(r=>r.d.session===session&&r.d.key===key);
    if(!old){
      const cache=CacheService.getScriptCache(), n=Number(cache.get('classRegistrationCount')||0);
      if(n>=200) throw Error('Registration is busy. Please try again later.');
      cache.put('classRegistrationCount',String(n+1),3600);
    }
    const d=old?old.d:{id:Utilities.getUuid(),session:session,key:key,registeredAt:new Date().toISOString(),attendance:'Not marked',answer:'',files:[]};
    if(files.length){
      const uploaded=deskSave_(files,'class_'+d.id,'Class Screenshots');
      try{deskTrash_(d.files);}catch(e){}
      d.files=uploaded;
    }
    if(q.removeFile===true&&!files.length){try{deskTrash_(d.files);}catch(e){} d.files=[];}
    if(d.problem!==problem || files.length || q.removeFile===true) d.answer='';
    Object.assign(d,{name:name,profession:profession,workplace:workplace,designation:designation,experience:experience,interests:interests,problem:problem,preferred:preferred,timing:timing,consent:true,updatedAt:new Date().toISOString()});
    const sh=liveTab_('Class_Participants'), v=["'"+d.id,'participant',JSON.stringify(d)];
    if(old)sh.getRange(old.row,1,1,3).setValues([v]);else sh.appendRow(v);
    return classPublic_(d);
  });
}
function classAdmin_(q) {
  const role=deskRole_(q.pin);
  const classes=classSchedule_();
  if(!classes.some(c=>c.id===q.id))throw Error('Class not found');
  return {role:role,classes:classes,participants:classRows_('Class_Participants').filter(r=>r.d.session===q.id).map(r=>classPublic_(r.d))};
}
function classReview_(q) {
  deskRole_(q.pin);
  return locked_(function(){
    const old=classRows_('Class_Participants').find(r=>r.d.id===q.participant&&r.d.session===q.id);
    if(!old)throw Error('Participant not found');
    const d=old.d;
    if(!['Not marked','Present','Absent'].includes(q.attendance))throw Error('Invalid attendance');
    d.attendance=q.attendance;d.answer=deskText_(q.answer,3000);d.reviewedAt=new Date().toISOString();
    liveTab_('Class_Participants').getRange(old.row,1,1,3).setValues([["'"+d.id,'participant',JSON.stringify(d)]]);
    return classPublic_(d);
  });
}
function classFile_(q) {
  const old=classRows_('Class_Participants').find(r=>r.d.id===q.participant&&r.d.session===q.id);
  if(!old)throw Error('Participant not found');
  if(!q.key||q.key!==old.d.key)deskRole_(q.pin);
  if(!(old.d.files||[]).some(f=>f.id===q.fileId))throw Error('File not found');
  const b=DriveApp.getFileById(q.fileId).getBlob();
  return {name:b.getName(),type:b.getContentType(),data:Utilities.base64Encode(b.getBytes())};
}

// Run once from the Apps Script editor before the live deployment.
// Idempotent: creates private storage only when it is absent.
function setupClassSession() {
  locked_(function(){
    liveTab_('Class_Schedule');
    liveTab_('Class_Participants');
    deskFolder_('Class Screenshots');
  });
  Logger.log('Interactive class storage is ready.');
}
