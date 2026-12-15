'use strict';
const {evaluate}=require('./labelled_review.cjs');
const STATES=new Set(['forward','away','closed','unknown']);
const EXPECTED=new Set(['forward','away','closed','unobservable']);
const WARN=new Map([['DISTRACTED','distraction'],['CRITICAL','distraction'],['EYE_CLOSURE','closure']]);
const isNum=(v)=>typeof v==='number'&&Number.isFinite(v);
function score(trace,labels){
 if(trace?.schema!=='dms-replay-trace-1'||trace.mode!=='replay'||trace.clockSource!=='native media timestamp (recorded video)'||trace.overflow||trace.pending||!Array.isArray(trace.rows)||!trace.rows.length||!Array.isArray(trace.interruptions)||!isNum(trace.inputDurationMs)||trace.inputDurationMs<=0)throw Error('Complete native recorded-video trace required');
 if(labels?.schema!=='dms-independent-video-labels-1'||labels.groundTruth!=='independent'||labels.inputSha256!==trace.inputSha256||!/^[a-f0-9]{64}$/.test(labels.inputSha256)||labels.speedKmh!==trace.speedKmh||labels.zone!==trace.zone||!isNum(labels.startMs)||!isNum(labels.endMs)||labels.startMs<0||labels.endMs<=labels.startMs||labels.endMs>trace.inputDurationMs)throw Error('Independent labels must identify the exact clip, evaluation interval and configuration');
 const {startMs:start,endMs:end}=labels, duration=end-start;
 const hold=labels.maxObservationHoldMs;
 if(!isNum(hold)||hold<=0||hold>350)throw Error('Independent observation hold policy must be in (0,350] ms');
 if(!Array.isArray(labels.segments)||!labels.segments.length||!Array.isArray(labels.expectedEvents))throw Error('Complete independent state intervals and expected events required');
 let cursor=start;
 for(const s of labels.segments){if(s.startMs!==cursor||!isNum(s.endMs)||s.endMs<=cursor||s.endMs>end||!EXPECTED.has(s.state))throw Error('Labels must partition the evaluation interval');cursor=s.endMs;}
 if(cursor!==end)throw Error('Labels must partition the evaluation interval');
 let prev=-1;
 for(const r of trace.rows){if(!isNum(r.t)||r.t<=prev||r.t<0||r.t>trace.inputDurationMs+1||!STATES.has(r.obs)||typeof r.calibrated!=='boolean'||typeof r.reason!=='string'||typeof r.state!=='string'||!(r.activeWarning===null||WARN.has(r.activeWarning)))throw Error('Invalid/incomplete trace row');prev=r.t;}
 // A malformed interruption must not silently turn a missing interval into
 // observed coverage. The recorder emits null only before its first row.
 const rowTimes=new Set(trace.rows.map(r=>r.t)),breaks=new Set();
 let lastBreak=-1;
 for(const i of trace.interruptions){
  if(!i||typeof i.reason!=='string'||!i.reason.trim())throw Error('Invalid trace interruption');
  if(i.afterMs===null){if(lastBreak>=0)throw Error('Out-of-order initial interruption');continue;}
  if(!isNum(i.afterMs)||!rowTimes.has(i.afterMs)||i.afterMs<lastBreak)throw Error('Invalid trace interruption timestamp');
  lastBreak=i.afterMs;breaks.add(i.afterMs);
 }
 // Conservative coverage: only observed intervals bounded by another frame,
 // no interval over a gap or interruption, no invented initial/trailing evidence.
 const coverage=[],timeline=[];
 const add=(a,b,state,obs='unobserved')=>{
  a=Math.max(start,a);b=Math.min(end,b);if(b<=a)return;
  timeline.push({a,b,obs});
  const t={startMs:a-start,endMs:b-start,state},last=coverage.at(-1);
  if(last&&last.state===state&&last.endMs===t.startMs)last.endMs=t.endMs;
  else coverage.push(t);
 };
 const rows=trace.rows;
 add(start,rows[0].t,'unobserved');
 for(let i=0;i<rows.length-1;i++){
  const r=rows[i],next=rows[i+1];
  if(next.t-r.t>hold||breaks.has(r.t))add(r.t,next.t,'unobserved');
  else add(r.t,next.t,r.obs==='unknown'||!r.calibrated?'unknown':'observed',r.calibrated?r.obs:'unknown');
 }
 add(rows.at(-1).t,end,'unobserved');
 if(!coverage.length||coverage[0].startMs!==0||coverage.at(-1).endMs!==duration)throw Error('Incomplete calculated coverage');
 const confusion={},byExpected={};let falseForwardWhenUnobservableMs=0,nominalUnknownMs=0;
 let i=0,j=0;
 while(i<timeline.length&&j<labels.segments.length){
  const r=timeline[i],s=labels.segments[j],dt=Math.max(0,Math.min(r.b,s.endMs)-Math.max(r.a,s.startMs));
  if(dt){const k=s.state+'->'+r.obs;confusion[k]=(confusion[k]||0)+dt;byExpected[s.state]=(byExpected[s.state]||0)+dt;if(s.state==='unobservable'&&r.obs==='forward')falseForwardWhenUnobservableMs+=dt;if(s.state==='forward'&&r.obs==='unknown')nominalUnknownMs+=dt;}
  if(r.b<=s.endMs)i++;else j++;
 }
 // Use unresolved-warning onsets (not every display-state transition).
 // The warning may persist while the observation is UNKNOWN.
 const warnings=[];let active=null,preexistingWarning=false;
 for(const r of rows){
  const type=WARN.get(r.activeWarning)||null;
  if(r.t<start){active=type;continue;}
  if(r.t>end)break;
  if(active&&r.t===start)preexistingWarning=true;
  if(type&&type!==active)warnings.push({type,onsetMs:r.t-start});
  active=type;
 }
 // A latched warning before evaluation makes event matching ambiguous.
 if(rows.some(r=>r.t<start)&&WARN.has(rows.filter(r=>r.t<start).at(-1).activeWarning))preexistingWarning=true;
 if(preexistingWarning)throw Error('Evaluation must begin without an unresolved warning');
 const expected=labels.expectedEvents.map(e=>({type:e.type,startMs:e.startMs-start,expectedWarningAtMs:e.expectedWarningAtMs-start,endMs:e.endMs-start}));
 const result=evaluate({schema:'dms-labelled-bench-1',sessions:[{groundTruth:'independent',condition:labels.condition,durationMs:duration,expected,warnings,coverage}]});
 return {schema:'dms-independent-replay-score-1',sourceCommit:trace.sourceCommit,inputSha256:trace.inputSha256,condition:labels.condition,confusionMs:confusion,byExpectedMs:byExpected,falseForwardWhenUnobservableMs,nominalUnknownMs,coverage:result.overall,verdict:'REVIEW_REQUIRED',limitations:['Duration-weighted observation comparison, no physical camera qualification.','Trace instrumentation can affect timing. Performance benchmark separately.','Gaps and uncalibrated intervals are not credited as valid.','Independent annotation correctness and matching thresholds require review.']};
}
module.exports={score};
if(require.main===module){try{const fs=require('node:fs');if(process.argv.length!==4)throw Error('Usage: node tools/score_video_trace.cjs local-trace.json independent-labels.json');console.log(JSON.stringify(score(JSON.parse(fs.readFileSync(process.argv[2],'utf8')),JSON.parse(fs.readFileSync(process.argv[3],'utf8'))),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
