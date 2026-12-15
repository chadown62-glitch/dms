/* Stationary simulator only. No vehicle actuation or driver-safety judgement. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ROAD_PERIOD_M=1200, MAX_EVENTS=128, MAX_STEP_MS=100;
class DrivingSimulator {
 constructor(){this.session=0;this.reset();}
 reset(){this.session++;this.time=null;this.elapsedMs=0;this.x=0;this.lane=1;this.speed=50;this.distance=0;this.intent=null;this.indicator=null;this.maneuver=null;this.events=[];this.serial=0;this.paused=true;this.fault=null;return this.snapshot();}
 emit(type,detail={}){const event={source:'simulated_vehicle',session:this.session,id:this.session+':'+(++this.serial),tMs:this.time,simElapsedMs:this.elapsedMs,type,...detail};this.events.push(event);if(this.events.length>MAX_EVENTS)this.events.shift();return event;}
 setIndicator(direction){if(direction!==null&&!['left','right'].includes(direction))throw Error('Invalid indicator');this.indicator=direction;return this.snapshot();}
 resume(t){if(!Number.isFinite(t)||t<0||(this.time!==null&&t<this.time))return false;this.time=t;this.paused=false;this.fault=null;return true;}
 pause(){if(this.maneuver){this.emit('aborted',{maneuverId:this.maneuver.id,direction:this.maneuver.direction,crossed:this.maneuver.crossed,reason:'pause'});this.x=this.lane-1;this.maneuver=null;}this.paused=true;this.intent=null;this.indicator=null;return this.snapshot();}
 request(direction){if(!['left','right'].includes(direction))throw Error('Invalid maneuver direction');if(this.paused||this.maneuver||this.speed<=0)return false;const target=this.lane+(direction==='left'?-1:1);if(target<0||target>2){this.emit('boundary_attempt',{direction,lane:this.lane});return false;}this.intent=direction;this.indicator=direction;const event=this.emit('intent',{direction,fromLane:this.lane,toLane:target});this.maneuver={id:event.id,direction,from:this.lane,to:target,progress:0,crossed:false};return true;}
 cancel(){const m=this.maneuver;if(!m||m.crossed)return false;this.emit('cancelled',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to});this.maneuver=null;this.intent=null;this.indicator=null;this.x=this.lane-1;return true;}
 advance(t,{accelerate=false,brake=false}={}){
  if(this.paused)return this.snapshot();
  if(!Number.isFinite(t)||t<0||this.time===null||t<this.time){this.fault='invalid_clock';this.pause();return this.snapshot();}
  const dt=t-this.time;if(dt>MAX_STEP_MS){this.fault='stale_clock';this.pause();return this.snapshot();}if(!dt)return this.snapshot();
  const prior=this.time;this.time=t;this.elapsedMs+=dt;
  const oldSpeed=this.speed;this.speed=clamp(this.speed+(brake?-25:accelerate?12:0)*dt/1000,0,130);
  this.distance=(this.distance+(oldSpeed+this.speed)/2/3.6*dt/1000)%ROAD_PERIOD_M;
  const m=this.maneuver;if(m&&this.speed>0){const prev=m.progress;m.progress=Math.min(1,m.progress+dt/1200);
   const p=m.progress*m.progress*(3-2*m.progress);this.x=m.from-1+(m.to-m.from)*p;
   if(!m.crossed&&m.progress>=.5){m.crossed=true;this.lane=m.to;this.emit('crossing',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to,crossingEstimateMs:prior+(.5-prev)*1200});}
   if(m.progress>=1){this.x=m.to-1;this.emit('completed',{maneuverId:m.id,direction:m.direction,lane:this.lane});this.maneuver=null;this.intent=null;this.indicator=null;}
  }
  return this.snapshot();
 }
 snapshot(){return {source:'simulated_vehicle',clock:'monotonic performance clock',session:this.session,tMs:this.time,simElapsedMs:this.elapsedMs,paused:this.paused,fault:this.fault,lane:this.lane,x:this.x,speedKmh:this.speed,roadPhaseM:this.distance,indicator:this.indicator,intent:this.intent,maneuver:this.maneuver?{...this.maneuver}:null,events:this.events.map(e=>({...e}))};}
}
const api={DrivingSimulator,ROAD_PERIOD_M,MAX_EVENTS,MAX_STEP_MS};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSSimulator=api;
})(globalThis);
