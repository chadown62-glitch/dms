const {test}=require('node:test');
const assert=require('node:assert/strict');
const {classify,observationReason,ObservationMetrics}=require('../src/core.js');
const b={headX:0,headY:.55,eyeX:0,eyeY:0,openA:.25,openB:.25,eyeDiff:0};
test('explain unknown without changing classification',()=>{for(const [f,base,n,reason] of [[null,b,0,'no_face'],[null,b,2,'multiple_faces'],[null,b,1,'invalid_geometry'],[b,null,1,'calibration_required'],[{...b,openA:.05},b,1,'eye_visibility'],[{...b,eyeDiff:.2},b,1,'eye_disagreement'],[{...b,headX:.085},b,1,'ambiguous_gaze']]){const obs=classify(f,base);assert.equal(obs,'unknown');assert.equal(observationReason(f,base,n,obs),reason)}});
test('forward away and closure reasons',()=>{for(const [f,reason] of [[b,'forward'],[{...b,headX:.2},'off_center'],[{...b,openA:.04,openB:.04},'both_eyes_closed']])assert.equal(observationReason(f,b,1,classify(f,b)),reason)});
test('interval durations, gaps and duplicate frames',()=>{const m=new ObservationMetrics();assert.equal(m.record(0,'forward','forward'),true);m.record(100,'unknown','ambiguous_gaze');m.record(150,'away','off_center');assert.equal(m.record(150,'forward','forward'),false);m.record(1000,'forward','forward');m.interrupt();m.record(1100,'forward','forward');const s=m.snapshot();assert.equal(s.frames,5);assert.equal(s.durationMs.forward,100);assert.equal(s.durationMs.unknown,50);assert.equal(s.unobservedGapMs,950);assert.equal(s.groundTruth,false);assert.equal(s.reasons.forward,3);});
test('snapshot copies counters',()=>{const m=new ObservationMetrics();m.record(0,'unknown','no_face');const s=m.snapshot();s.reasons.no_face=999;assert.equal(m.snapshot().reasons.no_face,1)});

test('calibration and tracking UNKNOWN separated by duration and reason',()=>{
 const m=new ObservationMetrics();
 m.record(0,'unknown','calibration_required',false);
 m.record(100,'forward','forward',true);
 m.record(200,'unknown','eye_visibility',true);
 m.record(300,'unknown','eye_disagreement',true);
 m.record(400,'forward','forward',true);
 m.interrupt('watchdog_stall');m.record(900,'unknown','calibration_required',false);
 m.record(1000,'unknown','calibration_required',false);
 const s=m.snapshot();assert.equal(s.uncalibratedMs,200);assert.equal(s.calibratedMs,300);
 assert.equal(s.calibratedUnknownMs,200);assert.equal(s.calibratedUnknownFraction,2/3);
 assert.deepEqual(s.reasonDurationMs,{calibration_required:200,forward:100,eye_visibility:100,eye_disagreement:100});
 assert.equal(s.unobservedGapMs,500);assert.deepEqual(s.interruptions,{watchdog_stall:1});
 assert.equal(s.durationMs.unknown,400);
});
test('no calibrated denominator does not invent a zero percent UNKNOWN rate',()=>{
 const m=new ObservationMetrics();m.record(0,'unknown','calibration_required',false);m.record(100,'unknown','calibration_required',false);
 assert.equal(m.snapshot().calibratedUnknownFraction,null);
 const s=m.snapshot();s.reasonDurationMs.calibration_required=999;assert.equal(m.snapshot().reasonDurationMs.calibration_required,100);
});

test('calibration invalidation on observed face loss does not hide UNKNOWN time',()=>{
 const m=new ObservationMetrics();
 m.record(0,'forward','forward',true);
 m.record(100,'unknown','no_face',true);
 m.record(200,'unknown','no_face',true);
 m.note('prolonged_face_loss');
 m.record(300,'unknown','no_face',false);
 m.record(400,'unknown','calibration_required',false);
 const s=m.snapshot();
 assert.equal(s.durationMs.unknown,300);assert.equal(s.calibratedUnknownMs,200);
 assert.equal(s.uncalibratedMs,100);assert.equal(s.unobservedGapMs,0);
 assert.equal(s.interruptions.prolonged_face_loss,1);
});

const {observationDetail,GuidedObservationTrial,directionalProxy}=require('../src/core.js');
test('eye visibility and transition causes are partitioned without changing decisions',()=>{
 const cases=[
 [{...b,openA:.10},'eye_visibility','aperture_a_low'],
 [{...b,openB:.10},'eye_visibility','aperture_b_low'],
 [{...b,openA:.12,openB:.12},'eye_visibility','both_apertures_low'],
 [{...b,headX:.085},'ambiguous_gaze','head_x_transition'],
 [{...b,headY:.61},'ambiguous_gaze','head_y_transition'],
 [{...b,eyeX:.12},'ambiguous_gaze','eye_x_transition'],
 [{...b,eyeY:.056},'ambiguous_gaze','eye_y_transition'],
 [{...b,headX:.085,eyeX:.12},'ambiguous_gaze','multiple_transition_axes']
 ];
 for(const [f,r,d] of cases){const obs=classify(f,b);assert.equal(obs,'unknown');assert.equal(observationReason(f,b,1,obs),r);assert.equal(observationDetail(f,b,r),d);assert.equal(directionalProxy(f,b,obs,1),'unknown');}
 assert.equal(observationDetail(b,b,'forward'),'forward');
});
test('detail counters retain reason totals and conserve observed time',()=>{
 const m=new ObservationMetrics();m.record(0,'unknown','eye_visibility',true,'aperture_a_low');m.record(100,'unknown','eye_visibility',true,'aperture_b_low');m.record(200,'forward','forward',true,'forward');m.record(300,'forward','forward',true,'forward');const s=m.snapshot();assert.equal(s.reasonDurationMs.eye_visibility,200);assert.deepEqual(s.detailDurationMs,{aperture_a_low:100,aperture_b_low:100,forward:100});assert.equal(s.calibratedUnknownFraction,2/3);assert.equal(s.qualityDetails.aperture_a_low,1);s.detailDurationMs.forward=999;assert.equal(m.snapshot().detailDurationMs.forward,100);
});
test('guided sample excludes settling and accounts for unknown without claiming ground truth',()=>{
 const tr=new GuidedObservationTrial();assert.equal(tr.start('left'),true);assert.equal(tr.start('right'),false);
 for(let t=0;t<=4200;t+=120)tr.record(t,t<1000?'forward':t<2500?'left':'unknown',t<2500?'off_center':'eye_visibility',true);
 const s=tr.snapshot(),r=s.records[0];assert.equal(s.groundTruth,false);assert.equal(r.status,'completed');assert.equal(r.observedMs,3000);assert.equal(Object.values(r.durationsMs).reduce((a,b)=>a+b,0),3000);assert.ok(r.durationsMs.unknown>0);assert.ok(r.durationsMs.left>0);assert.equal(s.active,null);
});
test('guided sample aborts rather than filling gaps or using an uncalibrated interval',()=>{
 const tr=new GuidedObservationTrial();assert.equal(tr.start('invalid'),false);tr.start('forward');tr.record(0,'forward','forward',true);tr.record(400,'forward','forward',true);assert.equal(tr.snapshot().records[0].reason,'frame_discontinuity');assert.equal(tr.snapshot().records[0].observedMs,0);
 tr.start('closed');tr.record(10,'closed','both_eyes_closed',false);assert.equal(tr.snapshot().records[1].reason,'calibration_invalid');
 tr.start('right');tr.record(0,'right','off_center',true);tr.record(0,'right','off_center',true);assert.equal(tr.snapshot().records[2].reason,'frame_discontinuity');
});
test('guided sample history is bounded and exported defensively',()=>{
 const tr=new GuidedObservationTrial();for(let i=0;i<30;i++){tr.start('down');tr.cancel('operator_cancelled');}
 const s=tr.snapshot();assert.equal(s.records.length,12);s.records[0].durationsMs.away=999;assert.deepEqual(tr.snapshot().records[0].durationsMs,{});
});

test('mapping suggestion requires two opposite complete self-reported samples from current calibration',()=>{
 const {suggestDirectionMapping}=require('../src/core.js');
 const row=(target,raw,id=2,ms=2500)=>({target,calibrationId:id,status:'completed',observedMs:3000,durationsMs:{[raw]:ms,unknown:3000-ms}});
 const good=[row('left','right'),row('right','left')];
 assert.equal(suggestDirectionMapping(good,2),-1);
 assert.equal(suggestDirectionMapping([row('left','left'),row('right','right')],2),1);
 assert.equal(suggestDirectionMapping(good,3),0);
 assert.equal(suggestDirectionMapping([good[0],row('right','right')],2),0);
 assert.equal(suggestDirectionMapping([good[0],row('right','left',2,2399)],2),0);
 assert.equal(suggestDirectionMapping([...good,{...good[0],status:'aborted'}],2),0);
 assert.equal(suggestDirectionMapping([good[0],{...good[1],durationsMs:{left:3000,unknown:100}}],2),0);
});
