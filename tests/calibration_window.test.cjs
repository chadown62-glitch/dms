const {test}=require('node:test');
const assert=require('node:assert/strict');
const {CalibrationWindow,calibrate,classify}=require('../src/core.js');
const f={headX:0,headY:.55,eyeX:0,eyeY:0,openA:.25,openB:.25,eyeDiff:0};
test('exact valid duration and minimum count',()=>{let w=new CalibrationWindow(),r;for(let t=0;t<=1900;t+=100){r=w.update(f,t);assert.equal(r.base,null)}assert.deepEqual(w.update(f,2000).base,f)});
test('brief natural blinks do not reset all progress or count as evidence',()=>{let w=new CalibrationWindow(),r;for(let t=0;t<=3000;t+=50){let blink=t%1000>=700&&t%1000<850;r=w.update(blink?{...f,openA:.03,openB:.03}:f,t);if(r.base)break;}assert.ok(r.base);assert.ok(w.snapshot().blinkOrOcclusion>0);assert.ok(w.snapshot().validMs>=2000);assert.equal(classify(f,r.base),'forward')});
test('persistent closed eyes never calibrate',()=>{let w=new CalibrationWindow();for(let t=0;t<=15000;t+=33)assert.equal(w.update({...f,openA:.03,openB:.03},t).base,null)});
test('persistent invalid geometry never calibrates',()=>{let w=new CalibrationWindow();for(let t=0;t<=3000;t+=33)assert.equal(w.update({...f,headY:3},t).base,null)});
test('persistent eye inconsistency never calibrates',()=>{let w=new CalibrationWindow();for(let t=0;t<=3000;t+=33)assert.equal(w.update({...f,eyeDiff:.2},t).base,null)});
test('face loss breaks identity continuity',()=>{let w=new CalibrationWindow();for(let t=0;t<=1000;t+=100)w.update(f,t);w.update(null,1100,0);assert.equal(w.snapshot().validSamples,0);for(let t=1200;t<=3100;t+=100)assert.equal(w.update(f,t).base,null);assert.ok(w.update(f,3200).base)});
test('frame gaps do not count as evidence',()=>{let w=new CalibrationWindow();for(let t=0;t<=1000;t+=100)w.update(f,t);w.update(f,2000);assert.equal(w.snapshot().validMs,0);assert.equal(w.snapshot().validSamples,1)});
test('reject outlier and preserve final strict range',()=>{let w=new CalibrationWindow(),r;for(let t=0;t<=3000;t+=100){r=w.update(t===1000?{...f,headX:.2}:f,t);if(r.base)break;}assert.ok(r.base);assert.equal(r.base.headX,0);assert.equal(w.snapshot().unstable,1);assert.deepEqual(calibrate(w.items),r.base)});
test('rapidly alternating head poses cannot calibrate',()=>{let w=new CalibrationWindow();for(let i=0;i<400;i++)assert.equal(w.update({...f,headX:i%2?.2:0},i*33).base,null)});
test('two faces never calibrate',()=>{let w=new CalibrationWindow();for(let t=0;t<4000;t+=50)assert.equal(w.update(f,t,2).base,null)});

test('continuous absent frames count one discarded calibration window, not one reset per frame',()=>{
 const w=new CalibrationWindow();for(let t=0;t<=1000;t+=100)w.update(f,t);
 for(let t=1100;t<=2100;t+=100)w.update(null,t,0);
 assert.equal(w.snapshot().resets,1);assert.equal(w.snapshot().noFace,11);assert.equal(w.snapshot().validSamples,0);
 for(let t=2200;t<4200;t+=100)assert.equal(w.update(f,t).base,null);
 assert.ok(w.update(f,4200).base);
});
test('multiple faces are counted separately and cannot calibrate',()=>{
 const w=new CalibrationWindow();for(let t=0;t<1000;t+=100)w.update(f,t,2);
 assert.equal(w.snapshot().multipleFaces,10);assert.equal(w.snapshot().noFace,0);assert.equal(w.snapshot().resets,0);
 assert.equal(w.snapshot().validSamples,0);
});

test('brief lid-only blink does not discard accepted calibration samples',()=>{
 let w=new CalibrationWindow(),r;for(let t=0;t<=3000;t+=50){
  r=w.update(t>=700&&t<850?{headX:0,headY:.55,openA:.03,openB:.03,lidOnly:true}:f,t);
  if(r.base)break;
 }assert.ok(r.base);assert.equal(w.snapshot().resets,0);assert.equal(w.snapshot().blinkOrOcclusion,3);assert.ok(w.snapshot().validMs>=2000);
});
