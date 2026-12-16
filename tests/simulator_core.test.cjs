'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{DrivingSimulator,ROAD_PERIOD_M,MAX_EVENTS}=require('../src/simulator_core.js');
const run=(s,n,opts={})=>{for(let i=0;i<n;i++)s.advance(s.time+20,opts);};
const start=()=>{const s=new DrivingSimulator();s.resume(0);return s;};
test('three lanes and explicit simulation provenance',()=>{const s=start();a.equal(s.snapshot().source,'simulated_vehicle');a.equal(s.lane,1);a.equal(s.speed,50);});
test('left crossing once and return right',()=>{const s=start();a.equal(s.request('left'),true);run(s,60);a.equal(s.lane,0);a.equal(s.x,-1);a.equal(s.events.filter(e=>e.type==='crossing').length,1);a.equal(s.request('right'),true);run(s,60);a.equal(s.lane,1);a.equal(s.events.filter(e=>e.type==='crossing').length,2);});
test('indicator alone never generates crossing',()=>{const s=start();s.setIndicator('left');run(s,100);a.equal(s.lane,1);a.equal(s.events.length,0);});
test('cancellation before crossing and cancellation refused after crossing',()=>{const s=start();s.request('right');run(s,15);a.equal(s.cancel(),true);a.equal(s.lane,1);a.equal(s.x,0);s.request('right');run(s,35);a.equal(s.cancel(),false);run(s,25);a.equal(s.lane,2);a.equal(s.events.filter(e=>e.type==='crossing').length,1);});
test('road boundary never crosses',()=>{const s=start();s.request('right');run(s,60);a.equal(s.request('right'),false);a.equal(s.lane,2);a.equal(s.events.at(-1).type,'boundary_attempt');});
test('clock fault pauses, no fabricated travel',()=>{const s=start();s.request('left');run(s,5);const d=s.distance;s.advance(s.time+101);a.equal(s.paused,true);a.equal(s.fault,'stale_clock');a.equal(s.distance,d);a.equal(s.events.at(-1).type,'aborted');a.equal(s.resume(s.time-1),false);a.equal(s.resume(s.time+500),true);s.advance(s.time-1);a.equal(s.fault,'invalid_clock');});
test('pause aborts active maneuver without retroactive crossing',()=>{const s=start();s.request('left');run(s,10);s.pause();a.equal(s.lane,1);a.equal(s.events.filter(e=>e.type==='crossing').length,0);a.equal(s.request('left'),false);});
test('speed bounded, braking takes priority',()=>{const s=start();run(s,1000,{accelerate:true});a.equal(s.speed,130);run(s,1000,{accelerate:true,brake:true});a.equal(s.speed,0);a.equal(s.request('left'),false);});
test('30 simulated minutes: bounded road phase, events and valid lanes',()=>{const s=start();for(let i=0;i<90000;i++){if(i%90===0&&!s.maneuver)s.request(s.lane===2?'left':'right');s.advance(s.time+20);a.ok(s.distance>=0&&s.distance<ROAD_PERIOD_M);a.ok(s.lane>=0&&s.lane<=2);a.ok(s.events.length<=MAX_EVENTS);}a.equal(s.elapsedMs,1800000);a.equal(s.events.length,MAX_EVENTS);});
test('reset clears context and changes session identity',()=>{const s=start();const session=s.session;s.request('left');run(s,60);s.reset();a.equal(s.session,session+1);a.equal(s.events.length,0);a.equal(s.lane,1);a.equal(s.paused,true);});
test('event IDs distinct, crossing estimate within observed interval',()=>{const s=start();s.request('left');run(s,60);const e=s.events.find(e=>e.type==='crossing');a.ok(e.crossingEstimateMs<=e.tMs&&e.crossingEstimateMs>=e.tMs-20.001);a.equal(new Set(s.events.map(e=>e.id)).size,s.events.length);});

test('visual profiles adapt to perception source without changing the simulation state',()=>{
 const v=require('../src/simulator_vehicle.js'),s=start(),before=s.snapshot();
 a.equal(v.resolveQuality('auto','synthetic'),'balanced');a.equal(v.resolveQuality('auto','camera'),'eco');a.equal(v.resolveQuality('auto','video'),'eco');a.equal(v.resolveQuality('balanced','camera'),'balanced');
 a.deepEqual(v.profile('eco'),{width:768,height:432,fps:20});a.equal(v.profile('balanced').fps,30);a.deepEqual(s.snapshot(),before);
});
test('visual frame budget limits running draws and skips identical paused frames',()=>{
 const {RenderBudget}=require('../src/simulator_vehicle.js');
 for(const [quality,max] of [['balanced',31],['eco',21]]){const b=new RenderBudget(quality);let draws=0;for(let i=0;i<=60;i++)if(b.shouldDraw(i*1000/60,false,'drive'))draws++;a.ok(draws<=max&&draws>=max-2,`${quality}: ${draws}`);a.equal(b.shouldDraw(1020,true,'pause'),true);for(let i=1;i<=200;i++)a.equal(b.shouldDraw(1020+i*16,true,'pause'),false);a.equal(b.shouldDraw(5000,true,'reset'),true);b.setQuality('eco');a.equal(b.shouldDraw(5001,true,'reset'),true);}
});
test('road projection and scenery recycle continuously across the 1200 m phase',()=>{
 const v=require('../src/simulator_vehicle.js');for(const gap of [12,20,30,40])for(const phase of [0,1.7,1199.8]){const x=v.recycledDepths(phase,gap,Math.ceil(v.FAR/gap)+1,9);a.deepEqual(x,v.recycledDepths(phase+1200,gap,Math.ceil(v.FAR/gap)+1,9).map((z,i)=>Math.abs(z-x[i])<1e-8?x[i]:z));a.ok(x.length<=Math.ceil(v.FAR/gap)+1);a.ok(x.every(z=>z>=v.NEAR&&z<=v.FAR));}
 a.equal(v.projectRoad(0,20,0)[0],480);a.equal(v.projectRoad(3.6,20,3.6)[0],480);a.ok(v.projectRoad(-1.8,20,0)[0]<v.projectRoad(1.8,20,0)[0]);
});
test('scene uses seven bounded cached canvases, no per-frame layer allocation',()=>{
 const v=require('../src/simulator_vehicle.js');let layers=0,calls=0;
 function fake(){const g={addColorStop(){}};return new Proxy({}, {get(o,k){if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>g;if(!(k in o))return ()=>{calls++;};return o[k]||(()=>{});},set(o,k,x){o[k]=x;return true;}});}
 const main=fake(),r=v.createScene(main,(w,h)=>{a.ok(w<=960&&h<=540);layers++;return {getContext:()=>fake()};});a.equal(layers,7);a.equal(r.cacheCount,7);const s=start();for(let i=0;i<100;i++){s.advance(s.time+20);const prev=calls;r.draw(s.snapshot(),null,i%2?'eco':'balanced');a.ok(calls-prev<1800);}a.equal(layers,7);
});
