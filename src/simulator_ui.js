'use strict';
(function(){
const $=id=>document.getElementById(id),sim=new DMSSimulator.DrivingSimulator(),cv=$('scene'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
const keys=new Set();let lastEvents='',lastHud=0;
const commission=new DMSSupervision.DirectionCommissioning(), supervisor=new DMSSupervision.LaneSupervisor(), engine=new DMS.Engine(),soundPolicy=new DMSSupervision.SoundPolicy(),alertHistory=new DMSSupervision.AlertHistory();
let lastResult=engine.output,source='synthetic',audioContext=null,masterGain=null,audioNodes=new Set(),audioKind=null,lastMessage=null,lastSpeedSent=0,processedCrossings=new Set(),syntheticLast=null,sourceEpoch=1,audioEvents=[],audioSerial=0,offlineResults=null;
function setText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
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
 $('offlineChecks').disabled=!sim.paused;
 $('audioTest').disabled=!sim.paused||!$('audio').checked||volume()===0;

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
 keys.clear();sim.pause();stopSound();soundPolicy.reset();source=next;$('perception').value=source;resetPerception();$('orientation').value='0';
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
 $('orientation').disabled=!commission.fresh(now);
 if($('orientation').value!==String(c.mapping))$('orientation').value=String(c.mapping);
 $('applyMapping').disabled=!commission.fresh(now)||!c.suggestion||c.mapping===c.suggestion;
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
 setText('warning',a.text);$('warning').dataset.severity=a.severity;$('alertPanel').dataset.severity=a.severity;
 setText('alertLevel',severityText[a.severity]||a.severity);setText('alertAction',a.action);
 setText('monitorMode',source==='synthetic'?'SYNTHETIC · NO CAMERA':source==='camera'?'LIVE CAMERA PROXY':'LOCAL VIDEO REPLAY');
 const fresh=lastMessage?.accepted&&t-lastMessage.tMs<=350&&t>=lastMessage.tMs-5, z=source==='synthetic'?$('gaze').value:fresh?lastMessage.zone:'unknown';
 if(source!=='synthetic')syncCommission(t);
 const label=source==='synthetic'?'SYNTHETIC TEST':source==='camera'?'LIVE CAMERA PROXY':'LOCAL VIDEO REPLAY';
 setText('sourceStatus',label+' · gaze '+z+' · provisional 2 s / 200 ms policy'+(source!=='synthetic'&&commission.mapping===0?' · direction mapping not commissioned':'')+(source!=='synthetic'&&(location.origin==='null'||!window.isSecureContext)?' · use localhost launcher':''));
 setText('rawGaze',source==='synthetic'?'Not using camera':fresh?(lastMessage.rawZone||'unknown')+' (image coordinates)':'Waiting for calibrated observation');
 const valid=source==='synthetic'?z!=='unknown':fresh&&z!=='unknown';
 $('gazeCard').dataset.ready=String(Boolean(!s.paused&&valid));
 setText('gazeState',s.paused?'Not monitoring':!valid?'Unverified / unknown':z==='closed'?'Eyes closed':z==='away'?'Off center':z.charAt(0).toUpperCase()+z.slice(1));
 for(const side of ['left','right']){
  const check=!s.paused&&supervisor.check(side,t,t);
  const c=$(side+'Card');
  const pending=s.maneuver?.direction===side&&!s.maneuver.crossed, missed=supervisor.alert?.direction===side;
  c.dataset.ready=String(Boolean(check&&!missed));c.dataset.missed=String(Boolean(!s.paused&&missed));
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

function polygon(points,fill){ctx.fillStyle=fill;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function line(x,y,X,Y,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();}
function text(s,x,y,size,color,align='center'){ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.textAlign=align;ctx.fillText(s,x,y);}
const sky=ctx.createLinearGradient(0,0,0,280);sky.addColorStop(0,'#527d9d');sky.addColorStop(1,'#c8d6d7');
const asphalt=ctx.createLinearGradient(0,150,0,410);asphalt.addColorStop(0,'#555b61');asphalt.addColorStop(1,'#272d34');
function render(s,a){
 rect(0,0,W,H,sky);
 polygon([[0,180],[100,117],[200,160],[340,115],[480,177],[620,122],[780,161],[900,111],[960,176],[960,400],[0,400]],'#526e68');
 rect(0,181,W,230,'#63765a');
 const horizon=172, focal=245, height=1.6, roadHalf=5.4, cameraX=s.x*3.6;
 const project=(x,z)=>[W/2+(x-cameraX)*focal/z,horizon+height*focal/z];
 const near=1.4,far=220;
 polygon([project(-roadHalf,far),project(roadHalf,far),project(roadHalf,near),project(-roadHalf,near)],asphalt);
 for(const side of [-1,1]){polygon([project(side*roadHalf,far),project(side*(roadHalf+.13),far),project(side*(roadHalf+.13),near),project(side*roadHalf,near)],'#ede8d6');}
 // Fixed number of projected lane marking segments; no accumulating scene objects.
 const phase=s.roadPhaseM%12;
 for(let i=19;i>=0;i--){let z=2+i*12-phase,end=z+5;if(end<=near||z>=far)continue;z=Math.max(near,z);end=Math.min(end,far);for(const x of [-1.8,1.8])polygon([project(x-.055,end),project(x+.055,end),project(x+.055,z),project(x-.055,z)],'#f5f2e9');}
 // Roadside posts recycle at the same phase. Constant scene complexity.
 for(let i=9;i>=0;i--){let z=4+i*24-s.roadPhaseM%24;if(z<near||z>far)continue;for(const side of [-1,1]){const [x,y]=project(side*6.4,z),h=1.1*focal/z,w=Math.max(1,.1*focal/z);rect(x-w/2,y-h,w,h,'#e2e8e7');rect(x-w/2,y-h,w,h*.23,'#303a3b');}}
 // Hood and stylized cockpit, original geometry; no external assets.
 polygon([[0,374],[142,352],[320,341],[640,341],[818,352],[960,374],[960,540],[0,540]],'#273645');
 polygon([[0,399],[230,374],[730,374],[960,399],[960,540],[0,540]],'#121c28');
 for(const [x,side] of [[22,'LEFT'],[802,'RIGHT']]){
  rect(x,263,136,68,s.indicator===side.toLowerCase()&&a?.key==='LANE_'+side.toLowerCase()?'#e1b354':'#14202d');rect(x+5,268,126,58,'#526776');polygon([[x+5,326],[x+131,326],[x+86,282],[x+48,282]],'#333f48');line(x+68,288,x+68,324,'#e5e3d7',2);text(side,x+68,346,12,'#bed2e0');}
 rect(350,392,260,116,'#09131e');text(Math.round(s.speedKmh),480,441,40,'#eef5fc');text('km/h · SIM',480,459,12,'#9bafc3');
 for(let i=0;i<3;i++){rect(436+i*31,474,26,12,i===s.lane?'#61e0cd':'#334456');}
 if(s.indicator){text(s.indicator==='left'?'◀':'▶',s.indicator==='left'?373:587,433,24,'#65e4a6');}
 ctx.strokeStyle='#455461';ctx.lineWidth=16;ctx.beginPath();ctx.arc(480,557,78,Math.PI,2*Math.PI);ctx.stroke();
 if(a&&a.key!=='NORMAL'&&!s.paused){rect(166,49,628,42,a.severity==='danger'?'#942537':a.severity==='fault'?'#293240':'#855315');text(a.title.toUpperCase(),480,76,15,'#fff');}
 DMSVehicle.draw(ctx,760,95,170,130,(s.maneuver?.direction==='left'?-1:s.maneuver?.direction==='right'?1:0)*.20);text('3D VEHICLE',845,217,10,'#c9d6df');
 text('SIMULATED VEHICLE',26,28,13,'#ecf6ff','left');text(s.paused?'PAUSED':'RUNNING',934,28,13,'#ecf6ff','right');
}
function hud(s){$('start').disabled=!s.paused;$('pause').disabled=s.paused;$('left').disabled=s.paused||!!s.maneuver||s.speedKmh<=0||s.lane===0;$('right').disabled=s.paused||!!s.maneuver||s.speedKmh<=0||s.lane===2;$('cancel').disabled=!s.maneuver||s.maneuver.crossed;$('speed').textContent=Math.round(s.speedKmh)+' km/h';$('lane').textContent=(s.lane+1)+' / 3';$('indicator').textContent=s.indicator||'—';$('maneuver').textContent=s.maneuver?s.maneuver.direction+' '+Math.round(s.maneuver.progress*100)+'%':'—';setText('status',s.fault?'Paused: '+s.fault+'; resume explicitly.':s.paused?'Paused — stationary prototype.':'Running — simulated vehicle context.');const k=s.events.map(e=>e.id).join(',');if(k!==lastEvents){lastEvents=k;$('events').replaceChildren(...s.events.slice(-10).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.type+' · '+(e.direction||'')+' · '+(e.simElapsedMs/1000).toFixed(2)+' s';return li;}));}}
function frame(t){const now=performance.now();const s=sim.advance(now,{accelerate:keys.has('ArrowUp'),brake:keys.has('ArrowDown')});const alert=process(s,now);render(s,alert);showWarning(alert,s,now);if(t-lastHud>100||s.paused){hud(s);lastHud=t;}requestAnimationFrame(frame);}
$('start').onclick=()=>{if(sim.paused){stopSound();soundPolicy.reset();supervisor.invalidate();syntheticLast=null;sim.resume(performance.now());if($('audio').checked)setText('audioStatus','Sound enabled — automatic warning tones ready.');}};$('pause').onclick=()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());};$('reset').onclick=()=>{keys.clear();sim.reset();stopSound();soundPolicy.reset();resetPerception();alertHistory.reset();audioEvents=[];audioSerial=0;processedCrossings.clear();sendSpeed(sim.snapshot());};$('left').onclick=()=>sim.request('left');$('right').onclick=()=>sim.request('right');$('cancel').onclick=()=>sim.cancel();
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'dms-simulator-context-2',...sim.snapshot(),perception:source,supervision:supervisor.snapshot(),latestDmsState:lastResult,perceptionBridge:lastMessage,directionCommissioning:commission.snapshot(),offlineChecks:offlineResults,alertTimeline:alertHistory.snapshot(),audioEvidence:{enabled:$('audio').checked,events:audioEvents.slice(),limitations:'Tone scheduling only; audibility not measured. Test sounds are not real alerts.'},policyStatus:'provisional_stationary_only'},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='dms-simulator-context.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.key!=='Escape')return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))return;e.preventDefault();keys.add(e.key);if(e.repeat)return;if(e.key==='ArrowLeft')sim.request('left');if(e.key==='ArrowRight')sim.request('right');if(e.key==='Escape'){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
render(sim.snapshot());hud(sim.snapshot());audioControls();requestAnimationFrame(frame);
})();
