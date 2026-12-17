'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {LaneSupervisor,selectAlert,SoundPolicy,soundPattern,pausedAlert,AlertHistory}=require('../src/simulator_supervision.js');
const {directionalProxy}=require('../src/core.js');
const {DrivingSimulator}=require('../src/simulator_core.js');
const start=()=>new LaneSupervisor();
function feed(s,zone,from,to,source='synthetic',epoch=1){for(let t=from;t<=to;t+=20)s.observe({source,zone,tMs:t,calibrated:true,epoch},t);}
function cross(s,dir,t,id='1'){return s.crossing({type:'crossing',direction:dir,id,maneuverId:id,tMs:t,crossingEstimateMs:t},t);}
test('correct side fresh dwell qualifies independently left and right',()=>{for(const side of ['left','right']){const s=start();feed(s,side,0,240);feed(s,'forward',260,500);a.equal(cross(s,side,500).type,'directional_check_observed');}});
test('wrong side, missing, short dwell and expired checks warn',()=>{for(const [zone,dwell,t] of [['right',300,300],['forward',300,300],['left',180,180],['left',240,2500]]){const s=start();feed(s,zone,0,dwell);if(t>dwell)feed(s,'forward',dwell+20,t);a.equal(cross(s,'left',t).type,'missed_directional_check');}});
test('UNKNOWN or closure invalidates prior directional check',()=>{for(const zone of ['unknown','closed']){const s=start();feed(s,'left',0,240);feed(s,zone,260,280);feed(s,'forward',300,400);a.equal(cross(s,'left',400).type,'missed_directional_check');}});
test('stale, duplicate, future and mismatched source never credited',()=>{for(const o of [{tMs:100},{tMs:999},{source:'camera',tMs:260},{calibrated:false,tMs:260}]){const s=start();feed(s,'left',0,240);s.observe({source:'synthetic',zone:'left',tMs:260,calibrated:true,epoch:1,...o},260);a.equal(cross(s,'left',260).type,'missed_directional_check');}});
test('epoch change invalidates prior evidence',()=>{const s=start();feed(s,'left',0,240);feed(s,'forward',260,300,'synthetic',2);a.equal(cross(s,'left',300).type,'missed_directional_check');});
test('missed lane alert persists 500 ms after crossing even while already looking forward',()=>{const s=start();feed(s,'forward',0,900);cross(s,'left',900);feed(s,'forward',920,1380);a.ok(s.alert);feed(s,'forward',1400,1400);a.equal(s.alert,null);});
test('duplicate crossing produces one record; canceled maneuver creates no credit',()=>{const s=start();feed(s,'forward',0,100);a.ok(cross(s,'right',100));a.equal(cross(s,'right',100),null);a.equal(s.events.length,1);a.equal(s.crossing({type:'cancelled'},100),null);});
test('crossing estimate selects previous qualifying sample, not post-crossing sample',()=>{const s=start();feed(s,'left',0,260);const e={id:'a',maneuverId:'a',type:'crossing',direction:'left',tMs:260,crossingEstimateMs:250};a.equal(s.crossing(e,260).type,'directional_check_observed');});
test('closure and critical higher priority, fault distinguished from directional warning',()=>{const lane={direction:'left'};a.equal(selectAlert({state:'CRITICAL'},lane,true).key,'CRITICAL');a.equal(selectAlert({state:'UNKNOWN',activeWarning:'EYE_CLOSURE'},lane,false).key,'EYE_CLOSURE');a.equal(selectAlert({state:'FAULT'},lane,false).key,'FAULT');a.equal(selectAlert({state:'FORWARD'},lane,true).key,'LANE_left');});
test('sound explicit opt-in, bounded volume, debounce, mute, no repeated same tone',()=>{const p=new SoundPolicy(),warn={key:'LANE_left',severity:'warning'};a.equal(p.next(warn,0,false,1),null);a.equal(p.next(warn,0,true,1).volume,.2);a.equal(p.next(warn,2000,true,.2),null);a.equal(p.next({key:'CRITICAL',severity:'danger'},2000,true,.2).frequency,880);a.equal(p.next(warn,2200,true,.2),null);a.equal(p.next(warn,3000,true,0),null);});
test('direction mapping, vertical ambiguity, disagreement, closed, unknown',()=>{const base={headX:0,headY:.5,eyeX:0,eyeY:0};const left={...base,headX:-.15,eyeX:-.18};a.equal(directionalProxy(left,base,'away',1),'left');a.equal(directionalProxy(left,base,'away',-1),'right');a.equal(directionalProxy(left,base,'away',0),'unknown');a.equal(directionalProxy({...left,eyeY:.1},base,'away',1),'away');a.equal(directionalProxy({...left,eyeX:.18},base,'away',1),'away');a.equal(directionalProxy(left,base,'closed',1),'closed');a.equal(directionalProxy(left,base,'unknown',1),'unknown');});
test('integrated 100 crossing campaign exact labels and bounded records',()=>{const sim=new DrivingSimulator(),s=start();sim.resume(0);let t=0,seen=new Set();for(let i=0;i<100;i++){const dir=sim.lane===2?'left':'right',good=i%2===0;for(let step=0;step<20;step++){t+=20;sim.advance(t);feed(s,good?dir:'forward',t,t);}a.ok(sim.request(dir));for(let step=0;step<60;step++){t+=20;sim.advance(t);feed(s,'forward',t,t);for(const e of sim.events.filter(e=>e.type==='crossing'&&!seen.has(e.id))){seen.add(e.id);a.equal(s.crossing(e,t).type,good?'directional_check_observed':'missed_directional_check');}}}a.equal(seen.size,100);a.equal(s.events.length,100);});
test('pending maneuver check is read-only and expiry provisional; only crossing records result',()=>{const s=start();feed(s,'left',0,240);a.ok(s.check('left',240,240));a.equal(s.check('right',240,240),null);a.equal(s.events.length,0);feed(s,'forward',260,2300);a.equal(s.check('left',2300,2300),null);});
test('original vehicle mesh elevated camera sees higher world points closer and higher',()=>{
 const {viewTransform,faceCount}=require('../src/simulator_vehicle.js');
 for(const yaw of [-.2,0,.2]){const floor=viewTransform([0,0,0],yaw),roof=viewTransform([0,1.54,0],yaw);a.ok(roof[1]>floor[1]);a.ok(roof[2]<floor[2]);a.ok(roof[2]>0);}
 a.ok(faceCount>50&&faceCount<100);
});
test('100,000 seeded observations against independent directional evidence oracle',()=>{
 const s=start();let seed=491823;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 let t=0,last=null,run=0,qualified={left:null,right:null},count=0,passed=0,missed=0,zone='forward',epoch=1;
 const zones=['left','right','forward','away','closed','unknown'];
 for(let i=0;i<100000;i++){
  const gap=rng()<.005?400:20;t+=gap;if(rng()<.07)zone=zones[Math.floor(rng()*zones.length)];
  const epochChange=rng()<.002;if(epochChange)epoch++;
  if(rng()<.006){a.equal(s.observe({source:'video',zone,tMs:t,calibrated:true,epoch},t),false);last=null;qualified={left:null,right:null};}
  else{
   const expectedValid=!last||(!epochChange&&gap<=350),accepted=s.observe({source:'synthetic',zone,tMs:t,calibrated:true,epoch},t);
   a.equal(accepted,expectedValid);
   if(!accepted){last=null;qualified={left:null,right:null};}
   else{if(!last||last.zone!==zone)run=t;last={zone,t};
    if(zone==='closed'||zone==='unknown')qualified={left:null,right:null};
    else if((zone==='left'||zone==='right')&&t-run>=200)qualified[zone]=t;
   }
  }
  if(rng()<.035){const dir=rng()<.5?'left':'right',expected=Boolean(last&&last.zone!=='closed'&&last.zone!=='unknown'&&qualified[dir]!==null&&t-qualified[dir]<=2000&&t-last.t<=350);
   const result=s.crossing({type:'crossing',direction:dir,id:String(i),maneuverId:String(i),tMs:t,crossingEstimateMs:t},t);
   a.equal(result.type==='directional_check_observed',expected,'oracle mismatch '+i);
   count++;if(expected)passed++;else missed++;a.ok(s.events.length<=128);
  }
 }
 a.deepEqual({count,passed,missed,logBound:s.events.length},{count:3542,passed:513,missed:3029,logBound:128});
});

test('lane prewarning and missed crossing are distinct, higher priority escalation is immediate',()=>{
 const p=new SoundPolicy(), preview=selectAlert({state:'FORWARD'},{direction:'left',preview:true},true),
 cross=selectAlert({state:'FORWARD'},{direction:'left'},true), danger=selectAlert({state:'CRITICAL'},null,true);
 a.equal(preview.stage,'preview');a.equal(cross.stage,'crossed');
 a.equal(p.next(preview,100,true,.08).tones.length,1);
 a.equal(p.next(cross,350,true,.08).tones.length,2);
 a.equal(p.next(danger,400,true,.08).tones.length,3);
 a.equal(p.next(preview,450,true,.08),null);
 a.equal(p.next(danger,500,true,.08),null);
});
test('sound signatures bounded and distinguish urgency, no tone for paused/normal',()=>{
 const keys=['CRITICAL','EYE_CLOSURE','DISTRACTED','FAULT','POTENTIAL','LANE_left','LANE_right'];
 const patterns=keys.map(key=>soundPattern({key,stage:'active'},99));
 a.equal(new Set(patterns.map(p=>JSON.stringify(p.tones))).size,keys.length);
 for(const p of patterns){a.equal(p.volume,.2);a.ok(p.durationMs<=1000);a.ok(p.tones.every(t=>t.frequency>=250&&t.frequency<=1100&&t.durationMs>=100));}
 a.equal(soundPattern({key:'NORMAL'},.2),null);a.equal(soundPattern(pausedAlert(),.2),null);a.equal(soundPattern({key:'CRITICAL'},0),null);
});
test('flapping equal priorities debounced; pause/reset re-arms warning',()=>{
 const p=new SoundPolicy(), fault=selectAlert({state:'FAULT'},null,false), normal=selectAlert({state:'FORWARD'},null,true);
 a.ok(p.next(fault,0,true,.08));a.equal(p.next(normal,100,true,.08),null);a.equal(p.next(fault,120,true,.08),null);
 a.equal(p.next(fault,700,true,.08),null);a.ok(p.next(fault,3000,true,.08));p.reset();a.ok(p.next(fault,3020,true,.08));
});
test('bounded alert timeline logs transitions including pause, source and crossing phase, not frames',()=>{
 const log=new AlertHistory(), normal=selectAlert({state:'FORWARD'},null,true),
 preview=selectAlert({state:'FORWARD'},{direction:'right',preview:true},true), missed=selectAlert({state:'FORWARD'},{direction:'right'},true);
 a.ok(log.observe(pausedAlert(),0,'synthetic'));a.ok(log.observe(normal,1,'synthetic'));a.equal(log.observe(normal,2,'synthetic'),null);
 a.ok(log.observe(preview,3,'synthetic'));a.ok(log.observe(missed,4,'synthetic'));a.ok(log.observe(missed,4,'camera'));
 a.deepEqual(log.snapshot().map(e=>e.stage),['paused','active','preview','crossed','crossed']);
 for(let i=0;i<1000;i++)log.observe(i%2?normal:pausedAlert(),5+i,'camera');
 a.equal(log.snapshot().length,128);a.equal(log.snapshot().at(-1).id,1005);
 log.reset();a.deepEqual(log.snapshot(),[]);
});

test('commissioning is bound to the exact camera session and calibration',()=>{
 const {DirectionCommissioning}=require('../src/simulator_supervision.js');
 const c=new DirectionCommissioning(),o={source:'camera',epoch:4,calibrationId:2,calibrated:true,tMs:100,directionSuggestion:-1};
 a.equal(c.select(1,100),false);
 a.equal(c.observe(o,100),true);a.equal(c.map('left',100),'away');
 a.equal(c.suggestion,-1);a.equal(c.select(-1,100),true);a.equal(c.map('left',100),'right');
 a.equal(c.observe({...o,tMs:130},130),true);a.equal(c.map('right',130),'left');
 a.equal(c.observe({...o,tMs:160,calibrationId:3},160),true);a.equal(c.mapping,0);a.equal(c.map('right',160),'away');
 a.equal(c.select(1,160),true);a.equal(c.observe({...o,tMs:190,calibrationId:3,epoch:5},190),true);a.equal(c.mapping,0);
 a.equal(c.select(-1,190),true);a.equal(c.observe({...o,tMs:220,calibrated:false},220),false);a.equal(c.session,null);
});
test('stale or malformed commissioning observation never permits directional credit',()=>{
 const {DirectionCommissioning}=require('../src/simulator_supervision.js');
 const o={source:'video',epoch:1,calibrationId:1,calibrated:true,tMs:100};
 for(const bad of [{calibrationId:null},{epoch:-1},{source:'synthetic'},{calibrated:false},{tMs:1000}]){
  const c=new DirectionCommissioning();c.observe(o,100);c.select(1,100);a.equal(c.observe({...o,tMs:150,...bad},150),false);a.equal(c.map('left',150),'away');
 }
 const c=new DirectionCommissioning();c.observe(o,100);c.select(1,100);
 a.equal(c.map('left',451),'away');a.equal(c.select(-1,451),false);a.equal(c.observe({...o,tMs:501},501),false);a.equal(c.mapping,0);
});

test('all eight stationary offline checks execute and pass without hardware',()=>{
 const {runOfflineChecks}=require('../src/simulator_supervision.js');
 const rows=runOfflineChecks();a.equal(rows.length,8);a.ok(rows.every(r=>r.passed));a.equal(new Set(rows.map(r=>r.name)).size,8);
});
