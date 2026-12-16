'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {FaceContinuity}=require('../src/core.js');
test('brief interruption does not invalidate existing reference',()=>{const c=new FaceContinuity();assert.equal(c.update(0,false),false);assert.equal(c.update(349,false),false);assert.equal(c.update(349,true),false);assert.equal(c.update(351,false),false)});
test('prolonged loss invalidates exactly once and repeats after return',()=>{const c=new FaceContinuity();assert.equal(c.update(100,false),false);assert.equal(c.update(449,false),false);assert.equal(c.update(450,false),true);assert.equal(c.update(900,false),false);assert.equal(c.update(901,true),false);assert.equal(c.update(1000,false),false);assert.equal(c.update(1350,false),true)});
test('alternating valid geometry and missing samples do not accumulate loss',()=>{const c=new FaceContinuity();for(let i=0;i<1000;i++)assert.equal(c.update(i*100,i%2===0),false)});
test('returning geometry cannot bypass elapsed loss boundary',()=>{const c=new FaceContinuity();assert.equal(c.update(100,false),false);assert.equal(c.update(400,false),false);assert.equal(c.update(450,true),true);assert.equal(c.update(500,true),false)});

test('geometry-only dropout preserves calibration briefly, but no evidence is generated',()=>{
 const c=new FaceContinuity();assert.equal(c.update(0,false,true),false);
 assert.equal(c.update(400,false,true),false);assert.equal(c.update(999,true,true),false);
 assert.equal(c.update(1100,false,true),false);assert.equal(c.update(2100,true,true),true);
});
test('loss of unique spatial face remains bounded at 350ms despite geometry grace',()=>{
 const c=new FaceContinuity();assert.equal(c.update(0,false,true),false);
 assert.equal(c.update(200,false,false),false);assert.equal(c.update(549,false,false),false);
 assert.equal(c.update(550,false,true),true);
});
const {selectDriverFace,hasSpatialFace}=require('../src/core.js');
const spatial=(lo,hi)=>{const a=[];a[234]={x:lo,y:.5};a[454]={x:hi,y:.5};a[10]={x:(lo+hi)/2,y:.2};a[152]={x:(lo+hi)/2,y:.8};return a;};
test('explicit region selects the sole wholly contained face independently of result order',()=>{
 const l=spatial(.1,.4),r=spatial(.6,.9);
 assert.equal(selectDriverFace([r,l],'left').landmarks,l);
 assert.equal(selectDriverFace([l,r],'right').landmarks,r);
 assert.equal(selectDriverFace([l,r],'all').reason,'multiple_faces');
 assert.equal(selectDriverFace([r],'left').reason,'driver_outside_zone');
 assert.equal(hasSpatialFace(l),true);assert.equal(hasSpatialFace(null),false);
});
test('overlap, two in-zone faces or invalid spatial data are never silently selected',()=>{
 const l=spatial(.1,.4),r=spatial(.6,.9),cross=spatial(.45,.65);
 assert.equal(selectDriverFace([l,cross],'left').reason,'ambiguous_driver_zone');
 assert.equal(selectDriverFace([l,l],'left').reason,'multiple_faces');
 assert.equal(selectDriverFace([l,[]],'left').reason,'ambiguous_driver_zone');
 assert.equal(selectDriverFace([r,cross],'right').landmarks,null);
});

test('short disappearance followed by a spatial jump invalidates the reference',()=>{
 const c=new FaceContinuity(),a={x:.35,y:.5,w:.3,h:.4},b={...a,x:.75};
 assert.equal(c.update(0,true,true,a),false);
 assert.equal(c.update(100,false,false),false);
 assert.equal(c.update(200,true,true,b),true);
 assert.equal(c.reason,'face_discontinuity');
 assert.equal(c.update(300,true,true,b),false);
});
test('consistent brief reappearance and continuous motion retain reference',()=>{
 const c=new FaceContinuity(),a={x:.35,y:.5,w:.3,h:.4},b={...a,x:.37};
 c.update(0,true,true,a);c.update(100,false,false);
 assert.equal(c.update(200,true,true,b),false);
 assert.equal(c.update(300,true,true,{...a,x:.75}),false);
});
test('contradictory geometry flag cannot repeatedly re-arm spatial loss',()=>{
 const c=new FaceContinuity();assert.equal(c.update(0,true,false),false);
 assert.equal(c.update(350,true,false),true);assert.equal(c.update(400,true,false),false);
 assert.equal(c.update(500,true,true),false);
});
test('missing spatial evidence after a tracked disappearance does not prove continuity',()=>{
 const c=new FaceContinuity(),a={x:.35,y:.5,w:.3,h:.4};
 c.update(0,true,true,a);c.update(100,false,false);
 assert.equal(c.update(200,true,true,null),true);assert.equal(c.reason,'face_discontinuity');
});

test('geometry-only loss cannot transfer calibration to a spatially different returning face',()=>{
 const c=new FaceContinuity(),a={x:.25,y:.5,w:.3,h:.4},b={...a,x:.75};
 assert.equal(c.update(0,true,true,a),false);
 assert.equal(c.update(100,false,true,a),false);
 assert.equal(c.update(200,true,true,b),true);
 assert.equal(c.reason,'face_discontinuity');
 assert.equal(c.update(300,true,true,b),false);
});
test('geometry-only return at consistent position retains the calibrated reference',()=>{
 const c=new FaceContinuity(),a={x:.35,y:.5,w:.3,h:.4},b={...a,x:.37};
 c.update(0,true,true,a);c.update(100,false,true,a);
 assert.equal(c.update(200,true,true,b),false);
});

test('cheeks alone cannot extend geometry-only calibration grace',()=>{
 const l=spatial(.1,.4);l[10]={x:.25,y:NaN};
 assert.equal(hasSpatialFace(l),false);
 const c=new FaceContinuity();const a={x:.25,y:.5,w:.3,h:.6};
 c.update(0,true,true,a);assert.equal(c.update(100,false,hasSpatialFace(l),null),false);
 assert.equal(c.update(450,false,hasSpatialFace(l),null),true);
 assert.equal(c.reason,'prolonged_face_loss');
});
