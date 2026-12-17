/* Provisional stationary-bench policy. Direction proxy is NOT blind-spot clearance. */
(function(root){
'use strict';
const WINDOW_MS=2000,DWELL_MS=200,MAX_GAP_MS=350,MAX_WARNINGS=128;
const sources=new Set(['synthetic','camera','video']);
const zones=new Set(['left','right','forward','closed','away','unknown']);
// Bind operator-selected raw image direction to one fresh, calibrated camera or
// replay session. A new calibration never inherits previous direction credit.
class DirectionCommissioning{
 constructor(){this.reset();}
 reset(){this.session=null;this.mapping=0;this.suggestion=0;this.last=null;}
 observe(o,now){
  if(!o||!['camera','video'].includes(o.source)||o.calibrated!==true||
    !Number.isSafeInteger(o.epoch)||o.epoch<0||!Number.isSafeInteger(o.calibrationId)||o.calibrationId<=0||
    !Number.isFinite(o.tMs)||!Number.isFinite(now)||o.tMs>now+5||now-o.tMs>MAX_GAP_MS){
   this.reset();return false;
  }
  const key=o.source+':'+o.epoch+':'+o.calibrationId;
  if(this.session!==key){this.reset();this.session=key;}
  else if(this.last!==null&&(o.tMs<=this.last||o.tMs-this.last>MAX_GAP_MS)){this.reset();return false;}
  this.last=o.tMs;this.suggestion=[-1,1].includes(o.directionSuggestion)?o.directionSuggestion:0;return true;
 }
 fresh(now){return !!this.session&&Number.isFinite(now)&&this.last!==null&&now-this.last<=MAX_GAP_MS&&this.last<=now+5;}
 select(mapping,now){if(!this.fresh(now)||![-1,0,1].includes(mapping))return false;this.mapping=mapping;return true;}
 map(zone,now){if(!['left','right'].includes(zone))return zone;return !this.fresh(now)||!this.mapping?'away':this.mapping===1?zone:zone==='left'?'right':'left';}
 snapshot(){return {session:this.session,mapping:this.mapping,suggestion:this.suggestion,lastMs:this.last,groundTruth:false};}
}
class LaneSupervisor{
 constructor(){this.reset('synthetic');}
 reset(source){if(!sources.has(source))throw Error('Invalid source');this.source=source;this.last=null;this.runStart=null;this.lastCheck={left:[],right:[]};this.events=[];this.seen=new Set();this.alert=null;this.offset=null;this.recovery=null;}
 invalidate(){this.last=null;this.runStart=null;this.lastCheck={left:[],right:[]};this.recovery=null;}
 observe(o,now){
  if(!o||o.source!==this.source||!zones.has(o.zone)||!Number.isFinite(o.tMs)||!Number.isFinite(now)||o.tMs>now+5||now-o.tMs>MAX_GAP_MS||o.calibrated!==true){this.invalidate();return false;}
  if(this.last&&(o.tMs<=this.last.tMs||o.tMs-this.last.tMs>MAX_GAP_MS||o.epoch!==this.last.epoch)){this.invalidate();return false;}
  const same=this.last&&this.last.zone===o.zone;
  if(!same)this.runStart=o.tMs;
  this.last={...o};
  if(o.zone==='unknown'||o.zone==='closed'){this.lastCheck={left:[],right:[]};this.recovery=null;return true;}
  for(const side of ['left','right'])this.lastCheck[side]=this.lastCheck[side].filter(c=>o.tMs-c.tMs<=WINDOW_MS+MAX_GAP_MS).slice(-200);
  if(['left','right'].includes(o.zone)&&o.tMs-this.runStart>=DWELL_MS)this.lastCheck[o.zone].push({tMs:o.tMs,startMs:this.runStart,source:o.source,epoch:o.epoch});
  if(o.zone==='forward'&&this.alert&&o.tMs-Math.max(this.runStart,this.alert.tMs)>=500)this.alert=null;
  return true;
 }
 check(direction,t,now){
  if(!['left','right'].includes(direction)||!Number.isFinite(t)||!Number.isFinite(now))return null;
  const c=this.lastCheck[direction].findLast(c=>c.tMs<=t),fresh=!!this.last&&now-this.last.tMs<=MAX_GAP_MS&&this.last.tMs<=now+5&&this.last.zone!=='unknown'&&this.last.zone!=='closed';
  return fresh&&c&&t-c.tMs<=WINDOW_MS&&c.epoch===this.last.epoch?c:null;
 }
 crossing(e,now){
  if(!e||e.type!=='crossing'||!['left','right'].includes(e.direction)||!Number.isFinite(e.tMs)||this.seen.has(e.id))return null;
  this.seen.add(e.id);if(this.seen.size>MAX_WARNINGS)this.seen.delete(this.seen.values().next().value);
  const t=Number.isFinite(e.crossingEstimateMs)?e.crossingEstimateMs:e.tMs;
  const c=this.check(e.direction,t,now),qualified=!!c;
  const report={type:qualified?'directional_check_observed':'missed_directional_check',maneuverId:e.maneuverId,crossingId:e.id,tMs:e.tMs,crossingEstimateMs:t,direction:e.direction,perceptionSource:this.source,qualifyingCheckMs:qualified?c.tMs:null,policy:{windowMs:WINDOW_MS,dwellMs:DWELL_MS},provisional:true};
  this.events.push(report);if(this.events.length>MAX_WARNINGS)this.events.shift();
  if(!qualified)this.alert=report;
  return {...report};
 }
 snapshot(){return {source:this.source,last:this.last?{...this.last}:null,alert:this.alert?{...this.alert}:null,events:this.events.map(e=>({...e}))};}
}
const PRESENTATION={
 CRITICAL:{title:'Critical distraction',action:'Return gaze forward',severity:'danger',rank:6},
 EYE_CLOSURE:{title:'Prolonged eye closure',action:'Open eyes and return gaze forward',severity:'danger',rank:5},
 DISTRACTED:{title:'Distraction warning',action:'Return gaze forward',severity:'danger',rank:4},
 FAULT:{title:'DMS unavailable',action:'Verify camera, calibration and view of driver',severity:'fault',rank:3},
 POTENTIAL:{title:'Attention warning',action:'Return gaze forward',severity:'warning',rank:1},
 NORMAL:{title:'Monitoring',action:'Stationary prototype — no active warning',severity:'normal',rank:0},
 PAUSED:{title:'Monitoring paused',action:'Resume simulator when ready',severity:'paused',rank:0}
};
function presentation(key,stage='active'){
 if(key==='LANE_left'||key==='LANE_right'){
  const side=key==='LANE_left'?'left':'right';
  return {title:stage==='crossed'?'Missed '+side+' check':'Check '+side,action:stage==='crossed'?'Directional evidence was not verified at crossing':'Look toward the '+side+' before crossing',severity:'warning',rank:stage==='crossed'?2.5:2};
 }
 return PRESENTATION[key]||PRESENTATION.FAULT;
}
function makeAlert(key,stage,text){const info=presentation(key,stage);return {key,stage,...info,text};}
function selectAlert(result,lane,available){
 const active=result?.activeWarning,state=result?.state;
 for(const type of ['CRITICAL','EYE_CLOSURE','DISTRACTED'])if(state===type||active===type)return makeAlert(type,'active',{CRITICAL:'CRITICAL DISTRACTION',EYE_CLOSURE:'PROLONGED EYE CLOSURE',DISTRACTED:'DISTRACTION WARNING'}[type]);
 if(state==='FAULT'||!available)return makeAlert('FAULT','active','DMS UNAVAILABLE — no verified gaze');
 if(lane){const stage=lane.preview?'preview':'crossed';return makeAlert('LANE_'+lane.direction,stage,'CHECK '+lane.direction.toUpperCase()+(lane.preview?' — lane crossing ahead':' — lane crossing without verified check'));}
 if(state==='POTENTIAL')return makeAlert('POTENTIAL','active','Attention warning');
 return makeAlert('NORMAL','active','Monitoring — stationary prototype');
}
function pausedAlert(fault){return fault?makeAlert('PAUSED','clock_fault','SIMULATOR CLOCK FAULT — resume explicitly'):makeAlert('PAUSED','paused','PAUSED — monitoring inactive');}
// Distinct bounded signals; audio amplitude is not a calibrated sound pressure level.
const TONE_SEQUENCES={
 CRITICAL:[[880,135,75],[1040,135,75],[880,190,0]],
 EYE_CLOSURE:[[620,180,90],[820,180,90],[620,180,0]],
 DISTRACTED:[[740,170,100],[740,170,0]],
 FAULT:[[440,180,85],[330,180,0]],
 POTENTIAL:[[500,120,0]],
 LANE_left:[[540,160,0]], LANE_right:[[660,160,0]]
};
function soundPattern(alert,volume){
 const v=Math.max(0,Math.min(.2,Number.isFinite(volume)?volume:0));
 const base=TONE_SEQUENCES[alert?.key];if(!base||!v)return null;
 const tones=(alert.stage==='crossed'&&alert.key.startsWith('LANE_')?[[base[0][0],150,90],[base[0][0],180,0]]:base)
  .map(([frequency,durationMs,gapMs])=>({frequency,durationMs,gapMs}));
 return {frequency:tones[0].frequency,durationMs:tones.reduce((sum,n)=>sum+n.durationMs+n.gapMs,0),volume:v,tones};
}
class SoundPolicy{
 constructor(){this.reset();}
 reset(){this.lastSignature=null;this.lastRank=0;this.lastTime=-Infinity;this.lastFaultTime=-Infinity;}
 next(alert,t,enabled,volume){
  const pattern=enabled?soundPattern(alert,volume):null;
  if(!pattern){this.lastSignature=null;return null;}
  if(!Number.isFinite(t)||t<this.lastTime)return null;
  const signature=alert.key+':'+(alert.stage||'active'), rank=presentation(alert.key,alert.stage).rank;
  if(signature===this.lastSignature)return null;
  if(alert.key==='FAULT'&&t-this.lastFaultTime<3000)return null;
  if(t-this.lastTime<650&&rank<=this.lastRank)return null;
  this.lastSignature=signature;this.lastRank=rank;this.lastTime=t;if(alert.key==='FAULT')this.lastFaultTime=t;return pattern;
 }
}
// Presentation transitions only, never individual frames. The bounded log does not prove a warning was heard.
class AlertHistory{
 constructor(){this.reset();}
 reset(){this.items=[];this.serial=0;this.last=null;}
 observe(alert,simElapsedMs,source){
  if(!Number.isFinite(simElapsedMs)||simElapsedMs<0||!sources.has(source)||!alert?.key)return null;
  const signature=[source,alert.key,alert.stage,alert.text].join('|');
  if(this.last?.signature===signature)return null;
  const event={id:++this.serial,simElapsedMs,source,key:alert.key,stage:alert.stage,severity:alert.severity,text:alert.text,previousKey:this.last?.key??null};
  this.last={key:alert.key,signature};this.items.push(event);if(this.items.length>MAX_WARNINGS)this.items.shift();return {...event};
 }
 snapshot(){return this.items.map(e=>({...e}));}
}
// Small local self-check for a single demonstrator run; not a replacement for CI
// or independently labelled camera/audio validation.
function runOfflineChecks(){
 const feed=(sup,zone,from,to)=>{for(let t=from;t<=to;t+=20)sup.observe({source:'synthetic',zone,tMs:t,calibrated:true,epoch:1},t);};
 const crossing=(sup,side,t)=>sup.crossing({id:'offline-check',maneuverId:'offline-check',type:'crossing',direction:side,tMs:t},t)?.type;
 const scenario=(zone,side,interrupt=null)=>{const sup=new LaneSupervisor();feed(sup,zone,0,240);if(interrupt)feed(sup,interrupt,260,280);else feed(sup,'forward',260,280);return crossing(sup,side,280);};
 const checks=[
  ['Fresh correct-side evidence',()=>scenario('left','left')==='directional_check_observed'],
  ['Wrong-side check rejected',()=>scenario('right','left')==='missed_directional_check'],
  ['Unknown clears previous direction',()=>scenario('left','left','unknown')==='missed_directional_check'],
  ['Eye closure clears previous direction',()=>scenario('left','left','closed')==='missed_directional_check'],
  ['Expired directional check rejected',()=>{const sup=new LaneSupervisor();feed(sup,'left',0,240);feed(sup,'forward',260,2300);return crossing(sup,'left',2300)==='missed_directional_check';}],
  ['Critical alert overrides lane warning',()=>selectAlert({state:'CRITICAL'},{direction:'left'},true).key==='CRITICAL'],
  ['Paused or muted sound not scheduled',()=>soundPattern(pausedAlert(),.1)===null&&new SoundPolicy().next({key:'CRITICAL'},0,false,.1)===null],
  ['New calibration clears mapping',()=>{const c=new DirectionCommissioning(),o={source:'camera',epoch:1,calibrationId:1,calibrated:true,tMs:10};c.observe(o,10);c.select(1,10);c.observe({...o,calibrationId:2,tMs:20},20);return c.map('left',20)==='away';}]
 ];
 return checks.map(([name,run])=>{try{return {name,passed:run()===true};}catch{return {name,passed:false};}});
}
const api={DirectionCommissioning,LaneSupervisor,selectAlert,pausedAlert,presentation,soundPattern,SoundPolicy,AlertHistory,runOfflineChecks,WINDOW_MS,DWELL_MS,MAX_GAP_MS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSSupervision=api;
})(globalThis);
