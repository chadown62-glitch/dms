/* DMS prototype. Deterministic decision logic, independent of input source. */
(function(root){
'use strict';
const DEFAULTS=Object.freeze({potentialMs:2000,warningMs:3000,criticalMs:5000,closureMs:1500,maxGapMs:350,windowMs:10000,cumulativeMs:5000,recoveryMs:500});
// Experimental speed profile: scale the original 50 km/h thresholds. No vehicle speed inference from the camera.
const SPEED_POINTS=Object.freeze([[0,1.5],[30,7/6],[50,1],[90,2/3],[130,.5]].map(Object.freeze));
function speedPolicy(sample,t){
 const valid=!!sample&&Number.isFinite(sample.kmh)&&sample.kmh>=0&&sample.kmh<=350&&Number.isFinite(sample.atMs)&&sample.atMs>=0&&Number.isFinite(t)&&sample.atMs<=t&&t-sample.atMs<=500;
 if(!valid)return {kmh:null,status:'UNAVAILABLE',factor:.5};
 const v=sample.kmh;let factor=.5;
 for(let i=1;i<SPEED_POINTS.length;i++){const [a,x]=SPEED_POINTS[i-1],[b,y]=SPEED_POINTS[i];if(v<=b){factor=x+(y-x)*(v-a)/(b-a);break;}}
 return {kmh:v,status:'AVAILABLE',factor};
}
const OBS=new Set(['forward','away','closed','unknown','fault','glance']);
class Engine {
 constructor(config={}){
  this.cfg=Object.freeze({...DEFAULTS,...config}); const c=this.cfg;
  if(Object.keys(c).some(k=>!(k in DEFAULTS))||Object.values(c).some(v=>!Number.isFinite(v)||v<=0)||!(c.potentialMs<c.warningMs&&c.warningMs<c.criticalMs&&c.cumulativeMs<=c.windowMs))throw Error('Invalid rule configuration');
  this.reset();
 }
 reset(){this.speed=speedPolicy(null,0);this.episodeFactor=null;this.last=null;this.prev='unknown';this.run=0;this.intervals=[];this.recovery=0;this.latched=null;this.output={state:'UNKNOWN',reason:'Awaiting observations',awayMs:0,closureMs:0,cumulativeMs:0,activeWarning:null,...this.speedInfo()};return this.output;}
 speedInfo(){const c=this.cfg,f=this.episodeFactor??this.speed.factor;const windowFactor=this.intervals.reduce((m,i)=>Math.min(m,i[2]),this.speed.factor);return {speedKmh:this.speed.kmh,speedStatus:this.speed.status,warningMs:Math.round(c.warningMs*f),potentialMs:Math.round(c.potentialMs*f),criticalMs:Math.round(c.criticalMs*f),cumulativeLimitMs:Math.round(c.cumulativeMs*windowFactor)};}
 step(obs,t,speedSample){
  this.speed=speedPolicy(speedSample,t);
  if(!Number.isFinite(t)||t<0||(this.last!==null&&t<=this.last)){this.prev='unknown';this.run=0;this.episodeFactor=null;this.recovery=0;return this.fail('Invalid or non-monotonic timestamp','FAULT');}
  if(!OBS.has(obs))obs='unknown';
  const c=this.cfg,dt=this.last===null?0:t-this.last;
  const group=o=>o==='glance'?'away':o;
  const g=group(obs),prev=group(this.prev);
  const gap=dt>c.maxGapMs;
  if(gap||obs==='fault'||obs==='unknown'){
   this.last=t;this.prev='unknown';this.run=0;this.recovery=0;this.episodeFactor=null;
   this.intervals=this.intervals.filter(([,b])=>b>t-c.windowMs);
   return this.fail(gap?'Frame gap exceeded; continuous evidence reset':obs==='fault'?'Input fault':'Insufficient observation',obs==='fault'?'FAULT':'UNKNOWN',t);
  }
  // Only count consecutive verified observations, merging equivalent off-center labels.
  if(g==='away')this.episodeFactor=prev==='away'?Math.min(this.episodeFactor??this.speed.factor,this.speed.factor):this.speed.factor;else this.episodeFactor=null;
  if(g===prev){this.run+=dt;if(g==='away'){
   // Compact only contiguous evidence with identical historical speed limits.
   // Keep the boundary of every change in severity and every unobserved gap.
   const lastInterval=this.intervals[this.intervals.length-1];
   if(lastInterval&&lastInterval[1]===this.last&&lastInterval[2]===this.episodeFactor)lastInterval[1]=t;
   else this.intervals.push([this.last,t,this.episodeFactor]);
  }}else this.run=0;
  this.intervals=this.intervals.filter(([,b])=>b>t-c.windowMs);
  const cumulative=this.total(t);
  this.recovery=g==='forward'?(prev==='forward'?this.recovery+dt:0):0;
  const limits=this.speedInfo();
  let state,reason;
  if(g==='closed'&&this.run>=c.closureMs){state='EYE_CLOSURE';reason='Prolonged eye closure proxy';}
  else if(g==='away'&&this.run>=limits.criticalMs){state='CRITICAL';reason='Continuous off-center observation';}
  else if(g==='away'&&this.run>=limits.warningMs){state='DISTRACTED';reason='Continuous off-center observation';}
  else if(cumulative>=limits.cumulativeLimitMs&&g!=='forward'){state='DISTRACTED';reason='Cumulative off-center observation';}
  else if(g==='away'&&this.run>=limits.potentialMs){state='POTENTIAL';reason='Sustained off-center observation';}
  else if(g==='closed'){state='MONITORING';reason='Eye closure below threshold';}
  else if(obs==='glance'){state='NORMAL_GLANCE';reason='Simulated driving-related glance; context supplied';}
  else if(g==='away'){state='MONITORING';reason='Off-center observation below threshold';}
  else {state='FORWARD';reason='Forward visual proxy only';}
  const rank={DISTRACTED:1,CRITICAL:2,EYE_CLOSURE:1};
  if(rank[state]){if(!this.latched||rank[state]>=rank[this.latched.state])this.latched={state,reason};}
  if(this.recovery>=c.recoveryMs)this.latched=null;
  if(this.latched&&(!rank[state]||rank[state]<rank[this.latched.state])){state=this.latched.state;reason='Warning retained until forward recovery';}
  this.prev=obs;this.last=t;
  return this.output={state,reason,awayMs:g==='away'?this.run:0,closureMs:g==='closed'?this.run:0,cumulativeMs:cumulative,activeWarning:this.latched?.state??null,...this.speedInfo()};
 }
 total(t){return this.intervals.reduce((s,[a,b])=>s+Math.max(0,b-Math.max(a,t-this.cfg.windowMs)),0);}
 fail(reason,state='UNKNOWN',t=this.last){return this.output={state,reason,awayMs:0,closureMs:0,cumulativeMs:t===null?0:this.total(t),activeWarning:this.latched?.state??null,...this.speedInfo()};}
}
// Optional spatial observation zone for stationary bench use. Not identity recognition.
function selectDriverFace(faces,zone='all'){
 if(!Array.isArray(faces)||!faces.length)return {landmarks:null,reason:'no_face'};
 if(!['all','left','right'].includes(zone))return {landmarks:null,reason:'ambiguous_driver_zone'};
 if(zone==='all')return faces.length===1?{landmarks:faces[0],reason:null}:{landmarks:null,reason:'multiple_faces'};
 const selected=[];
 for(const face of faces){
  const pts=[face?.[234],face?.[454],face?.[10],face?.[152]];
  if(pts.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1))return {landmarks:null,reason:'ambiguous_driver_zone'};
  const lo=Math.min(...pts.map(p=>p.x)),hi=Math.max(...pts.map(p=>p.x));
  if(zone==='left'?hi<=.48:lo>=.52)selected.push(face);
  else if(!(zone==='left'?lo>=.52:hi<=.48))return {landmarks:null,reason:'ambiguous_driver_zone'};
 }
 return selected.length===1?{landmarks:selected[0],reason:null}:{landmarks:null,reason:selected.length?'multiple_faces':'driver_outside_zone'};
}
// A detected face with sane spatial landmarks is distinct from valid eye geometry.
// This does not establish identity or make an UNKNOWN observation valid.
function hasSpatialFace(lm){
 return spatialSignature(lm)!==null;
}
// Ephemeral spatial evidence, not identity recognition. Only used to
// decide whether rejected calibration samples require discarding a window.
function spatialSignature(lm){
 const p=[lm?.[234],lm?.[454],lm?.[10],lm?.[152]];
 if(p.some(v=>!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||v.x<0||v.x>1||v.y<0||v.y>1))return null;
 const x=Math.min(...p.map(v=>v.x)),X=Math.max(...p.map(v=>v.x)),y=Math.min(...p.map(v=>v.y)),Y=Math.max(...p.map(v=>v.y));
 const w=X-x,h=Y-y;
 return w>=.10&&h>=.10?{x:(x+X)/2,y:(y+Y)/2,w,h}:null;
}
function spatiallyConsistent(a,b){
 if(!a||!b||[a,b].some(s=>!['x','y','w','h'].every(k=>Number.isFinite(s[k]))||s.w<.10||s.h<.10||s.w>1||s.h>1||s.x<s.w/2||s.x>1-s.w/2||s.y<s.h/2||s.y>1-s.h/2))return false;
 return Math.abs(a.x-b.x)<=.20*Math.min(a.w,b.w)&&Math.abs(a.y-b.y)<=.20*Math.min(a.h,b.h)&&Math.min(a.w,b.w)/Math.max(a.w,b.w)>=.8&&Math.min(a.h,b.h)/Math.max(a.h,b.h)>=.8;
}
// Full-frame downscale only; no crop or change in spatial driver zone.
function inferenceInputSize(w,h,profile='native'){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<=0||h<=0||!['native','480','360'].includes(profile))throw Error('Invalid inference input dimensions or profile');
 const limit=profile==='native'?Math.max(w,h):Number(profile);
 const scale=Math.min(1,limit/Math.max(w,h));
 return {width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))};
}
// All geometry in pixel-equivalent coordinates; ratios are calibrated proxies, not physical gaze angles.
function features(lm,w,h){
 if(!Array.isArray(lm)||lm.length<478||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
 // Separate eyelid geometry from iris evidence. An iris can be unreliable
 // during bilateral closure; never manufacture a gaze coordinate.
 const ids=[33,133,159,145,362,263,386,374,1,234,454,10,152];
 const pointOK=i=>!!lm[i]&&Number.isFinite(lm[i].x)&&Number.isFinite(lm[i].y)&&lm[i].x>=0&&lm[i].x<=1&&lm[i].y>=0&&lm[i].y<=1;
 if(ids.some(i=>!pointOK(i)))return null;
 const p=i=>({x:lm[i].x*w,y:lm[i].y*h}),sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),dot=(a,b)=>a.x*b.x+a.y*b.y, norm=a=>Math.hypot(a.x,a.y),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const l=p(234),r=p(454),top=p(10),bottom=p(152),nose=p(1),axis=sub(r,l),fw=norm(axis);if(fw<w*.10)return null;
 const ux={x:axis.x/fw,y:axis.y/fw},uy={x:-ux.y,y:ux.x};const fh=dot(sub(bottom,top),uy);if(fh<h*.10||fh/fw<.45||fh/fw>2.5)return null;
 function eye(a,b,u,d,i){const A=p(a),B=p(b),U=p(u),D=p(d),v=sub(B,A),ew=norm(v);if(ew<fw*.09)return null;const ex={x:v.x/ew,y:v.y/ew},ey={x:-ex.y,y:ex.x},op=dot(sub(D,U),ey)/ew;if(op<0||op>.65)return null;
  if(!pointOK(i))return {open:op,irisOK:false};
  const I=p(i),x=dot(sub(I,mid(A,B)),ex)/ew,y=dot(sub(I,mid(U,D)),ey)/ew;
  return {open:op,x,y,irisOK:Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=.75&&Math.abs(y)<=.5};}
 const a=eye(33,133,159,145,468),b=eye(362,263,386,374,473);if(!a||!b)return null;
 const lids={headX:dot(sub(nose,mid(l,r)),ux)/fw,headY:dot(sub(nose,top),uy)/fh,openA:a.open,openB:b.open};
 if(!validLids(lids))return null;
 if(!a.irisOK||!b.irisOK){
  // Absolute aperture guard is additional to the calibrated relative
  // closure threshold. Neither an open eye nor unilateral occlusion qualifies.
  return a.open<.11&&b.open<.11?{...lids,lidOnly:true}:null;
 }
 const geometry={headX:lids.headX,headY:lids.headY,eyeX:(a.x+b.x)/2,eyeY:(a.y+b.y)/2,openA:a.open,openB:b.open,eyeDiff:Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))};
 return valid(geometry)?geometry:null;
}
const validLids=f=>!!f&&['headX','headY','openA','openB'].every(k=>Number.isFinite(f[k]))&&Math.abs(f.headX)<=.75&&f.headY>=0&&f.headY<=1&&f.openA>=0&&f.openA<=0.65&&f.openB>=0&&f.openB<=0.65;
const lidOnlyValid=f=>f?.lidOnly===true&&validLids(f)&&f.openA<.11&&f.openB<.11&&!('eyeX' in f)&&!('eyeY' in f)&&!('eyeDiff' in f);
const KEYS=['headX','headY','eyeX','eyeY','openA','openB','eyeDiff'];
const valid=f=>!!f&&KEYS.every(k=>Number.isFinite(f[k]))&&Math.abs(f.headX)<=.75&&f.headY>=0&&f.headY<=1&&Math.abs(f.eyeX)<=.75&&Math.abs(f.eyeY)<=.5&&f.openA>=0&&f.openA<=.65&&f.openB>=0&&f.openB<=.65&&f.eyeDiff>=0&&f.eyeDiff<=1.5;
function calibrate(samples){
 if(!Array.isArray(samples)||samples.length<20||samples.some(f=>!valid(f)||f.openA<.11||f.openB<.11||f.eyeDiff>.15))return null;
 const base={};for(const k of KEYS){const v=samples.map(f=>f[k]).sort((a,b)=>a-b);base[k]=v[Math.floor(v.length/2)];if(k.startsWith('head')||k.startsWith('eye')){if(v[v.length-1]-v[0]>.07)return null;}}
 return base;
}

// Calibration commissioning only. The strict final calibrate() acceptance stays unchanged.
// Short rejected observations add neither samples nor valid duration. A long interruption
// or insufficient quality starts a new window. Never calibrate across a stream fault.
class CalibrationWindow {
 constructor(){this.counts={accepted:0,blinkOrOcclusion:0,invalidGeometry:0,eyeAlignment:0,unstable:0,noFace:0,multipleFaces:0,spatialBreaks:0,briefGeometryRejects:0,resets:0};this.reset();}
 reset(){this.items=[];this.validMs=0;this.last=null;this.lastGood=null;this.previousGood=false;this.rejected=0;this.started=null;this.low={};this.high={};this.spatialAnchor=null;}
 restart(){this.counts.resets++;this.reset();}
 snapshot(){return {validSamples:this.items.length,validMs:Math.round(this.validMs),windowRejected:this.rejected,...this.counts};}
 update(f,t,faceCount=1,spatial=null){
  if(!Number.isFinite(t)||t<0||(this.last!==null&&(t<=this.last||t-this.last>DEFAULTS.maxGapMs)))this.restart();
  if(!Number.isFinite(t)||t<0)return {reason:'Invalid calibration timestamp',base:null};
  if(this.started!==null&&t-this.started>10000)this.restart();
  this.last=t;
  // Compare to last accepted geometry, never chain a series of invalid frames.
  const consistent=spatiallyConsistent(this.spatialAnchor,spatial);
  if(faceCount===1&&this.spatialAnchor&&!consistent){this.counts.spatialBreaks++;this.restart();this.last=t;}
  let kind=null,reason='';
  if(faceCount!==1){kind=faceCount>1?'multipleFaces':'noFace';reason=faceCount>1?'Multiple faces in monitoring area; select an unambiguous driver zone':'Exactly one visible face required';}
  else if(lidOnlyValid(f)){kind='blinkOrOcclusion';reason='Bilateral eyelid closure; iris unavailable';}
  else if(!valid(f)){kind='invalidGeometry';reason='Facial geometry not reliable';}
  else if(f.openA<.11||f.openB<.11){kind='blinkOrOcclusion';reason='Eyes not sufficiently open or visible (blink, glasses or angle)';}
  else if(f.eyeDiff>.15){kind='eyeAlignment';reason='Eye alignment inconsistent; face the camera';}
  const keys=['headX','headY','eyeX','eyeY'];
  if(!kind&&this.items.length&&keys.some(k=>Math.max(this.high[k],f[k])-Math.min(this.low[k],f[k])>.07)){kind='unstable';reason='Unstable head or eye geometry';}
  if(kind){
   this.counts[kind]++;this.rejected++;this.previousGood=false;
   // A short geometry-only rejection can preserve accepted samples only
   // while spatial evidence stays consistent. No invalid frame or time is credited.
   const briefGeometry=kind==='invalidGeometry'&&consistent&&this.lastGood!==null&&t-this.lastGood<=DEFAULTS.maxGapMs;
   if(briefGeometry)this.counts.briefGeometryRejects++;
   if(kind==='noFace'||kind==='multipleFaces'||(kind==='invalidGeometry'&&!briefGeometry)||(this.lastGood!==null&&t-this.lastGood>DEFAULTS.maxGapMs)){if(this.items.length||this.started!==null)this.restart();else{this.rejected=0;this.previousGood=false;}this.last=t;}
   return {reason,base:null};
  }
  if(this.lastGood!==null&&t-this.lastGood>DEFAULTS.maxGapMs){this.restart();this.last=t;}
  if(this.started===null)this.started=t;
  if(this.previousGood&&this.lastGood!==null)this.validMs+=t-this.lastGood;
  this.previousGood=true;this.lastGood=t;this.spatialAnchor=spatial?{...spatial}:null;
  for(const k of keys){this.low[k]=this.items.length?Math.min(this.low[k],f[k]):f[k];this.high[k]=this.items.length?Math.max(this.high[k],f[k]):f[k];}
  this.items.push({...f});this.counts.accepted++;
  // Do not cherry-pick a small fraction of a bad observation window.
  if(this.items.length+this.rejected>=20&&this.rejected/(this.items.length+this.rejected)>.25){this.restart();return {reason:'Too many rejected observations; restarting',base:null};}
  if(this.items.length>=20&&this.validMs>=2000){
   const base=calibrate(this.items);
   if(base)return {reason:null,base};
   this.restart();return {reason:'Final stability check failed; restarting',base:null};
  }
  return {reason:null,base:null};
 }
}

function classify(f,base){
 if(!valid(base)||base.openA<.11||base.openB<.11)return 'unknown';
 if(lidOnlyValid(f))return f.openA<base.openA*.43&&f.openB<base.openB*.43?'closed':'unknown';
 if(!valid(f))return 'unknown';
 if(f.openA<base.openA*.43&&f.openB<base.openB*.43)return 'closed';
 if(f.openA<base.openA*.55||f.openB<base.openB*.55||f.eyeDiff>.17)return 'unknown';
 const d=k=>Math.abs(f[k]-base[k]);
 if(d('headX')>.10||d('headY')>.075||d('eyeX')>.15||d('eyeY')>.065)return 'away';
 if(d('headX')>.075||d('headY')>.055||d('eyeX')>.11||d('eyeY')>.05)return 'unknown';
 return 'forward';
}

function directionalProxy(f,base,obs,orientation){
 if(obs==='forward'||obs==='closed')return obs;
 if(obs!=='away'||!f||!base||![1,-1].includes(orientation))return 'unknown';
 const [hx,ex,hy,ey]=['headX','eyeX','headY','eyeY'].map(k=>f[k]-base[k]);
 if(![hx,ex,hy,ey].every(Number.isFinite)||Math.abs(hy)>.075||Math.abs(ey)>.065)return 'away';
 const head=Math.abs(hx)>.10?Math.sign(hx):0,eye=Math.abs(ex)>.15?Math.sign(ex):0;
 if((head&&eye&&head!==eye)||(!head&&!eye))return 'away';
 // Raw camera x must be mapped by a stationary left/right commissioning check.
 return (head||eye)*orientation<0?'left':'right';
}

function observationReason(f,base,faceCount,obs){
 if(faceCount===0)return 'no_face';
 if(faceCount!==1)return 'multiple_faces';
 if(lidOnlyValid(f))return !valid(base)||base.openA<.11||base.openB<.11?'calibration_required':obs==='closed'?'both_eyes_closed':'eye_visibility';
 if(!valid(f))return 'invalid_geometry';
 if(!valid(base)||base.openA<.11||base.openB<.11)return 'calibration_required';
 if(obs==='closed')return 'both_eyes_closed';
 if(obs==='unknown'){
  if(f.openA<base.openA*.55||f.openB<base.openB*.55)return 'eye_visibility';
  if(f.eyeDiff>.17)return 'eye_disagreement';
  return 'ambiguous_gaze';
 }
 return obs==='away'?'off_center':'forward';
}
// Diagnostic-only breakdown of the original uncertainty categories. No thresholds
// are relaxed; the decision and continuity engines never consume these details.
function observationDetail(f,base,reason){
 if(reason==='eye_visibility'){
  if(lidOnlyValid(f))return 'lid_only_not_confirmed';
  if(!valid(f)||!valid(base))return 'geometry_unavailable';
  const a=f.openA<base.openA*.55,b=f.openB<base.openB*.55;
  return a&&b?'both_apertures_low':a?'aperture_a_low':b?'aperture_b_low':'eye_visibility_other';
 }
 if(reason==='ambiguous_gaze'&&valid(f)&&valid(base)){
  const axes=[['head_x_transition','headX',.075],['head_y_transition','headY',.055],['eye_x_transition','eyeX',.11],['eye_y_transition','eyeY',.05]].filter(([,k,limit])=>Math.abs(f[k]-base[k])>limit).map(([name])=>name);
  return axes.length===1?axes[0]:axes.length>1?'multiple_transition_axes':'gaze_transition_other';
 }
 return reason;
}
// Short self-directed bench samples. Instructed targets are not independently
// verified labels, and these observations cannot affect warning decisions.
const TRIAL_TARGETS=['forward','left','right','down','closed'];
const TRIAL_ZONES=['forward','left','right','away','closed','unknown'];
class GuidedObservationTrial {
 constructor(){this.active=null;this.records=[];}
 start(target,calibrationId=null){
  if(this.active||!TRIAL_TARGETS.includes(target))return false;
  this.active={target,calibrationId,first:null,last:null,previous:null,durationsMs:{},reasonDurationMs:{},observedMs:0};
  return true;
 }
 finish(status,reason=null){
  if(!this.active)return false;
  const a=this.active;
  this.records.push({target:a.target,calibrationId:a.calibrationId,status,reason,observedMs:a.observedMs,durationsMs:{...a.durationsMs},reasonDurationMs:{...a.reasonDurationMs}});
  this.records=this.records.slice(-12);this.active=null;return true;
 }
 cancel(reason='operator_cancelled'){return this.finish('aborted',reason);}
 record(t,rawZone,detail,calibrated){
  const a=this.active;if(!a)return false;
  if(!calibrated)return this.cancel('calibration_invalid');
  if(!Number.isFinite(t)||t<0||(a.last!==null&&(t<=a.last||t-a.last>DEFAULTS.maxGapMs)))return this.cancel('frame_discontinuity');
  const zone=TRIAL_ZONES.includes(rawZone)?rawZone:'unknown';
  const why=typeof detail==='string'&&/^[a-z_]{1,60}$/.test(detail)?detail:'unspecified';
  if(a.first===null)a.first=t;
  if(a.last!==null){
   const dt=Math.max(0,Math.min(t,a.first+4000)-Math.max(a.last,a.first+1000));
   if(dt){const p=a.previous;a.durationsMs[p.zone]=(a.durationsMs[p.zone]||0)+dt;a.reasonDurationMs[p.detail]=(a.reasonDurationMs[p.detail]||0)+dt;a.observedMs+=dt;}
  }
  a.last=t;a.previous={zone,detail:why};
  if(t-a.first>=4000)this.finish('completed');
  return true;
 }
 snapshot(){const a=this.active;return {schema:'guided-observation-1',groundTruth:false,orientation:'raw camera image direction, not mapped driver direction',settlingMs:1000,sampleMs:3000,active:a?{target:a.target,calibrationId:a.calibrationId,elapsedMs:a.first===null?0:a.last-a.first,observedMs:a.observedMs}:null,records:this.records.map(r=>({...r,durationsMs:{...r.durationsMs},reasonDurationMs:{...r.reasonDurationMs}}))};}
}
// Only a candidate image orientation, based on self-reported stationary samples.
// No automatic mapping or independent accuracy claim.
function suggestDirectionMapping(records,calibrationId){
 if(!Array.isArray(records)||!Number.isSafeInteger(calibrationId)||calibrationId<=0)return 0;
 const dominant=target=>{
  const r=records.findLast(x=>x.target===target&&x.calibrationId===calibrationId);
  if(!r||r.status!=='completed'||r.observedMs!==3000)return null;
  const d=r.durationsMs||{},total=Object.values(d).reduce((a,b)=>a+b,0);
  if(total!==3000||Object.values(d).some(x=>!Number.isFinite(x)||x<0))return null;
  return d.left>=2400?'left':d.right>=2400?'right':null;
 };
 const l=dominant('left'),r=dominant('right');
 return !l||!r||l===r?0:l==='left'?1:-1;
}
class ObservationMetrics {
 constructor(){this.frames=0;this.reasons={};this.observations={};this.durationMs={};this.reasonDurationMs={};this.qualityDetails={};this.detailDurationMs={};this.calibratedMs=0;this.calibratedUnknownMs=0;this.uncalibratedMs=0;this.interruptions={};this.unobservedGapMs=0;this.last=null;this.previous=null;}
 record(t,obs,reason,calibrated=false,detail=reason){
  if(!Number.isFinite(t)||t<0||(this.last!==null&&t<=this.last))return false;
  this.frames++;this.reasons[reason]=(this.reasons[reason]||0)+1;this.observations[obs]=(this.observations[obs]||0)+1;this.qualityDetails[detail]=(this.qualityDetails[detail]||0)+1;
  if(this.last!==null){const dt=t-this.last;if(dt>DEFAULTS.maxGapMs||this.previous===null)this.unobservedGapMs+=dt;else{const p=this.previous;this.durationMs[p.obs]=(this.durationMs[p.obs]||0)+dt;this.reasonDurationMs[p.reason]=(this.reasonDurationMs[p.reason]||0)+dt;this.detailDurationMs[p.detail]=(this.detailDurationMs[p.detail]||0)+dt;if(p.calibrated){this.calibratedMs+=dt;if(p.obs==='unknown')this.calibratedUnknownMs+=dt;}else this.uncalibratedMs+=dt;}}
  this.last=t;this.previous={obs,reason,detail,calibrated:calibrated===true};return true;
 }
 interrupt(reason='unspecified'){this.previous=null;this.note(reason);}
 note(reason='unspecified'){this.interruptions[reason]=(this.interruptions[reason]||0)+1;}
 snapshot(){return {frames:this.frames,reasons:{...this.reasons},observations:{...this.observations},durationMs:{...this.durationMs},reasonDurationMs:{...this.reasonDurationMs},qualityDetails:{...this.qualityDetails},detailDurationMs:{...this.detailDurationMs},calibratedMs:this.calibratedMs,calibratedUnknownMs:this.calibratedUnknownMs,calibratedUnknownFraction:this.calibratedMs?this.calibratedUnknownMs/this.calibratedMs:null,uncalibratedMs:this.uncalibratedMs,interruptions:{...this.interruptions},unobservedGapMs:this.unobservedGapMs,clock:'effective video presentation time',groundTruth:false};}
}


// A synchronous inference can block the watchdog itself. Reject the result
// before it reaches calibration or decision logic if processing is too old.
function processingFresh(elapsedMs){
 return Number.isFinite(elapsedMs)&&elapsedMs>=0&&elapsedMs<=DEFAULTS.maxGapMs;
}
class PipelineMetrics {
 constructor(source,capacity=1000){
  if(!['camera','video'].includes(source)||!Number.isSafeInteger(capacity)||capacity<1||capacity>10000)throw Error('Invalid pipeline metrics configuration');
  this.source=source;this.capacity=capacity;this.frames=0;this.rejected=0;this.first=null;this.last=null;this.samples=[];this.presentationCounter=null;this.presentationIntervals=0;this.presentationSkipped=0;this.presentationDiscontinuities=0;
 }
 record(t,inferenceMs,callbackToDecisionMs,presentedFrames=null){
  if(![t,inferenceMs,callbackToDecisionMs].every(Number.isFinite)||t<0||inferenceMs<0||callbackToDecisionMs<inferenceMs||(this.last!==null&&t<this.last)){this.rejected++;return false;}
  if(this.first===null)this.first=t;
  this.last=t;this.samples[this.frames%this.capacity]=[inferenceMs,callbackToDecisionMs,callbackToDecisionMs-inferenceMs];this.frames++;
  // Count skipped compositor presentations, not sensor frames. Missing or
  // non-increasing counters break the measurable interval; no extrapolation.
  const validCounter=Number.isSafeInteger(presentedFrames)&&presentedFrames>=0;
  if(this.presentationCounter!==null){
   if(validCounter&&presentedFrames>this.presentationCounter){this.presentationIntervals++;this.presentationSkipped+=presentedFrames-this.presentationCounter-1;}
   else this.presentationDiscontinuities++;
  }
  this.presentationCounter=validCounter?presentedFrames:null;return true;
 }
 snapshot(){
  const stats=i=>{const x=this.samples.map(v=>v[i]).sort((a,b)=>a-b);if(!x.length)return null;const p=q=>x[Math.max(0,Math.ceil(q*x.length)-1)];return {p50Ms:p(.5),p95Ms:p(.95),maxMs:x[x.length-1]};};
  const elapsedMs=this.first===null?0:this.last-this.first;
  return {source:this.source,processedFrames:this.frames,rejectedMeasurements:this.rejected,elapsedMs,averageProcessedFps:elapsedMs>0?(this.frames-1)*1000/elapsedMs:null,latencySampleCount:this.samples.length,latencyWindowCapacity:this.capacity,inference:stats(0),callbackToDecision:stats(1),otherProcessing:stats(2),presentationIntervals:this.presentationIntervals,skippedPresentations:this.presentationIntervals?this.presentationSkipped:null,presentationDiscontinuities:this.presentationDiscontinuities,presentationSkipFraction:this.presentationIntervals?this.presentationSkipped/(this.presentationIntervals+this.presentationSkipped):null,captureToResultMs:null,clock:'performance.now() monotonic browser clock',limitations:'Callback-to-decision excludes camera exposure, transfer before callback, and display paint. Not capture-to-result latency. Presentation counters measure browser presentations skipped between evaluated frames, not physical sensor loss.'};
 }
}


// Preserve reference for a bounded geometry-only dropout while a unique spatial
// face remains detected. True face loss/ambiguity retains the original 350 ms limit.
// No missing interval is credited to the decision engine.
class FaceContinuity {
 constructor(){this.missingSince=null;this.missingFaceSince=null;this.invalidated=false;this.lastSpatial=null;this.reason=null;}
 update(t,hasGeometry,hasUniqueFace=hasGeometry,spatial=null){
  this.reason=null;
  // Geometry is usable only with a unique spatial face. Conflicting flags
  // cannot reset continuity or repeatedly re-arm invalidation.
  hasGeometry=!!hasGeometry&&!!hasUniqueFace;
  if(!hasUniqueFace&&this.missingFaceSince===null)this.missingFaceSince=t;
  const faceExpired=this.missingFaceSince!==null&&t-this.missingFaceSince>=DEFAULTS.maxGapMs;
  // A short disappearance does not prove continuity. If a valid spatial
  // signature existed before loss, reject a discontinuous reappearance.
  // Continuous motion remains unrestricted; this is not identity recognition.
  // A geometry-only dropout can conceal a replacement even if the detector
  // continuously reports one spatial face. Check its first usable return too.
  const interrupted=this.missingFaceSince!==null||(hasGeometry&&this.missingSince!==null);
  const spatialBreak=hasUniqueFace&&interrupted&&this.lastSpatial!==null&&!spatiallyConsistent(this.lastSpatial,spatial);
  if(hasUniqueFace)this.missingFaceSince=null;
  if(!hasGeometry&&this.missingSince===null)this.missingSince=t;
  const geometryExpired=this.missingSince!==null&&t-this.missingSince>=1000;
  const expired=!this.invalidated&&(faceExpired||geometryExpired||spatialBreak);
  if(expired)this.reason=spatialBreak?'face_discontinuity':'prolonged_face_loss';
  if(hasGeometry){this.missingSince=null;this.invalidated=false;this.lastSpatial=spatial?{...spatial}:null;return expired;}
  if(expired)this.invalidated=true;
  return expired;
 }
}


const scenarios=[
 {name:'Forward',steps:[['forward',6000]],expect:'FORWARD'},
 {name:'Brief mirror glance (simulated context)',steps:[['forward',1000],['glance',1000],['forward',1000]],expect:'FORWARD'},
 {name:'Sustained off-center gaze',steps:[['forward',1000],['away',3500]],expect:'DISTRACTED'},
 {name:'Prolonged off-center gaze',steps:[['forward',1000],['away',5500]],expect:'CRITICAL'},
 {name:'Repeated short glances',steps:[['away',1900],['forward',700],['away',1900],['forward',700],['away',1900]],expect:'DISTRACTED'},
 {name:'Brief blink',steps:[['forward',1000],['closed',200],['forward',1000]],expect:'FORWARD'},
 {name:'Prolonged eye closure',steps:[['forward',1000],['closed',1800]],expect:'EYE_CLOSURE'},
 {name:'Face lost during warning',steps:[['away',3500],['unknown',1000]],expect:'UNKNOWN'},
 {name:'Camera failure',steps:[['forward',1000],['fault',1000]],expect:'FAULT'},
 {name:'Warning recovery',steps:[['away',3500],['forward',1000]],expect:'FORWARD'},
 {name:'Low speed: 30 km/h, 3 seconds away',steps:[['away',3100,30]],expect:'POTENTIAL'},
 {name:'High speed: 130 km/h, 2 seconds away',steps:[['away',2100,130]],expect:'DISTRACTED'},
 {name:'Acceleration during distraction: 30 to 130 km/h',steps:[['away',2000,30],['away',100,130]],expect:'DISTRACTED'},
 {name:'Deceleration cannot relax ongoing distraction',steps:[['away',1000,130],['away',600,30]],expect:'DISTRACTED'},
 {name:'Missing speed: strict fallback',steps:[['away',1600,null]],expect:'DISTRACTED'}
];
const api={Engine,DEFAULTS,SPEED_POINTS,speedPolicy,selectDriverFace,hasSpatialFace,spatialSignature,spatiallyConsistent,inferenceInputSize,features,calibrate,CalibrationWindow,classify,directionalProxy,observationReason,observationDetail,GuidedObservationTrial,suggestDirectionMapping,ObservationMetrics,processingFresh,PipelineMetrics,FaceContinuity,scenarios};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMS=api;
})(globalThis);
