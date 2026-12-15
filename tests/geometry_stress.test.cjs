'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {features,calibrate,classify,Engine}=require('../src/core.js');
// Construct pixel-space landmark proxies. These are synthetic geometry, not faces or model outputs.
function landmarks({w=640,h=480,scale=1,angle=0,dx=0,dy=0,eyeA=20,eyeB=20,noseX=0,noseY=14,irisA=0,irisB=0,irisY=0,irisAY=irisY,irisBY=irisY,missingIris=false}={}){
 const positions={234:[-160,0],454:[160,0],10:[0,-144],152:[0,144],1:[noseX,noseY],33:[-115,-48],133:[-35,-48],159:[-75,-48-eyeA/2],145:[-75,-48+eyeA/2],468:[-75+irisA,-48+irisAY],362:[35,-48],263:[115,-48],386:[75,-48-eyeB/2],374:[75,-48+eyeB/2],473:[75+irisB,-48+irisBY]};
 const a=Array.from({length:478},()=>({x:.5,y:.5})),c=Math.cos(angle),s=Math.sin(angle);
 for(const [i,[x,y]] of Object.entries(positions))a[i]={x:(w/2+dx+scale*(x*c-y*s))/w,y:(h/2+dy+scale*(x*s+y*c))/h};
 if(missingIris){a[468]=null;a[473]=null;}
 return features(a,w,h);
}
const forward=landmarks(),base=calibrate(Array(20).fill(forward));
test('calibration proxy is invariant under in-plane roll, scale and translation',()=>{
 assert.ok(base);for(const w of [640,1280,1920])for(const angle of [-.35,-.2,0,.2,.35])for(const scale of [.65,.8,1]){
 const q=landmarks({w,h:480,angle,scale,dx:20,dy:-10});assert.ok(q);assert.equal(classify(q,base),'forward');
 for(const k of Object.keys(forward))assert.ok(Math.abs(q[k]-forward[k])<1e-10,k);
 }
});
test('bilateral closure, unilateral occlusion and eye disagreement separate',()=>{
 for(const angle of [-.35,0,.35]){
 assert.equal(classify(landmarks({angle,eyeA:3,eyeB:3}),base),'closed');
 assert.equal(classify(landmarks({angle,eyeA:3}),base),'unknown');
 assert.equal(classify(landmarks({angle,irisA:18,irisB:-18}),base),'unknown');
 }
});
test('head proxy and iris proxy independent displacement',()=>{
 for(const angle of [-.3,0,.3]){
 assert.equal(classify(landmarks({angle,noseX:44}),base),'away');
 assert.equal(classify(landmarks({angle,irisA:16,irisB:16}),base),'away');
 assert.equal(classify(landmarks({angle,noseX:27}),base),'unknown');
 }
});
test('synthetic landmark closure timer: blink, prolonged closure and recovery',()=>{
 const e=new Engine(),step=(f,t)=>e.step(classify(f,base),t,{kmh:50,atMs:t});let r;
 for(let t=0;t<=1000;t+=100)r=step(forward,t);assert.equal(r.state,'FORWARD');
 for(let t=1100;t<=1300;t+=100)r=step(landmarks({eyeA:3,eyeB:3}),t);assert.notEqual(r.state,'EYE_CLOSURE');
 for(let t=1400;t<=2000;t+=100)r=step(forward,t);assert.equal(r.state,'FORWARD');
 for(let t=2100;t<=3500;t+=100)r=step(landmarks({eyeA:3,eyeB:3}),t);assert.notEqual(r.state,'EYE_CLOSURE');
 r=step(landmarks({eyeA:3,eyeB:3}),3600);assert.equal(r.state,'EYE_CLOSURE');
 for(let t=3700;t<=4100;t+=100)r=step(forward,t);assert.equal(r.state,'EYE_CLOSURE');
 assert.equal(step(forward,4200).state,'FORWARD');
});
test('seeded synthetic transformations preserve classification',()=>{
 let seed=246813579;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<1000;i++){const kind=i%5;const opts={angle:(rand()-.5)*.8,scale:.7+rand()*.3,dx:(rand()-.5)*80,dy:(rand()-.5)*50};
 if(kind===1){opts.eyeA=3;opts.eyeB=3;}if(kind===2)opts.eyeA=3;if(kind===3)opts.noseX=44;if(kind===4){opts.irisA=16;opts.irisB=16;}
 assert.equal(classify(landmarks(opts),base),['forward','closed','unknown','away','away'][kind]);}
});

test('impossible derived geometry is rejected at the feature boundary',()=>{
 for(const options of [{noseY:200},{noseY:-200},{irisY:70},{irisY:-70}]){
  const q=landmarks(options);assert.equal(q,null,JSON.stringify(options));assert.equal(classify(q,base),'unknown');
 }
});

test('individual iris bounds cannot be concealed by binocular averaging',()=>{
 for(const options of [{irisAY:55,irisBY:-55},{irisA:65,irisB:-65}]){
  const q=landmarks(options);assert.equal(q,null,JSON.stringify(options));assert.equal(classify(q,base),'unknown');
 }
});
test('opposing vertical iris displacement cannot masquerade as forward or calibrate',()=>{
 for(const angle of [-.3,0,.3]){
  const q=landmarks({angle,irisAY:16,irisBY:-16});
  assert.ok(q);assert.equal(classify(q,base),'unknown');assert.equal(calibrate(Array(20).fill(q)),null);
 }
});

test('bilateral eyelids remain measurable when iris evidence fails',()=>{
 for(const opts of [{eyeA:3,eyeB:3,missingIris:true},{eyeA:3,eyeB:3,irisAY:55,irisBY:-55}]){
  const q=landmarks(opts);assert.ok(q);assert.equal(q.lidOnly,true);assert.equal(classify(q,base),'closed');
  assert.equal('eyeX' in q,false);assert.equal(calibrate(Array(20).fill(q)),null);
 }
});
test('unilateral and open-eye iris loss never invent gaze or closure',()=>{
 for(const opts of [{missingIris:true},{eyeA:3,missingIris:true},{eyeA:3,eyeB:20,irisAY:55}]){
  const q=landmarks(opts);assert.equal(q,null);assert.equal(classify(q,base),'unknown');
 }
 const q=landmarks({eyeA:8,eyeB:8,missingIris:true});
 assert.ok(q);assert.equal(classify(q,{...base,openA:.15,openB:.15}),'unknown');
 assert.equal(classify({...q,headY:2},base),'unknown');
});
test('prolonged bilateral closure with unavailable irises triggers existing timer',()=>{
 const e=new Engine();let r;for(let t=0;t<=1000;t+=100)r=e.step(classify(forward,base),t,{kmh:50,atMs:t});
 for(let t=1100;t<=2600;t+=100)r=e.step(classify(landmarks({eyeA:3,eyeB:3,missingIris:true}),base),t,{kmh:50,atMs:t});
 assert.equal(r.state,'EYE_CLOSURE');
});

const {inferenceInputSize}=require('../src/core.js');
test('inference image resize preserves complete frame and never upscales',()=>{
 assert.deepEqual(inferenceInputSize(640,480),{width:640,height:480});
 assert.deepEqual(inferenceInputSize(640,480,'480'),{width:480,height:360});
 assert.deepEqual(inferenceInputSize(1920,1080,'360'),{width:360,height:203});
 assert.deepEqual(inferenceInputSize(480,640,'480'),{width:360,height:480});
 assert.deepEqual(inferenceInputSize(320,240,'480'),{width:320,height:240});
});
test('invalid input profile and dimensions fail closed',()=>{
 for(const args of [[0,480,'native'],[640,NaN,'480'],[640,480,'crop'],[640.5,480,'native']])assert.throws(()=>inferenceInputSize(...args));
});
