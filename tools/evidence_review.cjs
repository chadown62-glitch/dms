'use strict';
// Offline evidence accounting only, not a perception accuracy evaluator.
const STATES=new Set(['UNKNOWN','FAULT','FORWARD','MONITORING','NORMAL_GLANCE','POTENTIAL','DISTRACTED','CRITICAL','EYE_CLOSURE']);
const WARN=new Set(['DISTRACTED','CRITICAL','EYE_CLOSURE']);
const MODES=new Set(['camera','video','simulation','manual','idle','loading','probe','probe-loading']);
function analyze(report){
 if(!report||!Array.isArray(report.events)||report.events.length>100000)throw Error('Invalid event export');
 const rows=report.events.map((e,i)=>{
  if(!e||!STATES.has(e.state)||!MODES.has(e.mode)||typeof e.time!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(e.time))throw Error('Invalid event at '+i);
  const t=Date.parse(e.time);if(!Number.isFinite(t))throw Error('Invalid time at '+i);
  if(e.activeWarning!==null&&!WARN.has(e.activeWarning))throw Error('Invalid warning at '+i);
  return {...e,t};
 });
 const byMode={},warnings={};let spanMs=0,modeBoundaryMs=0;
 const add=(o,k,n)=>{o[k]=(o[k]||0)+n;};
 for(let i=0;i<rows.length;i++){
  const e=rows[i],next=rows[i+1];if(next&&next.t<e.t)throw Error('Events not chronological at '+i);
  const m=byMode[e.mode]??(byMode[e.mode]={transitions:0,states:{},speedStatuses:{},representedMs:0,stateMs:{},activeWarningMs:{},warningOnsets:0,verifiedRecoveryTransitions:0});
  m.transitions++;add(m.states,e.state,1);add(m.speedStatuses,['UNAVAILABLE','VALID','STALE','INVALID','AVAILABLE','SIMULATED'].includes(e.speedStatus)?e.speedStatus:'OTHER',1);
  const prev=rows[i-1];
  if(prev&&prev.mode===e.mode){
   if(!prev.activeWarning&&e.activeWarning){m.warningOnsets++;add(warnings,e.activeWarning,1);}
   if(prev.activeWarning&&!e.activeWarning&&e.state==='FORWARD')m.verifiedRecoveryTransitions++;
  }
  if(next){const dt=next.t-e.t;spanMs+=dt;if(e.mode!==next.mode){modeBoundaryMs+=dt;continue;}m.representedMs+=dt;add(m.stateMs,e.state,dt);if(e.activeWarning)add(m.activeWarningMs,e.activeWarning,dt);}
 }
 for(const m of Object.values(byMode))m.unknownPercent=m.representedMs?+(100*(m.stateMs.UNKNOWN||0)/m.representedMs).toFixed(2):null;
 const c=report.calibration;
 const calibration=c&&typeof c==='object'?Object.fromEntries(['validSamples','validMs','accepted','unstable','resets','blinkOrOcclusion','invalidGeometry','eyeAlignment','noFace'].filter(k=>Number.isFinite(c[k])&&c[k]>=0).map(k=>[k,c[k]])):null;
 return {schema:'dms-evidence-summary-1',eventCount:rows.length,retainedLogPossiblyTruncated:rows.length>=100,spanMs,modeBoundaryMs,byMode,warningOnsetsByType:warnings,calibration,groundTruth:false,accuracy:null,verdict:'REVIEW_REQUIRED',limitations:['Transition intervals are wall-clock estimates, not frame counts or sensor timestamps.','Final state has no measured end; cross-mode intervals are excluded.','A retained warning at the first event is not a new onset.','No annotated stimulus: no recall, precision, false-positive or formal acceptance claim.']};
}
module.exports={analyze};
if(require.main===module){
 try{const path=process.argv[2];if(!path)throw Error('Usage: node tools/evidence_review.cjs dms-events.json');const input=JSON.parse(require('node:fs').readFileSync(path,'utf8'));console.log(JSON.stringify(analyze(input),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}
