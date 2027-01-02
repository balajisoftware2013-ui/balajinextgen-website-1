'use strict';
// One reward per referred account. This rule uses completed, owner-approved,
// fully paid visits, with actual checkout timestamps (not registration dates).
const REWARD=300,DAYS=30,DAY_MS=86400000;
const eligibleStaff=u=>!!(u&&u.role==='staff'&&u.status==='Active'&&u.profile?.verified&&u.profile?.coachVerified);
const inviteCode=u=>'SMR-'+String(u.id).replace(/-/g,'').slice(0,12).toUpperCase();
const cents=x=>Math.round((Number(x)||0)*100);
function qualifyingJobs(state,worker){
 const joined=Date.parse(worker?.created||'');
 if(!Number.isFinite(joined))return [];
 return (state.jobs||[]).filter(j=>j.kind!=='staffing'&&j.staff===worker.id&&j.status==='Approved'&&Number(j.fee)>0&&cents(j.paid)>=cents(Number(j.fee)+Number(j.tip||0))&&j.checkout?.time&&Number.isFinite(Date.parse(j.checkout.time))&&Date.parse(j.checkout.time)>=joined&&j.ownerReview?.time)
 .map(j=>({id:j.id,time:Date.parse(j.checkout.time)})).sort((a,b)=>a.time-b.time);
}
function referralProgress(state,r,at=Date.now()){
 const referrer=state.users.find(u=>u.id===r.referrer),worker=state.users.find(u=>u.id===r.referred);
 const jobs=worker?qualifyingJobs(state,worker).filter(j=>j.time<=at):[];
 const first=jobs[0],last=jobs.at(-1),due=first?first.time+DAYS*DAY_MS:null;
 const days=first?Math.max(0,Math.floor((at-first.time)/DAY_MS)):0;
 const workDays=first&&last?Math.max(0,Math.floor((last.time-first.time)/DAY_MS)):0;
 const fullyVerified=eligibleStaff(worker)&&eligibleStaff(referrer);
 const self=r.referrer===r.referred;
 const eligible=!!(!self&&fullyVerified&&first&&last&&first.id!==last.id&&last.time>=due&&r.status==='Pending');
 let reason='Awaiting first paid visit';
 if(r.status==='Approved')reason='Reward credited';
 else if(r.status==='Rejected')reason='Referral rejected';
 else if(self)reason='Invalid self referral';
 else if(!fullyVerified)reason='Awaiting active verified accounts';
 else if(first&&at<due)reason='30-day work period in progress';
 else if(first&&(!last||last.time<due))reason='Awaiting later paid visit';
 else if(eligible)reason='Ready for admin review';
 return {eligible,reason,visits:jobs.length,first:first?new Date(first.time).toISOString():null,last:last?new Date(last.time).toISOString():null,due:due?new Date(due).toISOString():null,elapsedDays:Math.min(DAYS,days),workSpanDays:workDays};
}
function referralWallet(state,uid){
 return (state.referrals||[]).filter(r=>r.referrer===uid&&r.status==='Approved').reduce((s,r)=>s+Number(r.amount||0),0);
}
function referralView(state,u,at=Date.now()){
 const records=state.referrals||[];
 const present=r=>({id:r.id,amount:r.amount,status:r.status,created:r.created,reviewedAt:r.reviewedAt||null,progress:r.status==='Approved'&&r.evidence?{...r.evidence,eligible:false,reason:'Reward credited'}:referralProgress(state,r,at)});
 if(u.role==='admin')return {amount:REWARD,days:DAYS,records:records.map(r=>({...present(r),referrer:r.referrer,referred:r.referred,remark:r.remark||''}))};
 if(u.role!=='staff')return null;
 return {amount:REWARD,days:DAYS,code:eligibleStaff(u)?inviteCode(u):'',credited:referralWallet(state,u.id),
 records:records.filter(r=>r.referrer===u.id).map(r=>({...present(r),partnerCode:'SM-'+r.referred.slice(0,8).toUpperCase()})),
 joinedViaReferral:records.some(r=>r.referred===u.id)};
}
module.exports={REWARD,DAYS,eligibleStaff,inviteCode,qualifyingJobs,referralProgress,referralWallet,referralView};
