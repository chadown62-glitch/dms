/* Stationary simulator only. No vehicle actuation or driver-safety judgement. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ROAD_PERIOD_M=1200, MAX_EVENTS=128, MAX_STEP_MS=100;
const MAX_SPEED_KMH=400, AIRCRAFT_CINEMATIC_MS=6200;
const clamp01=v=>clamp(v,0,1);
function laneChangeDuration(speed){return 1200+800*clamp01((speed-50)/(MAX_SPEED_KMH-50));}
class DrivingSimulator {
 constructor(){this.session=0;this.reset();}
 reset(){this.session++;this.time=null;this.elapsedMs=0;this.x=0;this.lane=1;this.speed=50;this.distance=0;this.intent=null;this.indicator=null;this.maneuver=null;this.aircraftPass=null;this.aircraftPassPlayed=false;this.events=[];this.serial=0;this.paused=true;this.fault=null;return this.snapshot();}
 emit(type,detail={}){const event={source:'simulated_vehicle',session:this.session,id:this.session+':'+(++this.serial),tMs:this.time,simElapsedMs:this.elapsedMs,type,...detail};this.events.push(event);if(this.events.length>MAX_EVENTS)this.events.shift();return event;}
 setIndicator(direction){if(direction!==null&&!['left','right'].includes(direction))throw Error('Invalid indicator');this.indicator=direction;return this.snapshot();}
 resume(t){if(!Number.isFinite(t)||t<0||(this.time!==null&&t<this.time))return false;this.time=t;this.paused=false;this.fault=null;return true;}
 pause(){if(this.maneuver){this.emit('aborted',{maneuverId:this.maneuver.id,direction:this.maneuver.direction,crossed:this.maneuver.crossed,reason:'pause'});this.x=this.lane-1;this.maneuver=null;}this.paused=true;this.intent=null;this.indicator=null;return this.snapshot();}
 request(direction){if(!['left','right'].includes(direction))throw Error('Invalid maneuver direction');if(this.paused||this.maneuver||this.speed<=0)return false;const target=this.lane+(direction==='left'?-1:1);if(target<0||target>2){this.emit('boundary_attempt',{direction,lane:this.lane});return false;}this.intent=direction;this.indicator=direction;const event=this.emit('intent',{direction,fromLane:this.lane,toLane:target});this.maneuver={id:event.id,direction,from:this.lane,to:target,progress:0,crossed:false,durationMs:laneChangeDuration(this.speed),speedAtStartKmh:this.speed};return true;}
 cancel(){const m=this.maneuver;if(!m||m.crossed)return false;this.emit('cancelled',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to});this.maneuver=null;this.intent=null;this.indicator=null;this.x=this.lane-1;return true;}
 advance(t,{accelerate=false,brake=false}={}){
  if(this.paused)return this.snapshot();
  if(!Number.isFinite(t)||t<0||this.time===null||t<this.time){this.fault='invalid_clock';this.pause();return this.snapshot();}
  const dt=t-this.time;if(dt>MAX_STEP_MS){this.fault='stale_clock';this.pause();return this.snapshot();}if(!dt)return this.snapshot();
  const prior=this.time;this.time=t;this.elapsedMs+=dt;
  const oldSpeed=this.speed,ratio=oldSpeed/MAX_SPEED_KMH;
  // Smooth power delivery, aerodynamic drag and high performance braking.
  // Inputs are virtual keyboard controls and never actuate a vehicle.
  const drag=.45+5.5*ratio*ratio;
  const acceleration=accelerate?24*(1-.5*ratio)-drag:0;
  const deceleration=brake?39+10*ratio:0;
  this.speed=clamp(oldSpeed+(brake?-deceleration:accelerate?acceleration:-drag)*dt/1000,0,MAX_SPEED_KMH);
  this.distance=(this.distance+(oldSpeed+this.speed)/2/3.6*dt/1000)%ROAD_PERIOD_M;
  if(!this.aircraftPassPlayed&&oldSpeed<MAX_SPEED_KMH&&this.speed>=MAX_SPEED_KMH){this.aircraftPass={elapsedMs:0,phase:'approach'};this.aircraftPassPlayed=true;this.emit('aircraft_overtake_started',{speedKmh:MAX_SPEED_KMH,cinematic:true});}
  if(this.aircraftPass&&this.aircraftPass.phase!=='passed'){const previous=this.aircraftPass.phase;this.aircraftPass.elapsedMs=Math.min(AIRCRAFT_CINEMATIC_MS,this.aircraftPass.elapsedMs+dt);const e=this.aircraftPass.elapsedMs;this.aircraftPass.phase=e<2300?'approach':e<4200?'overtaking':e<AIRCRAFT_CINEMATIC_MS?'receding':'passed';if(previous!=='passed'&&this.aircraftPass.phase==='passed')this.emit('aircraft_overtake_passed',{speedKmh:MAX_SPEED_KMH,cinematic:true});}
  const m=this.maneuver;if(m&&this.speed>0){const prev=m.progress;m.progress=Math.min(1,m.progress+dt/m.durationMs);
   const p=m.progress*m.progress*(3-2*m.progress);this.x=m.from-1+(m.to-m.from)*p;
   if(!m.crossed&&m.progress>=.5){m.crossed=true;this.lane=m.to;this.emit('crossing',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to,durationMs:m.durationMs,crossingEstimateMs:prior+(.5-prev)*m.durationMs});}
   if(m.progress>=1){this.x=m.to-1;this.emit('completed',{maneuverId:m.id,direction:m.direction,lane:this.lane});this.maneuver=null;this.intent=null;this.indicator=null;}
  }
  return this.snapshot();
 }
 snapshot(){return {source:'simulated_vehicle',clock:'monotonic performance clock',session:this.session,tMs:this.time,simElapsedMs:this.elapsedMs,paused:this.paused,fault:this.fault,lane:this.lane,x:this.x,speedKmh:this.speed,maxSpeedKmh:MAX_SPEED_KMH,roadPhaseM:this.distance,indicator:this.indicator,intent:this.intent,maneuver:this.maneuver?{...this.maneuver}:null,aircraftPass:this.aircraftPass?{...this.aircraftPass}:null,events:this.events.map(e=>({...e}))};}
}
const api={DrivingSimulator,ROAD_PERIOD_M,MAX_EVENTS,MAX_STEP_MS,MAX_SPEED_KMH,AIRCRAFT_CINEMATIC_MS,laneChangeDuration};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSSimulator=api;
})(globalThis);
