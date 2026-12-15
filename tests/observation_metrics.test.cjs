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
