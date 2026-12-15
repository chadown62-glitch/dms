'use strict';
// Independent labelled bench evaluation. This never derives ground truth from DMS output.
const TYPES=new Set(['distraction','closure']),COVERAGE=new Set(['observed','unknown','unobserved']);
const finite=(x)=>Number.isFinite(x);
const ratio=(a,b)=>b?a/b:null;
function validate(s){
 if(!s||s.groundTruth!=='independent'||typeof s.condition!=='string'||!s.condition.trim()||s.condition.length>80||!finite(s.durationMs)||s.durationMs<=0)throw Error('Independent labels, condition and duration required');
 if(!Array.isArray(s.expected)||!Array.isArray(s.warnings)||!Array.isArray(s.coverage)||!s.coverage.length)throw Error('Expected events, warnings and complete coverage required');
 let last=0;
 for(const c of s.coverage){if(!c||!COVERAGE.has(c.state)||!finite(c.startMs)||!finite(c.endMs)||c.startMs!==last||c.endMs<=c.startMs||c.endMs>s.durationMs)throw Error('Coverage must partition full session');last=c.endMs;}
 if(last!==s.durationMs)throw Error('Coverage must partition full session');
 for(const e of s.expected)if(!e||!TYPES.has(e.type)||![e.startMs,e.expectedWarningAtMs,e.endMs].every(finite)||e.startMs<0||e.startMs>e.expectedWarningAtMs||e.expectedWarningAtMs>e.endMs||e.endMs>s.durationMs)throw Error('Invalid independently expected event');
 for(const w of s.warnings)if(!w||!TYPES.has(w.type)||!finite(w.onsetMs)||w.onsetMs<0||w.onsetMs>s.durationMs)throw Error('Invalid observed warning onset');
 for(const type of TYPES){const x=s.expected.filter(e=>e.type===type).sort((a,b)=>a.startMs-b.startMs);for(let i=1;i<x.length;i++)if(x[i].startMs<=x[i-1].endMs)throw Error('Same-type expected events must be disjoint');}
}
function empty(){return {sessions:0,durationMs:0,expectedEvents:0,warningOnsets:0,truePositives:0,falsePositives:0,falseNegatives:0,observedMs:0,unknownMs:0,unobservedMs:0,delays:[],lateness:[]};}
function addSession(out,s){
 out.sessions++;out.durationMs+=s.durationMs;out.expectedEvents+=s.expected.length;out.warningOnsets+=s.warnings.length;
 for(const c of s.coverage)out[c.state+'Ms']+=c.endMs-c.startMs;
 const events=s.expected.map(e=>({...e,matched:false})).sort((a,b)=>a.expectedWarningAtMs-b.expectedWarningAtMs);
 for(const w of [...s.warnings].sort((a,b)=>a.onsetMs-b.onsetMs)){
  const e=events.find(e=>!e.matched&&e.type===w.type&&w.onsetMs>=e.expectedWarningAtMs&&w.onsetMs<=e.endMs);
  if(e){e.matched=true;out.truePositives++;out.delays.push(w.onsetMs-e.startMs);out.lateness.push(w.onsetMs-e.expectedWarningAtMs);}
  else out.falsePositives++;
 }
 out.falseNegatives+=events.filter(e=>!e.matched).length;
}
function distribution(values){if(!values.length)return null;const v=[...values].sort((a,b)=>a-b);return {count:v.length,p50Ms:v[Math.ceil(v.length*.5)-1],p95Ms:v[Math.ceil(v.length*.95)-1],maxMs:v[v.length-1]};}
function finish(x){const {delays,lateness,...counts}=x;return {...counts,recall:ratio(x.truePositives,x.expectedEvents),precision:ratio(x.truePositives,x.warningOnsets),falseAlertsPerSessionHour:ratio(x.falsePositives,x.durationMs/3600000),unknownFraction:ratio(x.unknownMs,x.durationMs),unobservedFraction:ratio(x.unobservedMs,x.durationMs),observationAvailability:ratio(x.observedMs,x.durationMs),detectionDelay:distribution(delays),latenessAfterExpectedWarning:distribution(lateness)};}
function evaluate(report){
 if(!report||report.schema!=='dms-labelled-bench-1'||!Array.isArray(report.sessions)||!report.sessions.length||report.sessions.length>1000)throw Error('Labelled benchmark sessions required');
 const overall=empty(),byCondition=new Map();
 for(const s of report.sessions){validate(s);addSession(overall,s);if(!byCondition.has(s.condition))byCondition.set(s.condition,empty());addSession(byCondition.get(s.condition),s);}
 return {schema:'dms-labelled-evaluation-1',overall:finish(overall),byCondition:[...byCondition].map(([condition,m])=>({condition,...finish(m)})),verdict:'REVIEW_REQUIRED',limitations:['One-to-one matching of correct alert type at/after independently expected onset and at/before labelled event end. Early, late and duplicate alerts are unmatched.','Distraction and critical escalation are one alert episode; provide one onset per episode, not repeated state transitions.','Unknown and unobserved durations require explicit full-session coverage; truncated transition logs are not valid input.','False alerts/hour uses total evaluated session duration; compare observation availability separately.','The tool does not verify the truthfulness of labels or certify safety; approval and physical measurement remain independent.']};
}
module.exports={evaluate};
if(require.main===module){try{const path=process.argv[2];if(!path)throw Error('Usage: node tools/labelled_review.cjs independent-labels.json');console.log(JSON.stringify(evaluate(JSON.parse(require('node:fs').readFileSync(path,'utf8'))),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
