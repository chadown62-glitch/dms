'use strict';
(function(){
const $=id=>document.getElementById(id),sim=new DMSSimulator.DrivingSimulator(),cv=$('scene'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
const keys=new Set();let lastEvents='',lastHud=0;
const supervisor=new DMSSupervision.LaneSupervisor(), engine=new DMS.Engine(),soundPolicy=new DMSSupervision.SoundPolicy();
let lastResult=engine.output,source='synthetic',audioContext=null,oscillator=null,lastSound=null,lastMessage=null,lastSpeedSent=0,processedCrossings=new Set(),lastAlertKey='',syntheticLast=null,sourceEpoch=1;
function stopSound(){if(oscillator){try{oscillator.stop();}catch{}oscillator=null;}}
function sendSpeed(s){const child=$('dmsFrame').contentWindow;if(child&&location.origin!=='null'&&source!=='synthetic')child.postMessage({type:'dms-simulator-speed-v1',active:!s.paused&&!s.fault,kmh:s.speedKmh},location.origin);}
function resetPerception(){supervisor.reset(source);engine.reset();lastResult=engine.output;lastMessage=null;syntheticLast=null;sourceEpoch++;lastSpeedSent=0;}
function audioFor(a,t){
 const beep=soundPolicy.next(a,t,$('audio').checked,Number($('volume').value));
 if(!beep||!audioContext||audioContext.state!=='running')return;
 stopSound();const o=audioContext.createOscillator(),g=audioContext.createGain(),now=audioContext.currentTime;
 o.type='sine';o.frequency.value=beep.frequency;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(beep.volume,now+.025);g.gain.linearRampToValueAtTime(0,now+beep.durationMs/1000);o.connect(g);g.connect(audioContext.destination);o.start();o.stop(now+beep.durationMs/1000+.01);oscillator=o;o.onended=()=>{o.disconnect();g.disconnect();if(oscillator===o)oscillator=null;};
}
$('audio').onchange=async()=>{if(!$('audio').checked){stopSound();return;}try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();}catch{$('audio').checked=false;$('sourceStatus').textContent='Audio unavailable; visual alerts remain active.';}};
$('volume').oninput=()=>{if(Number($('volume').value)===0)stopSound();};
function selectSource(next){
 if(next===source)return;
 keys.clear();sim.pause();source=next;$('perception').value=source;resetPerception();$('orientation').value='0';
 $('syntheticControls').hidden=source!=='synthetic';$('cameraControls').hidden=source==='synthetic';$('workspace').dataset.live=String(source!=='synthetic');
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
$('orientation').onchange=()=>{supervisor.invalidate();lastMessage=null;};
window.addEventListener('message',event=>{
 if(source==='synthetic'||location.origin==='null'||event.origin!==location.origin||event.source!==$('dmsFrame').contentWindow||event.data?.type!=='dms-perception-v1')return;
 const d=event.data,now=performance.now(),t=d.tEpochMs-performance.timeOrigin;
 if(d.source!==source||!Number.isFinite(t)||t<0||t>now+5||now-t>350){supervisor.invalidate();lastMessage=null;return;}
 const mapping=Number($('orientation').value);
 let zone=d.zone;
 if(['left','right'].includes(zone))zone=mapping===0?'away':mapping===1?zone:zone==='left'?'right':'left';
 const accepted=supervisor.observe({source,zone,tMs:t,calibrated:d.calibrated===true,epoch:d.epoch},now);
 lastMessage={tMs:t,accepted,source,zone,epoch:d.epoch,buildFingerprint:d.buildFingerprint};
 lastResult={state:d.state,activeWarning:d.activeWarning};
});
function process(s,t){
 if(s.paused){supervisor.invalidate();syntheticLast=null;return {...DMSSupervision.selectAlert(lastResult,supervisor.alert,false),text:s.fault?'SIMULATOR CLOCK FAULT — resume explicitly':'PAUSED — monitoring inactive'};}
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
 if(imminent&&!supervisor.alert&&a.key==='LANE_'+imminent.direction)a.text='CHECK '+imminent.direction.toUpperCase()+' — lane crossing ahead';
 // A missing check remains visible even when a data fault has higher priority.
 if((supervisor.alert||imminent)&&a.key==='FAULT')a.text+=' · '+(supervisor.alert||imminent).direction.toUpperCase()+' check not verified';
 return a;
}
function showWarning(a,s,t){
 const el=$('warning');if(el.textContent!==a.text){el.textContent=a.text;el.dataset.severity=a.severity;}
 const z=source==='synthetic'?$('gaze').value:lastMessage?.zone||'unknown';
 const label=(source==='synthetic'?'SYNTHETIC TEST':source==='camera'?'LIVE CAMERA PROXY':'LOCAL VIDEO REPLAY')+' · gaze '+z+' · provisional 2 s / 200 ms policy'+(source!=='synthetic'&&Number($('orientation').value)===0?' · direction mapping not commissioned':'')+(source!=='synthetic'&&(location.origin==='null'||!window.isSecureContext)?' · use localhost launcher':'');
 if($('sourceStatus').textContent!==label)$('sourceStatus').textContent=label;
 if(!s.paused)audioFor(a,t);else stopSound();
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
  rect(x,263,136,68,'#14202d');rect(x+5,268,126,58,'#526776');polygon([[x+5,326],[x+131,326],[x+86,282],[x+48,282]],'#333f48');line(x+68,288,x+68,324,'#e5e3d7',2);text(side,x+68,346,12,'#bed2e0');}
 rect(350,392,260,116,'#09131e');text(Math.round(s.speedKmh),480,441,40,'#eef5fc');text('km/h · SIM',480,459,12,'#9bafc3');
 for(let i=0;i<3;i++){rect(436+i*31,474,26,12,i===s.lane?'#61e0cd':'#334456');}
 if(s.indicator){text(s.indicator==='left'?'◀':'▶',s.indicator==='left'?373:587,433,24,'#65e4a6');}
 ctx.strokeStyle='#455461';ctx.lineWidth=16;ctx.beginPath();ctx.arc(480,557,78,Math.PI,2*Math.PI);ctx.stroke();
 if(a&&a.key!=='NORMAL'&&!s.paused){rect(166,49,628,42,a.severity==='danger'?'#942537':a.severity==='fault'?'#293240':'#855315');text(a.text,480,76,15,'#fff');}
 DMSVehicle.draw(ctx,760,95,170,130,(s.maneuver?.direction==='left'?-1:s.maneuver?.direction==='right'?1:0)*.20);text('3D VEHICLE',845,217,10,'#c9d6df');
 text('SIMULATED VEHICLE',26,28,13,'#ecf6ff','left');text(s.paused?'PAUSED':'RUNNING',934,28,13,'#ecf6ff','right');
}
function hud(s){$('speed').textContent=Math.round(s.speedKmh)+' km/h';$('lane').textContent=(s.lane+1)+' / 3';$('indicator').textContent=s.indicator||'—';$('maneuver').textContent=s.maneuver?s.maneuver.direction+' '+Math.round(s.maneuver.progress*100)+'%':'—';$('status').textContent=s.fault?'Paused: '+s.fault+'; resume explicitly.':s.paused?'Paused — stationary prototype.':'Running — simulated vehicle context.';const k=s.events.map(e=>e.id).join(',');if(k!==lastEvents){lastEvents=k;$('events').replaceChildren(...s.events.slice(-10).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.type+' · '+(e.direction||'')+' · '+(e.simElapsedMs/1000).toFixed(2)+' s';return li;}));}}
function frame(t){const now=performance.now();const s=sim.advance(now,{accelerate:keys.has('ArrowUp'),brake:keys.has('ArrowDown')});const alert=process(s,now);render(s,alert);showWarning(alert,s,now);if(t-lastHud>100||s.paused){hud(s);lastHud=t;}requestAnimationFrame(frame);}
$('start').onclick=()=>{if(sim.paused){supervisor.invalidate();syntheticLast=null;sim.resume(performance.now());}};$('pause').onclick=()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());};$('reset').onclick=()=>{keys.clear();sim.reset();resetPerception();processedCrossings.clear();sendSpeed(sim.snapshot());};$('left').onclick=()=>sim.request('left');$('right').onclick=()=>sim.request('right');$('cancel').onclick=()=>sim.cancel();
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'dms-simulator-context-2',...sim.snapshot(),perception:source,supervision:supervisor.snapshot(),latestDmsState:lastResult,perceptionBridge:lastMessage,policyStatus:'provisional_stationary_only'},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='dms-simulator-context.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLElement&&['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&e.key!=='Escape')return;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))return;e.preventDefault();keys.add(e.key);if(e.repeat)return;if(e.key==='ArrowLeft')sim.request('left');if(e.key==='ArrowRight')sim.request('right');if(e.key==='Escape'){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();sim.pause();sendSpeed(sim.snapshot());});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sim.pause();sendSpeed(sim.snapshot());}});
render(sim.snapshot());hud(sim.snapshot());requestAnimationFrame(frame);
})();
