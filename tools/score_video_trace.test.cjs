'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{score}=require('./score_video_trace.cjs');
const hash='a'.repeat(64);
const fixture=()=>({trace:{schema:'dms-replay-trace-1',mode:'replay',clockSource:'native media timestamp (recorded video)',sourceCommit:'b'.repeat(40),inputSha256:hash,inputDurationMs:500,speedKmh:50,zone:'all',interruptions:[],overflow:false,pending:false,rows:[0,100,200,300,400,500].map((t,i)=>({t,obs:i===3?'unknown':'forward',reason:i===3?'no_face':'forward',calibrated:true,state:'FORWARD',activeWarning:null}))},labels:{schema:'dms-independent-video-labels-1',groundTruth:'independent',inputSha256:hash,condition:'fixture',speedKmh:50,zone:'all',startMs:0,endMs:500,maxObservationHoldMs:110,segments:[{startMs:0,endMs:300,state:'forward'},{startMs:300,endMs:500,state:'unobservable'}],expectedEvents:[]}});
test('duration-weighted independent coverage exposes false forward',()=>{let {trace,labels}=fixture();let r=score(trace,labels);a.equal(r.falseForwardWhenUnobservableMs,100);a.equal(r.coverage.unknownMs,100);a.equal(r.coverage.observedMs,400);a.equal(r.coverage.precision,null)});
test('initial, trailing and long-gap evidence are not invented',()=>{let {trace,labels}=fixture();trace.rows=trace.rows.filter(r=>[100,200,400].includes(r.t));let r=score(trace,labels);a.equal(r.coverage.unobservedMs,400);a.equal(r.coverage.observedMs,100)});
test('uncalibrated observation is unknown, interruption interval unobserved',()=>{let {trace,labels}=fixture();trace.rows[1].calibrated=false;trace.interruptions=[{afterMs:200,reason:'fault'}];let r=score(trace,labels);a.equal(r.coverage.unknownMs,200);a.equal(r.coverage.unobservedMs,100)});
test('mismatched clip/config or incomplete labels blocked',()=>{let {trace,labels}=fixture();labels.speedKmh=40;a.throws(()=>score(trace,labels));labels.speedKmh=50;labels.segments.pop();a.throws(()=>score(trace,labels))});
test('duplicate timestamps or overflow blocked',()=>{let {trace,labels}=fixture();trace.rows[1].t=0;a.throws(()=>score(trace,labels));trace.rows[1].t=100;trace.overflow=true;a.throws(()=>score(trace,labels))});
test('latched warning counted once, including UNKNOWN and critical escalation',()=>{let {trace,labels}=fixture();trace.rows[1].activeWarning='DISTRACTED';trace.rows[2].activeWarning='CRITICAL';trace.rows[3].activeWarning='CRITICAL';labels.expectedEvents=[{type:'distraction',startMs:0,expectedWarningAtMs:100,endMs:300}];let r=score(trace,labels);a.equal(r.coverage.truePositives,1);a.equal(r.coverage.warningOnsets,1)});

test('invalid input duration cannot silently pass coverage scoring',()=>{
 for(const bad of [undefined,null,NaN,Infinity,-1,0,'500']){
  const {trace,labels}=fixture();trace.inputDurationMs=bad;a.throws(()=>score(trace,labels));
 }
});
test('malformed or unmatched interruption cannot inflate observed coverage',()=>{
 for(const bad of [null,{}, {afterMs:'200',reason:'fault'}, {afterMs:201,reason:'fault'}, {afterMs:200,reason:''}, {afterMs:600,reason:'fault'}]){
  const {trace,labels}=fixture();trace.interruptions=[bad];a.throws(()=>score(trace,labels));
 }
});
test('initial and repeated same-frame interruptions are legal; reverse order is blocked',()=>{
 const {trace,labels}=fixture();trace.interruptions=[{afterMs:null,reason:'calibration'},{afterMs:200,reason:'fault'},{afterMs:200,reason:'recalibration'}];
 a.equal(score(trace,labels).coverage.unobservedMs,100);
 trace.interruptions.push({afterMs:100,reason:'bad clock'});a.throws(()=>score(trace,labels));
 trace.interruptions=[{afterMs:200,reason:'fault'},{afterMs:null,reason:'bad initial'}];a.throws(()=>score(trace,labels));
});
