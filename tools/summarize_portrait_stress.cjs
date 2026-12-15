'use strict';
// Descriptive scores on a transformed photograph, not natural driver accuracy.
const assert=require('node:assert/strict');
const PHASES=[['reference',3000,5000],['translation',5000,10000],['roll',10000,15000],['brightness',15000,20000],['scale',20000,25000],['recovery',25000,28000]];
function summarizeStress(trace){
 assert.equal(trace.schema,'dms-replay-trace-1');assert.equal(trace.mode,'replay');assert.equal(trace.overflow,false);assert.equal(trace.pending,false);
 assert.ok(Array.isArray(trace.rows)&&trace.rows.length>1);
 const rows=trace.rows;
 let last=-1;
 for(const r of rows){assert.ok(Number.isFinite(r.t)&&r.t>last);last=r.t;assert.ok(['forward','away','closed','unknown'].includes(r.obs));assert.equal(typeof r.calibrated,'boolean');}
 const breaks=new Set(trace.interruptions.map(x=>x.afterMs).filter(Number.isFinite));
 return {schema:'dms-portrait-stress-1',sourceCommit:trace.sourceCommit,inputSha256:trace.inputSha256,
  verdict:'REVIEW_REQUIRED',phases:PHASES.map(([condition,start,end])=>{
   const counts={forward:0,away:0,closed:0,unknown:0,unobserved:end-start};
   const reasons={};
   for(let i=0;i<rows.length-1;i++){
    const r=rows[i],next=rows[i+1],ms=Math.max(0,Math.min(end,next.t)-Math.max(start,r.t));
    if(!ms||next.t-r.t>100||breaks.has(r.t))continue;
    const obs=r.calibrated?r.obs:'unknown';
    counts[obs]+=ms;counts.unobserved-=ms;reasons[r.reason]=(reasons[r.reason]||0)+ms;
   }
   counts.unobserved=Math.max(0,counts.unobserved);
   return {condition,durationMs:end-start,coverageMs:counts,unknownFraction:counts.unknown/(end-start),unobservedFraction:counts.unobserved/(end-start),forwardFraction:counts.forward/(end-start),reasonDurationMs:reasons};
  }),limitations:['Artificial transformations of a single still image. No independent gaze labels.','100 ms maximum observation hold; missing time is explicit.','Instrumented run is not an authoritative performance benchmark.']};
}
module.exports={summarizeStress};
if(require.main===module)console.log(JSON.stringify(summarizeStress(JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'))),null,2));
