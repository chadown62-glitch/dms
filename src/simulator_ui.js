'use strict';
(function(){
const $=id=>document.getElementById(id),sim=new DMSSimulator.DrivingSimulator(),cv=$('scene'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
const keys=new Set();let lastEvents='',lastHud=0;
function polygon(points,fill){ctx.fillStyle=fill;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function rect(x,y,w,h,fill){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function line(x,y,X,Y,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();}
function text(s,x,y,size,color,align='center'){ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.textAlign=align;ctx.fillText(s,x,y);}
const sky=ctx.createLinearGradient(0,0,0,280);sky.addColorStop(0,'#527d9d');sky.addColorStop(1,'#c8d6d7');
const asphalt=ctx.createLinearGradient(0,150,0,410);asphalt.addColorStop(0,'#555b61');asphalt.addColorStop(1,'#272d34');
function render(s){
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
 text('SIMULATED VEHICLE',26,28,13,'#ecf6ff','left');text(s.paused?'PAUSED':'RUNNING',934,28,13,'#ecf6ff','right');
}
function hud(s){$('speed').textContent=Math.round(s.speedKmh)+' km/h';$('lane').textContent=(s.lane+1)+' / 3';$('indicator').textContent=s.indicator||'—';$('maneuver').textContent=s.maneuver?s.maneuver.direction+' '+Math.round(s.maneuver.progress*100)+'%':'—';$('status').textContent=s.fault?'Paused: '+s.fault+'; resume explicitly.':s.paused?'Paused. No camera connected to this simulator.':'Running — simulated context only.';const k=s.events.map(e=>e.id).join(',');if(k!==lastEvents){lastEvents=k;$('events').replaceChildren(...s.events.slice(-10).reverse().map(e=>{const li=document.createElement('li');li.textContent=e.type+' · '+(e.direction||'')+' · '+(e.simElapsedMs/1000).toFixed(2)+' s';return li;}));}}
function frame(t){const s=sim.advance(performance.now(),{accelerate:keys.has('ArrowUp'),brake:keys.has('ArrowDown')});render(s);if(t-lastHud>100||s.paused){hud(s);lastHud=t;}requestAnimationFrame(frame);}
$('start').onclick=()=>sim.resume(performance.now());$('pause').onclick=()=>{keys.clear();sim.pause();};$('reset').onclick=()=>{keys.clear();sim.reset();};$('left').onclick=()=>sim.request('left');$('right').onclick=()=>sim.request('right');$('cancel').onclick=()=>sim.cancel();
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'dms-simulator-context-1',...sim.snapshot(),perception:'not_connected'},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='dms-simulator-context.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))return;e.preventDefault();keys.add(e.key);if(e.repeat)return;if(e.key==='ArrowLeft')sim.request('left');if(e.key==='ArrowRight')sim.request('right');if(e.key==='Escape'){keys.clear();sim.pause();}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();sim.pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sim.pause();}});
render(sim.snapshot());hud(sim.snapshot());requestAnimationFrame(frame);
})();
