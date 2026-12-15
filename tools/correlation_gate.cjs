'use strict';
// Preliminary paired screening only: input must be prepared from independently
// reviewed local evidence; no claim of statistical equivalence or approval.
function screen(report){
 const failures=[],blocked=[],groups=new Map();
 const pairIds=new Set(),runIds=new Set(),capturesByGroup=new Map();
 const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 if(report?.schema!=='dms-correlation-1'||!Array.isArray(report.pairs)||!report.pairs.length)return {verdict:'BLOCKED',failures,blocked:['No paired evidence']};
 for(const p of report.pairs){
  const id=p?.id,condition=p?.condition,live=p?.live,replay=p?.replay;
  const fail=m=>failures.push(id+': '+m),block=m=>blocked.push((id||'?')+': '+m);
  if(typeof id!=='string'||!id||pairIds.has(id)||typeof condition!=='string'||!condition||!['nominal','events'].includes(p?.kind)){block('Invalid/duplicate pair or condition');continue;}
  pairIds.add(id);
  if(!live||!replay||live.source!=='physical_camera'||replay.source!=='recorded_replay'||live.realInference!==true||replay.realInference!==true||p.independentLabelsReviewed!==true||p.sameFramesReviewed!==true||p.fullCoverageReviewed!==true){block('Unverified physical/replay provenance, labels, frames or coverage');continue;}
  if(typeof live.runId!=='string'||!live.runId||typeof replay.runId!=='string'||!replay.runId||live.runId===replay.runId||runIds.has(live.runId)||runIds.has(replay.runId)){block('Unique physical and replay run IDs required');continue;}
  runIds.add(live.runId);runIds.add(replay.runId);
  const fields=['commit','runtimeDigest','modelDigest','captureDigest','evaluationWindow','configDigest','platformDigest','backend'];
  if(fields.some(k=>typeof live[k]!=='string'||!live[k]||live[k]!==replay[k])){block('Unmatched commit/runtime/model/capture/window/config/platform/backend');continue;}
  if(!/^[a-f0-9]{40}$/.test(live.commit)||['runtimeDigest','modelDigest','captureDigest','configDigest','platformDigest'].some(k=>!/^[a-f0-9]{64}$/.test(live[k]))||!['CPU','GPU'].includes(live.backend)){block('Invalid version or digest');continue;}
  if(!finite(live.durationMs,60000,Infinity)||live.durationMs!==replay.durationMs){block('Matched evaluation window >=60 seconds required');continue;}
  const group=condition+' / '+p.kind;
  // Replaying the same capture is repeatability, not an independent trial.
  if(!capturesByGroup.has(group))capturesByGroup.set(group,new Set());
  const captures=capturesByGroup.get(group);
  if(captures.has(live.captureDigest)){block('Duplicate capture in condition/kind; independent physical repeats required');continue;}
  captures.add(live.captureDigest);groups.set(group,(groups.get(group)||0)+1);
  const compare=(k,margin,max=1)=>{if(!finite(live[k],0,max)||!finite(replay[k],0,max))block('Missing/invalid '+k);else if(Math.abs(live[k]-replay[k])>margin+1e-10)fail(k+' exceeds paired margin');};
  compare('unknownFraction',.02);compare('unobservedFraction',.01);
  compare('callbackP95Ms',10,Infinity);
  if(!finite(live.fps,0.001,Infinity)||!finite(replay.fps,0.001,Infinity))block('Missing FPS');else{if(Math.abs(replay.fps-live.fps)/live.fps>.10+1e-10)fail('FPS difference >10%');if(live.fps<30)fail('Physical FPS <30');}
  if(finite(live.callbackP95Ms,0,Infinity)&&live.callbackP95Ms>=33)fail('Physical processing p95 >=33 ms');
  for(const s of [live,replay])for(const k of ['missedCritical','falseForwardWhenUnobservable']){if(!Number.isSafeInteger(s[k])||s[k]<0)block('Missing/invalid '+k);else if(s[k]>0)fail(s.source+' '+k);}
  if(p.kind==='nominal'){
   for(const s of [live,replay]){if(!finite(s.avoidableUnknownFraction,0,1)||!finite(s.unobservedFraction,0,1))block('Nominal coverage missing');else if(s.avoidableUnknownFraction>0||s.unknownFraction>0||s.unobservedFraction>0)fail(s.source+' nominal UNKNOWN or gap');}
  }else{
   compare('recall',.05);compare('precision',.05);
   // Absolute accuracy thresholds are an explicit independently approved input, never invented.
   const policy=report.eventAcceptance;
   if(policy?.reviewed!==true||!finite(policy.minRecall,0,1)||!finite(policy.minPrecision,0,1)||!Number.isSafeInteger(policy.minExpectedEvents)||policy.minExpectedEvents<1)block('Approved absolute event acceptance policy required');
   else for(const s of [live,replay]){if(!finite(s.recall,0,1)||!finite(s.precision,0,1)||s.expectedEvents<policy.minExpectedEvents)block('Insufficient event evidence for reviewed policy');else if(s.recall<policy.minRecall||s.precision<policy.minPrecision)fail(s.source+' below reviewed absolute accuracy target');}
   for(const s of [live,replay])if(!Number.isSafeInteger(s.expectedEvents)||s.expectedEvents<1||!Number.isSafeInteger(s.warningOnsets)||s.warningOnsets<1)block('Undefined event denominator');
   if(!finite(p.matchedOnsetErrorP95Ms,0,Infinity))block('Missing matched onset error');else if(p.matchedOnsetErrorP95Ms>100)fail('Paired onset error p95 >100 ms');
  }
 }
 for(const [condition,n] of groups)if(n<3)blocked.push(condition+': fewer than three unique matched repeats');
 return {verdict:failures.length?'FAIL':blocked.length?'BLOCKED':'SCREEN_PASS_REVIEW_REQUIRED',failures,blocked,conditions:Object.fromEntries(groups),limitations:['Screening only; independent labels, completeness of scenario coverage, accuracy thresholds, sample adequacy and statistical equivalence require review.','Capture-to-result latency requires physical measurement; not inferred here.']};
}
module.exports={screen};
if(require.main===module){try{const file=process.argv[2];if(!file)throw Error('Usage: node tools/correlation_gate.cjs local-reviewed-pairs.json');const r=screen(JSON.parse(require('node:fs').readFileSync(file,'utf8')));console.log(JSON.stringify(r,null,2));if(r.verdict!=='SCREEN_PASS_REVIEW_REQUIRED')process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}}
