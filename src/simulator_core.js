/* Stationary simulator only. No vehicle actuation or driver-safety judgement. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ROAD_PERIOD_M=1200, MAX_EVENTS=128, MAX_STEP_MS=100;
const STUNT_TRIGGER_SPEED_KMH=500, SPEED_REFERENCE_KMH=500, STUNT_CINEMATIC_MS=8200;
const BRAKE_DECELERATION_KMH_S=95, REDLINE_RPM=8200, IDLE_RPM=850;
const SHIFT_UP_KMH=Object.freeze([72,125,190,265,350,455]);
const SHIFT_DOWN_KMH=Object.freeze([0,42,82,132,195,270,350]);
const GEAR_TOP_KMH=Object.freeze([72,125,190,265,350,455,650]);
const GEAR_ACCELERATION=Object.freeze([1.32,1.08,.90,.76,.66,.58,.52]);
const SHIFT_TIME_MS=190, THROTTLE_RISE_MS=220, AERO_DRAG=0.000028;
const clamp01=v=>clamp(v,0,1);
function laneChangeDuration(speed){return 1200+800*clamp01((speed-50)/(SPEED_REFERENCE_KMH-50));}
function engineRpm(speed,gear){
 const top=GEAR_TOP_KMH[clamp(gear,1,7)-1]||GEAR_TOP_KMH[6];
 return IDLE_RPM+Math.max(0,speed)/top*(REDLINE_RPM-IDLE_RPM);
}
function torqueFactor(rpm){
 if(rpm<2400)return .72+.28*clamp01((rpm-IDLE_RPM)/(2400-IDLE_RPM));
 if(rpm<=6500)return 1;
 return Math.max(.45,1-(rpm-6500)/6500);
}
class DrivingSimulator {
 constructor(){this.session=0;this.reset();}
 reset(){this.session++;this.time=null;this.elapsedMs=0;this.x=0;this.lane=1;this.speed=50;this.distance=0;this.intent=null;this.indicator=null;this.maneuver=null;this.stuntSequence=null;this.stuntSequencePlayed=false;this.events=[];this.serial=0;this.paused=true;this.fault=null;this.gear=2;this.throttle=0;this.shiftRemainingMs=0;this.engineRpm=engineRpm(this.speed,this.gear);return this.snapshot();}
 emit(type,detail={}){const event={source:'simulated_vehicle',session:this.session,id:this.session+':'+(++this.serial),tMs:this.time,simElapsedMs:this.elapsedMs,type,...detail};this.events.push(event);if(this.events.length>MAX_EVENTS)this.events.shift();return event;}
 setIndicator(direction){if(direction!==null&&!['left','right'].includes(direction))throw Error('Invalid indicator');this.indicator=direction;return this.snapshot();}
 resume(t){if(!Number.isFinite(t)||t<0||(this.time!==null&&t<this.time))return false;this.time=t;this.paused=false;this.fault=null;return true;}
 pause(){if(this.maneuver){this.emit('aborted',{maneuverId:this.maneuver.id,direction:this.maneuver.direction,crossed:this.maneuver.crossed,reason:'pause'});this.x=this.lane-1;this.maneuver=null;}this.paused=true;this.intent=null;this.indicator=null;this.throttle=0;return this.snapshot();}
 request(direction){if(!['left','right'].includes(direction))throw Error('Invalid maneuver direction');if(this.paused||this.maneuver||this.speed<=0)return false;const target=this.lane+(direction==='left'?-1:1);if(target<0||target>2){this.emit('boundary_attempt',{direction,lane:this.lane});return false;}this.intent=direction;this.indicator=direction;const event=this.emit('intent',{direction,fromLane:this.lane,toLane:target});this.maneuver={id:event.id,direction,from:this.lane,to:target,progress:0,crossed:false,durationMs:laneChangeDuration(this.speed),speedAtStartKmh:this.speed};return true;}
 cancel(){const m=this.maneuver;if(!m||m.crossed)return false;this.emit('cancelled',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to});this.maneuver=null;this.intent=null;this.indicator=null;this.x=this.lane-1;return true;}
 advance(t,{accelerate=false,brake=false}={}){
  if(this.paused)return this.snapshot();
  if(!Number.isFinite(t)||t<0||this.time===null||t<this.time){this.fault='invalid_clock';this.pause();return this.snapshot();}
  const dt=t-this.time;if(dt>MAX_STEP_MS){this.fault='stale_clock';this.pause();return this.snapshot();}if(!dt)return this.snapshot();
  const prior=this.time;this.time=t;this.elapsedMs+=dt;
  const oldSpeed=this.speed,targetThrottle=accelerate&&!brake?1:0;
  this.throttle+=clamp(targetThrottle-this.throttle,-dt/THROTTLE_RISE_MS,dt/THROTTLE_RISE_MS);
  let shifted=false,fromGear=this.gear;
  if(this.gear<7&&oldSpeed>=SHIFT_UP_KMH[this.gear-1]){this.gear++;shifted=true;}
  else if(this.gear>1&&oldSpeed<SHIFT_DOWN_KMH[this.gear-1]){this.gear--;shifted=true;}
  if(shifted){this.shiftRemainingMs=SHIFT_TIME_MS;this.emit('gear_shift',{fromGear,toGear:this.gear,shiftMode:'automatic_sport',speedKmh:oldSpeed});}
  const rpm=engineRpm(oldSpeed,this.gear);this.engineRpm=rpm;
  const overspeed=Math.max(0,rpm-REDLINE_RPM),powerFade=overspeed>0?Math.max(0,1-overspeed/2200):1;
  const engineForce=34*GEAR_ACCELERATION[this.gear-1]*torqueFactor(Math.min(rpm,REDLINE_RPM))*powerFade*this.throttle;
  const aerodynamicDrag=AERO_DRAG*oldSpeed*oldSpeed;
  const shifting=this.shiftRemainingMs>0;
  const netAcceleration=(shifting?0:engineForce)-aerodynamicDrag-(brake?BRAKE_DECELERATION_KMH_S:0);
  this.speed=Math.max(0,oldSpeed+netAcceleration*dt/1000);
  this.shiftRemainingMs=Math.max(0,this.shiftRemainingMs-dt);
  this.engineRpm=engineRpm(this.speed,this.gear);
  this.distance=(this.distance+(oldSpeed+this.speed)/2/3.6*dt/1000)%ROAD_PERIOD_M;
  if(!this.stuntSequencePlayed&&oldSpeed<STUNT_TRIGGER_SPEED_KMH&&this.speed>=STUNT_TRIGGER_SPEED_KMH){this.stuntSequence={elapsedMs:0,phase:'train_approach'};this.stuntSequencePlayed=true;this.emit('stunt_sequence_started',{speedKmh:this.speed,triggerSpeedKmh:STUNT_TRIGGER_SPEED_KMH,cinematic:true});}
  if(this.stuntSequence&&this.stuntSequence.phase!=='airborne'){const previous=this.stuntSequence.phase;this.stuntSequence.elapsedMs=Math.min(STUNT_CINEMATIC_MS,this.stuntSequence.elapsedMs+dt);const e=this.stuntSequence.elapsedMs;this.stuntSequence.phase=e<1400?'train_approach':e<2800?'train_overtake':e<4200?'drift':e<5600?'wings_deploy':e<8200?'takeoff':'airborne';if(previous!==this.stuntSequence.phase){this.emit('stunt_phase',{phase:this.stuntSequence.phase,speedKmh:this.speed,cinematic:true});if(this.stuntSequence.phase==='train_overtake')this.emit('train_overtaken',{speedKmh:this.speed,cinematic:true});if(this.stuntSequence.phase==='airborne')this.emit('car_airborne',{speedKmh:this.speed,cinematic:true});}}
  const m=this.maneuver;if(m&&this.speed>0){const prev=m.progress;m.progress=Math.min(1,m.progress+dt/m.durationMs);
   const p=m.progress*m.progress*(3-2*m.progress);this.x=m.from-1+(m.to-m.from)*p;
   if(!m.crossed&&m.progress>=.5){m.crossed=true;this.lane=m.to;this.emit('crossing',{maneuverId:m.id,direction:m.direction,fromLane:m.from,toLane:m.to,durationMs:m.durationMs,crossingEstimateMs:prior+(.5-prev)*m.durationMs});}
   if(m.progress>=1){this.x=m.to-1;this.emit('completed',{maneuverId:m.id,direction:m.direction,lane:this.lane});this.maneuver=null;this.intent=null;this.indicator=null;}
  }
  return this.snapshot();
 }
 snapshot(){return {source:'simulated_vehicle',clock:'monotonic performance clock',session:this.session,tMs:this.time,simElapsedMs:this.elapsedMs,paused:this.paused,fault:this.fault,lane:this.lane,x:this.x,speedKmh:this.speed,maxSpeedKmh:null,speedLimit:'unlimited',gear:this.gear,engineRpm:this.engineRpm,redlineRpm:REDLINE_RPM,throttle:this.throttle,driveMode:'Sport DCT · automatic',shiftRemainingMs:this.shiftRemainingMs,roadPhaseM:this.distance,indicator:this.indicator,intent:this.intent,maneuver:this.maneuver?{...this.maneuver}:null,stuntSequence:this.stuntSequence?{...this.stuntSequence}:null,events:this.events.map(e=>({...e}))};}
}
const api={DrivingSimulator,ROAD_PERIOD_M,MAX_EVENTS,MAX_STEP_MS,STUNT_TRIGGER_SPEED_KMH,SPEED_REFERENCE_KMH,STUNT_CINEMATIC_MS,BRAKE_DECELERATION_KMH_S,REDLINE_RPM,IDLE_RPM,SHIFT_UP_KMH,SHIFT_DOWN_KMH,GEAR_TOP_KMH,GEAR_ACCELERATION,SHIFT_TIME_MS,THROTTLE_RISE_MS,AERO_DRAG,laneChangeDuration,engineRpm,torqueFactor};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSSimulator=api;
})(globalThis);
