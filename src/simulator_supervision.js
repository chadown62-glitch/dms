/* Provisional stationary-bench policy. Direction proxy is NOT blind-spot clearance. */
(function(root){
'use strict';
const WINDOW_MS=2000,DWELL_MS=200,MAX_GAP_MS=350,MAX_WARNINGS=128;
const sources=new Set(['synthetic','camera','video']);
const zones=new Set(['left','right','forward','closed','away','unknown']);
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
function selectAlert(result,lane,available){
 const active=result?.activeWarning,state=result?.state;
 for(const type of ['CRITICAL','EYE_CLOSURE','DISTRACTED'])if(state===type||active===type)return {severity:'danger',key:type,text:{CRITICAL:'CRITICAL DISTRACTION',EYE_CLOSURE:'PROLONGED EYE CLOSURE',DISTRACTED:'DISTRACTION WARNING'}[type]};
 if(state==='FAULT'||!available)return {severity:'fault',key:'FAULT',text:'DMS UNAVAILABLE — no verified gaze'};
 if(lane)return {severity:'warning',key:'LANE_'+lane.direction,text:'CHECK '+lane.direction.toUpperCase()+' — lane crossing without verified check'};
 if(state==='POTENTIAL')return {severity:'warning',key:'POTENTIAL',text:'Attention warning'};
 return {severity:'normal',key:'NORMAL',text:'Monitoring — stationary prototype'};
}
class SoundPolicy{
 constructor(){this.lastKey=null;this.lastTime=-Infinity;}
 next(alert,t,enabled,volume){const v=Math.max(0,Math.min(.2,Number.isFinite(volume)?volume:0));if(!enabled||v===0||alert.key==='NORMAL'){this.lastKey=null;return null;}if(alert.key===this.lastKey||t-this.lastTime<650)return null;this.lastKey=alert.key;this.lastTime=t;return {frequency:alert.severity==='danger'?880:alert.severity==='fault'?440:alert.key==='LANE_right'?660:540,durationMs:160,volume:v};}
}
const api={LaneSupervisor,selectAlert,SoundPolicy,WINDOW_MS,DWELL_MS,MAX_GAP_MS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSSupervision=api;
})(globalThis);
