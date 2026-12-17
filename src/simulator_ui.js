'use strict';
(function(){
const $=id=>document.getElementById(id),sim=new DMSSimulator.DrivingSimulator(),cv=$('scene'),ctx=cv.getContext('2d');
const keys=new Set();let lastEvents='',lastHud=0;
function updateMenu(){
 const destination=location.hash||'#drivePanel';
 for(const item of document.querySelectorAll('.header-nav a[href^="#"]')){
  if(item.getAttribute('href')===destination)item.setAttribute('aria-current','location');else item.removeAttribute('aria-current');
 }
}
window.addEventListener('hashchange',updateMenu);updateMenu();
const commission=new DMSSupervision.DirectionCommissioning(), supervisor=new DMSSupervision.LaneSupervisor(), engine=new DMS.Engine(),soundPolicy=new DMSSupervision.SoundPolicy(),alertHistory=new DMSSupervision.AlertHistory();
let lastResult=engine.output,source='synthetic',audioContext=null,masterGain=null,audioNodes=new Set(),audioKind=null,lastMessage=null,lastSpeedSent=0,processedCrossings=new Set(),syntheticLast=null,sourceEpoch=1,audioEvents=[],audioSerial=0,offlineResults=null;
function formatSpeed(value){return value<100000000?Math.round(value).toLocaleString('en-US'):Number(value).toExponential(2);}
function setText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
function setData(el,key,value){value=String(value);if(el.dataset[key]!==value)el.dataset[key]=value;}
function setDisabled(id,disabled){const el=$(id);if(el.disabled!==Boolean(disabled))el.disabled=Boolean(disabled);}
function stopSound(){
 for(const o of audioNodes){try{o.stop();}catch{}}
 audioNodes.clear();audioKind=null;
}
function sendSpeed(s){const child=$('dmsFrame').contentWindow;if(child&&location.origin!=='null'&&source!=='synthetic')child.postMessage({type:'dms-simulator-speed-v1',active:!s.paused&&!s.fault,kmh:s.speedKmh},location.origin);}
function resetPerception(){commission.reset();$('orientation').value='0';supervisor.reset(source);engine.reset();lastResult=engine.output;lastMessage=null;syntheticLast=null;sourceEpoch++;lastSpeedSent=0;}
function volume(){return Math.max(0,Math.min(.2,Number($('volume').value)||0));}
function applyVolume(){if(masterGain&&audioContext)masterGain.gain.setValueAtTime(volume(),audioContext.currentTime);setText('volumeValue',Math.round(volume()/.2*100)+'%');}
function audioRecord(kind,key,stage,result,pattern){
 const e={id:++audioSerial,kind,key,stage,result,source,simElapsedMs:sim.elapsedMs,volume:pattern?.volume??volume(),toneCount:pattern?.tones?.length??0};
 audioEvents.push(e);if(audioEvents.length>128)audioEvents.shift();
}
$('offlineChecks').onclick=()=>{
 if(!sim.paused)return;
 offlineResults=DMSSupervision.runOfflineChecks();
 const passed=offlineResults.filter(r=>r.passed).length;
 setText('offlineResult',passed+' / '+offlineResults.length+' offline checks passed');
 $('offlineDetails').hidden=false;
 $('offlineDetails').replaceChildren(...offlineResults.map(r=>{const li=document.createElement('li');li.textContent=(r.passed?'PASS — ':'FAIL — ')+r.name;return li;}));
};
function audioControls(){
 setDisabled('offlineChecks',!sim.paused);
 setDisabled('audioTest',!sim.paused||!$('audio').checked||volume()===0);

}
function playPattern(pattern,kind,alert){
 if(!pattern||!audioContext||audioContext.state!=='running'||!masterGain)return false;
 stopSound();audioKind=kind;let offset=.02;
 try{
  for(const tone of pattern.tones){
   const o=audioContext.createOscillator(),g=audioContext.createGain(),start=audioContext.currentTime+offset,end=start+tone.durationMs/1000;
   o.type='sine';o.frequency.value=tone.frequency;
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(1,start+.015);g.gain.setValueAtTime(1,end-.025);g.gain.linearRampToValueAtTime(0,end);
   o.connect(g);g.connect(masterGain);audioNodes.add(o);
   o.onended=()=>{try{o.disconnect();g.disconnect();}catch{}audioNodes.delete(o);if(!audioNodes.size)audioKind=null;};
   o.start(start);o.stop(end+.01);offset+=(tone.durationMs+tone.gapMs)/1000;
  }
  audioRecord(kind,alert.key,alert.stage,'scheduled',pattern);
  setText('audioStatus',(kind==='test'?'Test signal scheduled: ':'Warning signal scheduled: ')+DMSSupervision.presentation(alert.key,alert.stage).title+'. Confirm audibility at your device.');
  return true;
 }catch{
  stopSound();audioRecord(kind,alert.key,alert.stage,'failed',pattern);setText('audioStatus','Audio scheduling failed. Visual alerts remain active.');return false;
 }
}
async function enableAudio(){
 try{
  if(!audioContext){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Web Audio unavailable');
   audioContext=new Audio();masterGain=audioContext.createGain();masterGain.connect(audioContext.destination);
  }
  applyVolume();await audioContext.resume();
  if(!$('audio').checked)return false;if(volume()===0){setText('audioStatus','Sound muted by volume. Visual alerts remain active.');return false;}
  if(audioContext.state!=='running')throw Error('Audio context inactive');
  setText('audioStatus','Sound enabled — '+(sim.paused?'choose a test sound or start the simulator.':'automatic warning tones ready.'));
  return true;
 }catch{
  $('audio').checked=false;stopSound();audioControls();setText('audioStatus','Audio unavailable or blocked by the browser. Visual alerts remain active.');return false;
 }
}
function audioFor(a,t){
 if(!$('audio').checked||volume()===0||!audioContext||audioContext.state!=='running'){soundPolicy.next(a,t,false,0);if(audioKind==='alert')stopSound();return;}
 const pattern=soundPolicy.next(a,t,true,volume());
 if(pattern)playPattern(pattern,'alert',a);
 else if(a.key==='NORMAL'&&audioKind==='alert')stopSound();
}
$('audio').onchange=async()=>{if(!$('audio').checked){stopSound();soundPolicy.reset();setText('audioStatus','Sound off. Visual alerts remain active.');audioControls();return;}await enableAudio();audioControls();};
$('volume').oninput=()=>{applyVolume();if(volume()===0){stopSound();soundPolicy.reset();setText('audioStatus','Sound muted by volume. Visual alerts remain active.');}else if($('audio').checked)setText('audioStatus','Sound volume adjusted.');audioControls();};
$('audioTest').onclick=async()=>{
 if(!sim.paused||!$('audio').checked||volume()===0)return;
 const [key,stage='preview']=$('audioTestType').value.split(':');
 const alert={key,stage:key.startsWith('LANE_')?stage:'active'};
 const ready=await enableAudio();
 if(ready&&sim.paused&&$('audio').checked)playPattern(DMSSupervision.soundPattern(alert,volume()),'test',alert);
};
function selectSource(next){
 if(next===source)return;
 keys.clear();sim.pause();stopSound();soundPolicy.reset();source=next;$('perception').value=source;applyQuality($('sceneQuality').value);resetPerception();$('orientation').value='0';
 $('syntheticControls').hidden=source!=='synthetic';$('cameraControls').hidden=source==='synthetic';$('mappingPanel').hidden=source==='synthetic';$('workspace').dataset.live=String(source!=='synthetic');
 $('cameraLaunch').textContent=source==='camera'?'Disconnect / synthetic mode':source==='video'?'Switch to live camera':'Connect camera';
 const f=$('dmsFrame');
 if(source==='synthetic'){f.removeAttribute('src');return;}
 $('cameraHeading').textContent=source==='camera'?'Live camera setup':'Local video replay setup';
 if(location.origin==='null'||!window.isSecureContext){f.removeAttribute('src');$('cameraHelp').textContent='Camera requires localhost or HTTPS. Run bash Launch_Simulator.command in Terminal; do not open Simulator.html directly.';return;}
 $('cameraHelp').textContent='Loading camera controls…';
 f.src='DMS.html?simulator=1&source='+source;
}
$('perception').onchange=()=>selectSource($('perception').value);
$('cameraLaunch').onclick=()=>selectSource(source==='camera'?'synthetic':'camera');
$('dmsFrame').addEventListener('load',()=>{
 if(source==='synthetic'||location.origin==='null'||!window.isSecureContext)return;
 try{
  const doc=$('dmsFrame').contentDocument;
  if(doc?.getElementById('embeddedQuick')){
   $('cameraHelp').textContent=source==='camera'?'Choose a camera, optionally probe it, approve the model download and press Start camera.':'Approve the model download and select a local test video.';
  }else $('cameraHelp').textContent='Camera controls failed to load. Reopen using Launch_Simulator.command and check that all project files are present.';
 }catch{$('cameraHelp').textContent='Camera setup could not be opened. Use the localhost launcher.';}
});
function syncCommission(now){
 if(!commission.fresh(now)&&commission.session)commission.reset();
 const c=commission.snapshot();
 setDisabled('orientation',!commission.fresh(now));
 if($('orientation').value!==String(c.mapping))$('orientation').value=String(c.mapping);
 setDisabled('applyMapping',!commission.fresh(now)||!c.suggestion||c.mapping===c.suggestion);
 setText('mappingStatus',!commission.fresh(now)?'Waiting for current forward calibration.':c.mapping?'Direction mapping selected for this calibration.':c.suggestion?'Paired sample suggestion available; confirm to use.':'Record left/right guided samples or manually confirm image direction.');
}
function selectMapping(value){
 if(commission.select(value,performance.now())){supervisor.invalidate();lastMessage=null;}
 syncCommission(performance.now());
}
$('orientation').onchange=()=>selectMapping(Number($('orientation').value));
$('applyMapping').onclick=()=>selectMapping(commission.suggestion);
window.addEventListener('message',event=>{
 if(source==='synthetic'||location.origin==='null'||event.origin!==location.origin||event.source!==$('dmsFrame').contentWindow||event.data?.type!=='dms-perception-v1')return;
 const d=event.data,now=performance.now(),t=d.tEpochMs-performance.timeOrigin;
 if(d.source!==source||!Number.isFinite(t)||t<0||t>now+5||now-t>350||!['left','right','forward','closed','away','unknown'].includes(d.zone)){supervisor.invalidate();commission.reset();lastMessage=null;syncCommission(now);return;}
 const previousSession=commission.session;
 const verified=commission.observe({source,epoch:d.epoch,calibrationId:d.calibrationId,calibrated:d.calibrated,tMs:t,directionSuggestion:d.directionSuggestion},now);
 if(commission.session!==previousSession||!verified)supervisor.invalidate();
 const rawZone=d.zone,zone=commission.map(rawZone,now);
 const accepted=verified&&supervisor.observe({source,zone,tMs:t,calibrated:true,epoch:commission.session},now);
 lastMessage={tMs:t,accepted,source,zone,rawZone,calibrated:verified,epoch:d.epoch,calibrationId:verified?d.calibrationId:null,buildFingerprint:d.buildFingerprint};
 syncCommission(now);
 lastResult={state:d.state,activeWarning:d.activeWarning};
});
function process(s,t){
 if(s.paused){supervisor.invalidate();syntheticLast=null;return DMSSupervision.pausedAlert(s.fault);}
 if(source==='synthetic'){
  const zone=$('gaze').value;
  if(syntheticLast===null||t-syntheticLast>=20){
   supervisor.observe({source,zone,tMs:t,calibrated:true,epoch:sourceEpoch},t);
   lastResult=engine.step(zone==='left'||zone==='right'?(s.maneuver?.direction===zone?'glance':'away'):zone,t,{kmh:s.speedKmh,atMs:t});syntheticLast=t;
  }
 }else if(t-lastSpeedSent>=100){sendSpeed(s);lastSpeedSent=t;}
 for(const e of s.events){if(e.type==='crossing'&&!processedCrossings.has(e.id)){processedCrossings.add(e.id);supervisor.crossing(e,t);if(processedCrossings.size>128)processedCrossings.delete(processedCrossings.values().next().value);}}
 const available=source==='synthetic'?$('gaze').value!=='unknown':!!lastMessage&&lastMessage.accepted&&t-lastMessage.tMs<=350&&lastMessage.zone!=='unknown';
 const imminent=s.maneuver&&!s.maneuver.crossed&&s.maneuver.progress>=.25&&!supervisor.check(s.maneuver.direction,t,t)?{direction:s.maneuver.direction,preview:true}:null;
 const a=DMSSupervision.selectAlert(lastResult,supervisor.alert||imminent,available);
 // Keep concurrent directional warnings visible without replacing the higher-priority warning.
 const lane=supervisor.alert||imminent;
 if(lane&&!a.key.startsWith('LANE_'))a.text+=' · '+lane.direction.toUpperCase()+' check not verified';
 return a;
}
function showWarning(a,s,t){
 const severityText={danger:'High priority',warning:'Warning',fault:'Perception fault',normal:'Monitoring',paused:s.fault?'Clock fault':'Paused'};
 setText('warning',a.text);setData($('warning'),'severity',a.severity);setData($('alertPanel'),'severity',a.severity);
 setText('alertLevel',severityText[a.severity]||a.severity);setText('alertAction',a.action);
 setText('monitorMode',source==='synthetic'?'SYNTHETIC · NO CAMERA':source==='camera'?'LIVE CAMERA PROXY':'LOCAL VIDEO REPLAY');
 const fresh=lastMessage?.accepted&&t-lastMessage.tMs<=350&&t>=lastMessage.tMs-5, z=source==='synthetic'?$('gaze').value:fresh?lastMessage.zone:'unknown';
 if(source!=='synthetic')syncCommission(t);
 const label=source==='synthetic'?'SYNTHETIC TEST':source==='camera'?'LIVE CAMERA PROXY':'LOCAL VIDEO REPLAY';
 setText('sourceStatus',label+' · gaze '+z+' · provisional 2 s / 200 ms policy'+(source!=='synthetic'&&commission.mapping===0?' · direction mapping not commissioned':'')+(source!=='synthetic'&&(location.origin==='null'||!window.isSecureContext)?' · use localhost launcher':''));
 setText('rawGaze',source==='synthetic'?'Not using camera':fresh?(lastMessage.rawZone||'unknown')+' (image coordinates)':'Waiting for calibrated observation');
 const valid=source==='synthetic'?z!=='unknown':fresh&&z!=='unknown';
 setData($('gazeCard'),'ready',Boolean(!s.paused&&valid));
 setText('gazeState',s.paused?'Not monitoring':!valid?'Unverified / unknown':z==='closed'?'Eyes closed':z==='away'?'Off center':z.charAt(0).toUpperCase()+z.slice(1));
 for(const side of ['left','right']){
  const check=!s.paused&&supervisor.check(side,t,t);
  const c=$(side+'Card');
  const pending=s.maneuver?.direction===side&&!s.maneuver.crossed, missed=supervisor.alert?.direction===side;
  setData(c,'ready',Boolean(check&&!missed));setData(c,'missed',Boolean(!s.paused&&missed));
  setText(side+'Check',s.paused?'Not monitoring':missed?'Missed at crossing':check?'Recent check observed':pending?'Check not verified':'No recent check');
 }
 if(alertHistory.observe(a,s.simElapsedMs,source)){
  $('alertEvents').replaceChildren(...alertHistory.snapshot().slice(-10).reverse().map(e=>{
   const li=document.createElement('li');li.textContent=(e.simElapsedMs/1000).toFixed(2)+' s · '+e.source+' · '+e.text;return li;
  }));
 }
 if(!s.paused)audioFor(a,t);
 else{if(audioKind==='alert')stopSound();soundPolicy.reset();}
 audioControls();
}

const budget=new DMSVehicle.RenderBudget('balanced'),renderer=DMSVehicle.createScene(ctx,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});
const GARAGE_KEY='dms-garage-settings-v1',DEFAULT_CAR={car:'coupe',paint:'#32a9c8',wheelColor:'#e4e9ec',wheelStyle:'multi',rideHeight:0,spoiler:1,livery:'racing',neon:'none',trim:'#19242b'};
let garage={...DEFAULT_CAR};try{const saved=JSON.parse(localStorage.getItem(GARAGE_KEY)||'{}');garage={...garage,...saved};}catch{}
function saveGarage(){try{localStorage.setItem(GARAGE_KEY,JSON.stringify(garage));}catch{};setText('garageStatus','Build saved on this device.');setText('rideHeightValue',Number(garage.rideHeight).toFixed(1));setText('spoilerValue',['No spoiler','Low spoiler','Track wing'][Number(garage.spoiler)]||'Low spoiler');drawGaragePreview();render(sim.snapshot(),null,performance.now());}
function drawGaragePreview(){const c=$('garagePreview'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);DMSVehicle.drawVehicle(g,54,18,372,258,garage);}
for(const key of Object.keys(DEFAULT_CAR)){const input=$('garage-'+key);if(!input)continue;if(input.type==='range')input.value=garage[key];else input.value=garage[key];input.addEventListener('input',()=>{garage[key]=input.type==='range'?Number(input.value):input.value;if(key==='rideHeight')setText('rideHeightValue',Number(garage.rideHeight).toFixed(1));if(key==='spoiler')setText('spoilerValue',['No spoiler','Low spoiler','Track wing'][Number(garage.spoiler)]);saveGarage();});}
$('garageReset').onclick=()=>{garage={...DEFAULT_CAR};for(const key of Object.keys(DEFAULT_CAR)){const input=$('garage-'+key);if(input)input.value=garage[key];}setText('rideHeightValue','0.0');setText('spoilerValue','Low spoiler');saveGarage();};
drawGaragePreview();
let quality='balanced',viewMode='cockpit',lastStuntSession=null,lastHudPaused=null;
function applyQuality(next){const resolved=DMSVehicle.resolveQuality(next,source),q=DMSVehicle.profile(resolved);if(resolved!==quality){quality=resolved;cv.width=q.width;cv.height=q.height;budget.setQuality(quality);}setText('renderStatus',q.fps+' FPS visual cap · simulation unchanged');}
$('sceneQuality').onchange=()=>applyQuality($('sceneQuality').value);
function setViewMode(mode){viewMode=mode==='thirdPerson'?'thirdPerson':'cockpit';$('viewToggle').setAttribute('aria-pressed',String(viewMode==='thirdPerson'));$('viewToggle').textContent=viewMode==='thirdPerson'?'Cockpit view (V)':'Third-person view (V)';budget.setQuality(quality);}
$('viewToggle').onclick=()=>setViewMode(viewMode==='cockpit'?'thirdPerson':'cockpit');
function render(s,a,t){if(s.stuntSequence&&lastStuntSession!==s.session){lastStuntSession=s.session;setViewMode('thirdPerson');}const signature=[s.paused,s.fault,s.speedKmh,s.lane,s.indicator,s.roadPhaseM,s.x,viewMode,s.stuntSequence?.phase,s.stuntSequence?.elapsedMs,a?.key,a?.stage,a?.title].join('|');if(budget.shouldDraw(t,s.paused,signature))renderer.draw(s,a,quality,viewMode,garage);}
function hud(s){
 setDisabled('start',!s.paused);setDisabled('pause',s.paused);setDisabled('left',s.paused||!!s.maneuver||s.speedKmh<=0||s.lane===0);setDisabled('right',s.paused||!!s.maneuver||s.speedKmh<=0||s.lane===2);setDisabled('cancel',!s.maneuver||s.maneuver.crossed);
 setText('speed',formatSpeed(s.speedKmh)+' km/h · NO LIMIT');setText('gear',String(s.gear));setText('rpm',Math.round(s.engineRpm).toLocaleString('en-US')+' rpm');$('tachometer').value=Math.min(s.engineRpm,s.redlineRpm);$('tachometer').setAttribute('aria-valuenow',String(Math.round(s.engineRpm)));setText('lane',(s.lane+1)+' / 3');setText('indicator',s.indicator||'—');setText('maneuver',s.maneuver?s.maneuver.direction+' '+Math.round(s.maneuver.progress*100)+'%':'—');
 const stunt=s.stuntSequence,cinema=stunt?.phase==='train_approach'?' Closing on a simulated train.':stunt?.phase==='train_overtake'?' Passing the simulated train.':stunt?.phase==='drift'?' Simulated drift sequence.':stunt?.phase==='wings_deploy'?' Wings deploying in the simulation.':stunt?.phase==='takeoff'?' Simulated takeoff.':stunt?.phase==='airborne'?' Airborne in the simulation.':'';
 setText('status',(s.fault?'Paused: '+s.fault+'; resume explicitly.':s.paused?'Paused — stationary prototype.':'Running — simulated vehicle context.')+cinema);const k=s.events.map(e=>e.id).join(',');if(k!==lastEvents){lastEvents=k;$('events').replaceChildren(...s.events.slice(-10).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.type+' · '+(e.direction||'')+' · '+(e.simElapsedMs/1000).toFixed(2)+' s';return li;}));}
}
function frame(t){const now=performance.now();const s=sim.advance(now,{accelerate:keys.has('ArrowUp'),brake:keys.has('ArrowDown')});const alert=process(s,now);render(s,alert,now);showWarning(alert,s,now);if(t-lastHud>100||s.paused!==lastHudPaused){hud(s);lastHud=t;lastHudPaused=s.paused;}requestAnimationFrame(frame);}
$('start').onclick=()=>{if(sim.paused){stopSound();soundPolicy.reset();supervisor.invalidate();syntheticLast=null;sim.resume(performance.now());if($('audio').checked)setText('audioStatus','Sound enabled — automatic warning tones ready.');}};$('pause').onclick=()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());};$('reset').onclick=()=>{keys.clear();sim.reset();lastStuntSession=null;setViewMode('cockpit');stopSound();soundPolicy.reset();resetPerception();alertHistory.reset();audioEvents=[];audioSerial=0;processedCrossings.clear();sendSpeed(sim.snapshot());};$('left').onclick=()=>sim.request('left');$('right').onclick=()=>sim.request('right');$('cancel').onclick=()=>sim.cancel();
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'dms-simulator-context-2',...sim.snapshot(),perception:source,supervision:supervisor.snapshot(),latestDmsState:lastResult,perceptionBridge:lastMessage,directionCommissioning:commission.snapshot(),offlineChecks:offlineResults,alertTimeline:alertHistory.snapshot(),audioEvidence:{enabled:$('audio').checked,events:audioEvents.slice(),limitations:'Tone scheduling only; audibility not measured. Test sounds are not real alerts.'},policyStatus:'provisional_stationary_only'},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='dms-simulator-context.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.key!=='Escape')return;if(e.key.toLowerCase()==='v'&&!(e.target instanceof HTMLElement&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))){e.preventDefault();setViewMode(viewMode==='cockpit'?'thirdPerson':'cockpit');return;}if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))return;e.preventDefault();keys.add(e.key);if(e.repeat)return;if(e.key==='ArrowLeft')sim.request('left');if(e.key==='ArrowRight')sim.request('right');if(e.key==='Escape'){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
render(sim.snapshot(),DMSSupervision.pausedAlert(null),performance.now());hud(sim.snapshot());audioControls();requestAnimationFrame(frame);
})();
