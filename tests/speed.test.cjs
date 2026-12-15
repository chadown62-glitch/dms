const {test}=require('node:test');const assert=require('node:assert/strict');const {Engine,speedPolicy}=require('../src/core.js');
const sample=(kmh,atMs)=>({kmh,atMs});const step=(e,o,t,v)=>e.step(o,t,v===null?null:sample(v,t));
function feed(e,o,start,end,v,dt=100){for(let t=start;t<=end;t+=dt)step(e,o,t,v);return e.output;}
test('exact profile anchors and upper clamp',()=>{for(const [v,ms] of [[0,4500],[30,3500],[50,3000],[70,2500],[90,2000],[110,1750],[130,1500],[180,1500],[350,1500]])assert.equal(step(new Engine,'away',0,v).warningMs,ms);});
test('monotonic profile at every tenth km/h with ordered thresholds',()=>{let prev=Infinity;for(let i=0;i<=3500;i++){let r=step(new Engine,'away',0,i/10);assert.ok(r.warningMs<=prev);assert.ok(r.potentialMs<r.warningMs&&r.warningMs<r.criticalMs);prev=r.warningMs;}});
test('exact warning boundaries across speed anchors and irregular sample rates',()=>{for(const [v,limit] of [[0,4500],[30,3500],[50,3000],[90,2000],[130,1500]])for(const dt of [17,33,100,249,350]){let e=new Engine;for(let t=0;t<limit+dt;t+=dt){let r=step(e,'away',t,v);assert.equal(r.activeWarning,t<limit?null:'DISTRACTED');}}});
test('acceleration triggers immediately on next observation without reset',()=>{let e=new Engine;feed(e,'away',0,2000,30);let r=step(e,'away',2100,130);assert.equal(r.awayMs,2100);assert.equal(r.state,'DISTRACTED');assert.equal(r.warningMs,1500);});
test('deceleration cannot relax threshold or erase warning; new episode can relax',()=>{let e=new Engine;feed(e,'away',0,1000,130);let r=feed(e,'away',1100,1500,0);assert.equal(r.state,'DISTRACTED');assert.equal(r.warningMs,1500);assert.equal(step(e,'away',1600,0).activeWarning,'DISTRACTED');feed(e,'forward',1700,2200,0);assert.equal(e.output.activeWarning,null);r=step(e,'away',2300,0);assert.equal(r.warningMs,4500);});
test('missing, negative, NaN, infinity, implausible, stale and future data use strict fallback',()=>{for(const s of [null,undefined,{},sample(-1,1000),sample(NaN,1000),sample(Infinity,1000),sample(351,1000),sample(0,499),sample(0,1001),sample(0,-1),sample('0',1000)]){let r=new Engine().step('away',1000,s);assert.equal(r.speedStatus,'UNAVAILABLE');assert.equal(r.speedKmh,null);assert.equal(r.warningMs,1500);}assert.equal(speedPolicy(sample(0,500),1000).status,'AVAILABLE');});
test('loss of speed mid-event tightens threshold and restoration cannot relax episode',()=>{let e=new Engine;feed(e,'away',0,1400,0);assert.equal(step(e,'away',1500,null).state,'DISTRACTED');assert.equal(step(e,'away',1600,0).warningMs,1500);});
test('rolling cumulative threshold catches repeated fast glances even after deceleration',()=>{let e=new Engine;feed(e,'away',0,1200,130);feed(e,'forward',1300,1900,30);feed(e,'away',2000,3300,30);assert.equal(e.output.cumulativeMs,2500);assert.equal(e.output.cumulativeLimitMs,2500);assert.equal(e.output.state,'DISTRACTED');feed(e,'forward',3400,14000,30);assert.equal(e.output.cumulativeLimitMs,5833);});
test('eye closure unchanged at all speeds and missing speed',()=>{for(let v of [0,30,50,130,null]){let e=new Engine;assert.equal(feed(e,'closed',0,1400,v).activeWarning,null);assert.equal(step(e,'closed',1500,v).state,'EYE_CLOSURE');}});
test('tracking loss preserves active warning and never counts missing interval',()=>{let e=new Engine;feed(e,'away',0,1500,130);let r=step(e,'unknown',1600,0);assert.equal(r.state,'UNKNOWN');assert.equal(r.activeWarning,'DISTRACTED');assert.equal(r.awayMs,0);assert.equal(step(e,'away',1700,0).activeWarning,'DISTRACTED');});
test('seeded speed variation: 100,000 transitions with independent threshold oracle',()=>{let seed=123456;const random=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n};const speeds=[0,30,50,90,130,null],limits=[4500,3500,3000,2000,1500,1500];for(let trial=0;trial<500;trial++){let e=new Engine,t=0,last=null,run=0,threshold=Infinity,previous='forward';for(let i=0;i<200;i++){let k=random(6),o=random(10)<8?'away':'forward';let dt=1+random(300);t+=dt;let r=step(e,o,t,speeds[k]);if(o==='away'){run=previous==='away'?run+dt:0;threshold=previous==='away'?Math.min(threshold,limits[k]):limits[k];assert.equal(r.warningMs,threshold);assert.equal(r.awayMs,run);if(run>=threshold)assert.ok(r.activeWarning);}else{run=0;threshold=Infinity;assert.equal(r.warningMs,limits[k]);}previous=o;last=t;}}});


/* SCRUM-85 / R13: independently check each required time limit on fresh
 * engines, so episode/window history cannot mask a profile regression. */
test('R13: all four effective limits are non-increasing across the supported speed domain',()=>{
 const keys=['potentialMs','warningMs','criticalMs','cumulativeLimitMs'];
 const previous=Object.fromEntries(keys.map(k=>[k,Infinity]));
 for(let i=0;i<=3500;i++){
  const kmh=i/10,r=step(new Engine,'away',0,kmh);
  assert.equal(r.speedStatus,'AVAILABLE');
  for(const k of keys){
   assert.ok(Number.isFinite(r[k])&&r[k]>0,`${k} invalid at ${kmh} km/h`);
   assert.ok(r[k]<=previous[k],`${k} increased at ${kmh} km/h: ${previous[k]} -> ${r[k]}`);
   previous[k]=r[k];
  }
 }
});
test('R13: independently specified anchors, interpolation and upper clamp for all four limits',()=>{
 const expected=[
  [0,3000,4500,7500,7500],
  [30,2333,3500,5833,5833],
  [50,2000,3000,5000,5000],
  [70,1667,2500,4167,4167],
  [90,1333,2000,3333,3333],
  [110,1167,1750,2917,2917],
  [130,1000,1500,2500,2500],
  [180,1000,1500,2500,2500],
  [350,1000,1500,2500,2500]
 ];
 for(const [kmh,...limits] of expected){
  const r=step(new Engine,'away',0,kmh);
  assert.deepEqual([r.potentialMs,r.warningMs,r.criticalMs,r.cumulativeLimitMs],limits,`speed ${kmh}`);
 }
 const missing=step(new Engine,'away',0,null);
 assert.equal(missing.speedStatus,'UNAVAILABLE');
 assert.deepEqual([missing.potentialMs,missing.warningMs,missing.criticalMs,missing.cumulativeLimitMs],[1000,1500,2500,2500]);
});

test('continuous identical-speed evidence compacts without losing rolling duration',()=>{
 const e=new Engine();let r;for(let t=0;t<=20000;t+=10)r=step(e,'away',t,50);
 assert.equal(e.intervals.length,1);assert.equal(r.cumulativeMs,10000);assert.equal(r.awayMs,20000);
 for(let t=20010;t<=25000;t+=10)r=step(e,'forward',t,50);
 assert.equal(r.cumulativeMs,5000);
});
test('compaction retains speed history and observation gaps',()=>{
 const e=new Engine();let r;
 for(let t=0;t<=1000;t+=100)r=step(e,'away',t,50);
 r=step(e,'away',1100,130);r=step(e,'away',1200,50);
 assert.equal(e.intervals.length,2);assert.equal(e.intervals[0][2],1);assert.equal(e.intervals[1][2],.5);
 r=step(e,'unknown',1300,50);r=step(e,'away',1400,50);r=step(e,'away',1500,50);
 assert.equal(e.intervals.length,3);assert.equal(r.cumulativeMs,1300);assert.equal(r.cumulativeLimitMs,2500);
});
