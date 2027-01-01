'use strict';
// Estimate is explicitly supplied by staff or an authorized dispatcher.
// No location prediction, route calculation or financial penalty is implied.
function returnTiming(journey, t=Date.now()){
  if(journey?.status!=='Returning') return null;
  const expected=Date.parse(journey.expectedAt||'');
  if(!Number.isFinite(expected))return {state:'Not set',expectedAt:null,minutes:null,source:journey.etaSource||null};
  const delta=expected-t;
  return {state:delta<0?'Overdue':delta===0?'Due now':'On time',expectedAt:journey.expectedAt,minutes:Math.ceil(Math.abs(delta)/60000),source:journey.etaSource||'Staff estimate'};
}
module.exports={returnTiming};
