/* Original generic vehicle mesh. Software 3D rendering, no external assets. */
(function(root){
'use strict';
const faces=[];
function ring(y,width,front,rear){return [[-width,y,front],[width,y,front],[width,y,rear],[-width,y,rear]];}
function connect(a,b,colors){for(let i=0;i<4;i++)faces.push({v:[a[i],a[(i+1)%4],b[(i+1)%4],b[i]],color:colors[i]});}
function top(r,color){faces.push({v:r,color});}
const lower=ring(.38,.94,-2.14,2.1),belt=ring(.83,1.0,-2.2,2.17),shoulder=ring(1.02,.87,-2.0,1.96);
connect(lower,belt,['#2e4759','#59788b','#47687b','#7595a5']);connect(belt,shoulder,['#54798c','#95b3c2','#51798e','#b4cbd2']);top(shoulder,'#91aebb');
const cabinBottom=ring(1.025,.78,-1.03,1.36),roof=ring(1.54,.59,-.55,.61);
connect(cabinBottom,roof,['#203747','#283d4b','#223b4a','#344c5b']);top(roof,'#bccdd1');
for(const x of [-.99,.99])for(const z of [-1.34,1.34]){
 const n=14,a=[],b=[],inner=[],outer=x>0?x+.16:x-.16;
 for(let i=0;i<n;i++){const t=2*Math.PI*i/n;a.push([x,.36+.37*Math.sin(t),z+.37*Math.cos(t)]);b.push([outer,.36+.37*Math.sin(t),z+.37*Math.cos(t)]);inner.push([outer+.002*Math.sign(x),.36+.19*Math.sin(t),z+.19*Math.cos(t)]);}
 for(let i=0;i<n;i++)faces.push({v:[a[i],a[(i+1)%n],b[(i+1)%n],b[i]],color:i%2?'#161c20':'#252d33'});
 faces.push({v:b,color:'#15191d'},{v:inner,color:'#84959c'});
}
for(const x of [-.65,.65]){faces.push({v:[[x-.20,.66,2.174],[x+.20,.66,2.174],[x+.20,.81,2.174],[x-.20,.81,2.174]],color:'#b52e32'});}
function viewTransform([px,py,pz],yaw=0){
 const a=-.75+yaw,b=.52,c=Math.cos(a),s=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const X=px*c-pz*s,Z=px*s+pz*c,Y=py-.68;
 // Elevated rear-quarter camera: higher world points are closer, not farther.
 return [X,Y*cb+Z*sb,-Y*sb+Z*cb+8.5];
}
function draw(ctx,x,y,w,h,yaw=0){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#122333';ctx.fillRect(x,y,w,h);
 // Rotate actual world-space mesh; transform to elevated camera space.
 const transform=v=>viewTransform(v,yaw);
 const projected=faces.map(f=>{const v=f.v.map(transform);return {v,color:f.color,depth:v.reduce((n,p)=>n+p[2],0)/v.length};}).sort((a,b)=>b.depth-a.depth);
 const focal=Math.min(w,h)*1.47;
 ctx.fillStyle='#091019';ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.68,w*.28,h*.13,0,0,Math.PI*2);ctx.fill();
 for(const f of projected){ctx.fillStyle=f.color;ctx.beginPath();f.v.forEach(([X,Y,Z],i)=>{const u=x+w/2+X*focal/Z,v=y+h*.50-Y*focal/Z;i?ctx.lineTo(u,v):ctx.moveTo(u,v);});ctx.closePath();ctx.fill();}
 ctx.restore();
}
// Stationary simulation visualization. Visual geometry never feeds the DMS or lane policy.
const VW=960,VH=540,HORIZON=174,FOCAL=310,HEIGHT=1.65,NEAR=1.45,FAR=240,ROAD_HALF=5.4;
const QUALITY=Object.freeze({balanced:Object.freeze({width:960,height:540,fps:30}),eco:Object.freeze({width:768,height:432,fps:20})});
function profile(name){return QUALITY[name]||QUALITY.balanced;}
function resolveQuality(choice,source){return choice==='eco'?'eco':choice==='balanced'?'balanced':source==='synthetic'?'balanced':'eco';}
function projectRoad(x,z,cameraX=0){return [VW/2+(x-cameraX)*FOCAL/z,HORIZON+HEIGHT*FOCAL/z];}
// All spacing divides the fixed 1200 m road phase. No persistent road objects.
function recycledDepths(phase,spacing,count,offset=0){const f=((phase%spacing)+spacing)%spacing;const a=[];for(let i=count-1;i>=0;i--){const z=offset+i*spacing-f;if(z>=NEAR&&z<=FAR)a.push(z);}return a;}
class RenderBudget{
 constructor(quality='balanced'){this.setQuality(quality);}
 setQuality(name){this.quality=QUALITY[name]?name:'balanced';this.last=null;this.signature=null;}
 shouldDraw(t,paused,signature){if(!Number.isFinite(t))return false;const changed=this.signature!==signature;if(this.last===null||t<this.last||(paused&&changed)||(!paused&&t-this.last>=1000/profile(this.quality).fps-.2)){this.last=t;this.signature=signature;return true;}return false;}
}
function poly(c,p,fill){c.fillStyle=fill;c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(...p[i]):c.moveTo(...p[i]);c.closePath();c.fill();}
function box(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function stroke(c,x,y,X,Y,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
function path(c,fill,fn){c.beginPath();fn(c);c.closePath();c.fillStyle=fill;c.fill();}
function rounded(c,x,y,w,h,r,fill){path(c,fill,p=>{p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);});}
function ellipse(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function grad(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [v,color] of stops)g.addColorStop(v,color);return g;}
function txt(c,s,x,y,size,color,align='center',weight=600){c.fillStyle=color;c.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y);}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function makeTree(c,variant){
 // Small cached sprites: shaded umbrella pines and cypresses, drawn far-to-near.
 const rr=rng(1902+variant*31),w=96,h=116;
 if(variant===1){const trunk=grad(c,43,0,52,0,[[0,'#503a2e'],[1,'#a18256']]);box(c,45,38,5,75,trunk);path(c,'#294c39',p=>{p.moveTo(48,2);p.bezierCurveTo(19,40,17,75,31,96);p.quadraticCurveTo(48,108,66,96);p.bezierCurveTo(78,75,68,35,48,2);});path(c,'#456d45',p=>{p.moveTo(48,4);p.bezierCurveTo(26,52,23,82,39,96);p.quadraticCurveTo(52,100,51,86);p.bezierCurveTo(49,56,48,32,48,4);});for(let i=0;i<20;i++){const y=24+rr()*64,x=35+rr()*25;ellipse(c,x,y,3+rr()*4,5+rr()*8,'#385e3e55');}}
 else{path(c,grad(c,42,0,53,0,[[0,'#50392d'],[.7,'#a48764'],[1,'#6a5039']]),p=>{p.moveTo(43,112);p.lineTo(48,58);p.lineTo(54,58);p.lineTo(55,112);});for(const [X,Y] of [[22,52],[72,46],[42,38]])stroke(c,49,82,X,Y,'#796047',3);
  for(const [x,y,a,b] of [[25,40,23,23],[66,38,28,21],[45,22,32,20],[45,49,40,19]]){const g=c.createRadialGradient(x-a*.35,y-b*.4,2,x,y,a);g.addColorStop(0,'#77925b');g.addColorStop(.55,'#466b43');g.addColorStop(1,'#263f32');ellipse(c,x,y,a,b,g);}
  for(let i=0;i<44;i++){const x=10+rr()*76,y=15+rr()*50;if(((x-48)/41)**2+((y-39)/27)**2>1)continue;ellipse(c,x,y,2+rr()*5,1.5+rr()*5,i%3===0?'#92a56866':i%3===1?'#294b3466':'#5f845766');}}
}
function makeLandscape(c){
 box(c,0,0,VW,VH,grad(c,0,0,0,210,[[0,'#6296bd'],[.55,'#a8c9db'],[1,'#e1e4d7']]));
 // Airy cloud shapes, ridgelines and vegetation are static layers, built once.
 const rr=rng(741);
 for(let j=0;j<7;j++){const x=rr()*VW,y=21+rr()*78;for(let i=0;i<5;i++){const X=x+i*15,Y=y+rr()*8,rx=25+rr()*30,ry=5+rr()*9;c.save();c.translate(X,Y);c.scale(1,ry/rx);const cloud=c.createRadialGradient(0,0,rx*.08,0,0,rx);cloud.addColorStop(0,'#fffcef55');cloud.addColorStop(1,'#fffcef00');ellipse(c,0,0,rx,rx,cloud);c.restore();}}
 function ridge(points,fill){path(c,fill,p=>{p.moveTo(-20,205);p.lineTo(...points[0]);for(let i=1;i<points.length;i++){const [x,y]=points[i],prev=points[i-1];p.quadraticCurveTo((prev[0]+x)/2,prev[1],x,y);}p.lineTo(980,205);});}
 ridge([[-20,143],[58,101],[130,119],[205,78],[288,112],[358,94],[430,137],[526,119],[620,73],[711,113],[780,86],[850,124],[980,89]],'#96acb3');
 ridge([[-20,151],[70,121],[153,151],[258,108],[335,150],[420,132],[480,159],[571,125],[651,144],[746,104],[840,140],[980,113]],'#718e88');
 ridge([[-20,168],[77,139],[168,168],[257,148],[335,172],[440,151],[480,174],[582,156],[680,166],[790,141],[882,148],[980,166]],'#527766');
 box(c,0,HORIZON,VW,VH-HORIZON,grad(c,0,HORIZON,0,VH,[[0,'#98a781'],[.25,'#879765'],[.7,'#667d48'],[1,'#3f5b39']]));
 // Static ground variation: fine muted patches remain behind all moving objects.
 for(let i=0;i<420;i++){const y=178+rr()*150,x=rr()*VW,scale=(y-HORIZON)/130;ellipse(c,x,y,1+scale*(3+rr()*9),.5+scale*(.8+rr()*2),i%3===0?'#344d3030':i%3===1?'#a1a5783b':'#c3b78526');}
 // Terraced scrub and small groves on hillsides beside (never across) the road.
 for(let i=0;i<130;i++){const x=rr()*VW,y=153+rr()*32;if(x>435&&x<525)continue;const h=2+rr()*9;ellipse(c,x,y,2+h*.55,h*.5,i%3===0?'#6d895e':i%3===1?'#466c52':'#557c54');}
 // Small distant ochre buildings suggest a Mediterranean hillside without textures.
 for(const [x,y,w,h] of [[125,155,17,9],[145,160,20,11],[164,157,12,8],[803,153,16,10],[822,160,20,10]]){box(c,x,y,w,h,'#dbcfac');box(c,x+w*.8,y,w*.2,h,'#a8a48c');poly(c,[[x-2,y],[x+w/2,y-5],[x+w+2,y]],'#a76b51');box(c,x+w*.55,y+4,3,4,'#7b8276');}
}
function makeCockpit(c){
 // Windscreen header / A pillars and a layered, original left-hand-drive dashboard.
 const dark=grad(c,0,0,0,370,[[0,'#17242b'],[.6,'#283840'],[1,'#111a20']]);
 poly(c,[[0,0],[960,0],[960,12],[0,12]],'#19252d');
 path(c,dark,p=>{p.moveTo(0,0);p.lineTo(42,0);p.lineTo(139,340);p.lineTo(108,383);p.lineTo(0,351);});
 path(c,dark,p=>{p.moveTo(918,0);p.lineTo(960,0);p.lineTo(960,351);p.lineTo(852,383);p.lineTo(821,340);});
 stroke(c,39,8,133,344,'#64727b',2);stroke(c,921,8,827,344,'#64727b',2);
 // Bonnet seen through windscreen; narrow enough that road stays legible.
 path(c,grad(c,0,319,0,391,[[0,'#748b92'],[.24,'#425c65'],[.65,'#30434c'],[1,'#192a35']]),p=>{p.moveTo(90,372);p.quadraticCurveTo(233,337,328,336);p.quadraticCurveTo(480,327,632,336);p.quadraticCurveTo(764,340,870,372);p.lineTo(960,400);p.lineTo(0,400);});
 stroke(c,329,339,235,361,'#96a5a9',1);stroke(c,631,339,725,361,'#96a5a9',1);
 path(c,grad(c,0,355,0,494,[[0,'#3f4b52'],[.18,'#27353e'],[.43,'#19252c'],[1,'#0e181e']]),p=>{p.moveTo(0,373);p.bezierCurveTo(164,347,252,363,383,364);p.bezierCurveTo(590,362,765,350,960,373);p.lineTo(960,540);p.lineTo(0,540);});
 path(c,'#131f27',p=>{p.moveTo(0,407);p.quadraticCurveTo(250,384,445,401);p.quadraticCurveTo(700,386,960,405);p.lineTo(960,540);p.lineTo(0,540);});
 c.strokeStyle='#7e9699';c.lineWidth=2;c.beginPath();c.moveTo(0,405);c.quadraticCurveTo(250,382,445,399);c.quadraticCurveTo(700,384,960,403);c.stroke();
 // Cluster bezel and dashboard trims; center console is a genuine dynamic display.
 path(c,'#070d12',p=>{p.moveTo(100,467);p.quadraticCurveTo(89,371,164,365);p.lineTo(341,365);p.quadraticCurveTo(412,371,398,467);});
 rounded(c,114,381,272,81,12,'#273740');rounded(c,120,386,260,72,8,'#0a141b');
 for(const x of [50,424,882]){rounded(c,x-32,402,64,28,8,'#394950');rounded(c,x-28,406,56,20,5,'#0b151b');for(let i=0;i<3;i++)stroke(c,x-22,410+i*5,x+22,410+i*5,'#5e6f73',1);}
 rounded(c,478,378,250,116,12,'#455860');rounded(c,483,383,240,106,8,'#0b1a22');
 rounded(c,745,419,111,85,10,'#35474e');rounded(c,749,423,103,77,7,'#10232d');
 for(let i=0;i<10;i++)stroke(c,490+i*22,505,500+i*22,505,'#78898d',2);
 // Rear-view mirror and side housings. Mirror views are illustrative, not clearance evidence.
 rounded(c,405,15,150,46,13,'#15242c');rounded(c,409,19,142,38,11,'#627c89');poly(c,[[410,57],[550,57],[504,36],[456,36]],'#3b494d');stroke(c,480,37,480,56,'#dedfd8',1);
 for(const x of [18,792]){rounded(c,x,268,150,70,19,'#101d23');rounded(c,x+5,273,140,60,15,'#536c78');box(c,x+11,286,128,45,'#7d9185');poly(c,[[x+11,331],[x+139,331],[x+93,286],[x+57,286]],'#454e50');stroke(c,x+57,287,x+11,331,'#c9d1c5',1);stroke(c,x+93,287,x+139,331,'#c9d1c5',1);}
 // Sculpted rim, spokes, and satin hub. The upper rim starts below the large speed digits.
 c.strokeStyle='#070d11';c.lineWidth=23;c.beginPath();c.ellipse(249,526,103,71,0,0,Math.PI*2);c.stroke();c.strokeStyle='#39474d';c.lineWidth=12;c.beginPath();c.ellipse(249,526,103,71,0,Math.PI,2*Math.PI);c.stroke();c.strokeStyle='#829093';c.lineWidth=1.3;c.beginPath();c.ellipse(249,526,112,79,0,Math.PI+.2,2*Math.PI-.2);c.stroke();
 poly(c,[[145,508],[207,511],[230,539],[150,527]],'#344149');poly(c,[[353,508],[291,511],[268,539],[348,527]],'#344149');rounded(c,205,507,88,52,21,grad(c,205,507,295,556,[[0,'#35444c'],[1,'#111b21']]));rounded(c,232,519,34,6,3,'#acb8b8');
}
function createScene(ctx,createCanvas){
 // Exactly two full-size raster layers, two tiny tree sprites and three mesh thumbnails.
 const layer=(w,h,fn)=>{const canvas=createCanvas(w,h),c=canvas.getContext('2d');fn(c);return canvas;};
 const landscape=layer(VW,VH,makeLandscape),cockpit=layer(VW,VH,makeCockpit);
 const trees=[0,1].map(i=>layer(96,116,c=>makeTree(c,i)));
 const vehicles=[-.2,0,.2].map(yaw=>layer(103,77,c=>draw(c,0,0,103,77,yaw)));
 function drawScene(s,a,quality='balanced'){
  const q=profile(quality),cameraX=s.x*3.6,phase=s.roadPhaseM,pr=(x,z)=>projectRoad(x,z,cameraX),z0=NEAR,z1=FAR;
  ctx.save();ctx.setTransform(q.width/VW,0,0,q.height/VH,0,0);ctx.drawImage(landscape,0,0);
  const strip=(left,right,fill)=>poly(ctx,[pr(left,z1),pr(right,z1),pr(right,z0),pr(left,z0)],fill);
  const patch=(left,right,near,far,fill)=>poly(ctx,[pr(left,far),pr(right,far),pr(right,near),pr(left,near)],fill);
  // Paved shoulders with ochre verge and edge line; fog gives depth to the asphalt.
  strip(-7.7,7.7,'#b3aa8b');strip(-6.9,6.9,'#737c78');strip(-ROAD_HALF,ROAD_HALF,grad(ctx,0,HORIZON,0,410,[[0,'#848b86'],[.18,'#646b68'],[1,'#373f42']]));
  // Longitudinal wear in wheel paths, subtle rather than distracting.
  for(const center of [-3.6,0,3.6]){strip(center-.89,center-.5,'#212a2b0d');strip(center+.5,center+.89,'#212a2b0d');}
  for(const side of [-1,1]){const edge=side*ROAD_HALF;strip(edge-.045,edge+.045,'#f2f1e7');}
  for(const z of recycledDepths(phase,12,21,6)){let end=Math.min(FAR,z+5.0);if(end>z)for(const x of [-1.8,1.8])patch(x-.055,x+.055,z,end,'#f6f5eb');}
  // Sparse deterministic surface seams (phase-locked and no per-frame random generator).
  for(const z of recycledDepths(phase,30,9,13)){if(z<110)patch(-ROAD_HALF,ROAD_HALF,z,z+.025,'#1c27251e');}
  // A second, sparser line of trees supplies depth/parallax in balanced mode.
  if(quality==='balanced')for(const z of recycledDepths(phase,60,5,39)){for(const side of [-1,1]){const n=Math.floor((phase+z)/60)%20,variant=n%2;const [x,y]=pr(side*(20+(n%3)*3),z),h=(4.8+variant*.8)*FOCAL/z,w=h*96/116;if(x+w>=0&&x-w<=VW)ctx.drawImage(trees[variant],x-w/2,y-h,w,h);}}
  // Guardrail rails are static world-space bands, posts and reflectors recycle.
  for(const side of [-1,1]){const x=side*7.1;strip(x-.075,x+.075,'#424e4a');const railPoint=(h,z)=>{const [u,v]=pr(x,z);return [u,v-h*FOCAL/z];};poly(ctx,[railPoint(.72,FAR),railPoint(.85,FAR),railPoint(.85,NEAR),railPoint(.72,NEAR)],'#aab7b2');}
  for(const z of recycledDepths(phase,20,13,9))for(const side of [-1,1]){const [x,y]=pr(side*7.1,z),h=.85*FOCAL/z,w=Math.max(1,.10*FOCAL/z);box(ctx,x-w/2,y-h,w,h,'#7f8e89');box(ctx,x-w/2,y-h,w,Math.max(1,h*.26),'#e4e8df');}
  // Fixed object budget; eco sparsifies the same recycled world without changing lane geometry.
  const spacing=quality==='eco'?40:30;const depths=recycledDepths(phase,spacing,Math.ceil(FAR/spacing)+1,17);
  for(let i=0;i<depths.length;i++){const z=depths[i],segment=(Math.floor((phase+z)/spacing))%(1200/spacing);for(const side of [-1,1]){const variant=(segment+(side===1?2:0))%3===0?1:0;const [x,y]=pr(side*(10.3+(segment%4)*1.6),z),h=(variant===1?5.5:6.5)*FOCAL/z,w=h*96/116;if(x+w<0||x-w>VW||y-h>VH)continue;ellipse(ctx,x,y,w*.43,Math.max(1,w*.09),'#26372555');ctx.drawImage(trees[variant],x-w/2,y-h,w,h);}}
  ctx.drawImage(cockpit,0,0);
  const left=s.indicator==='left',right=s.indicator==='right';
  // Dynamic mirror indicator is intentionally an alert cue, not a sensor interpretation.
  for(const [x,side,active] of [[18,'L',left],[792,'R',right]]){const dashPhase=phase%12;for(let i=0;i<3;i++){const u=(i*4+dashPhase)%12/12,y=287+u*u*40;stroke(ctx,x+75,y,x+75,y+2+u*5,'#ecebe0',1+u*.6);}rounded(ctx,x+9,278,22,18,6,active?'#ba9c52':'#233943');txt(ctx,side,x+20,291,11,active?'#17232a':'#d7e5df');if(active){stroke(ctx,x+16,331,x+132,331,'#f4cc71',3);}}
  txt(ctx,String(Math.round(s.speedKmh)),249,428,42,'#edf5f2');txt(ctx,'km/h',249,444,11,'#9bb2b8');
  // Thin speed arc, no unsupported engine RPM or actual vehicle signal.
  ctx.strokeStyle='#3d535a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(249,422,108,32,0,Math.PI*1.06,Math.PI*1.94);ctx.stroke();
  ctx.strokeStyle='#72ddbe';ctx.beginPath();ctx.ellipse(249,422,108,32,0,Math.PI*1.06,Math.PI*(1.06+.88*s.speedKmh/130));ctx.stroke();
  txt(ctx,'◀',144,416,20,left?'#83e3a8':'#3e5b55');txt(ctx,'▶',354,416,20,right?'#83e3a8':'#3e5b55');
  txt(ctx,'SIMULATED VEHICLE',500,399,11,'#84aab5','left');txt(ctx,s.paused?'PAUSED':'DRIVE',706,399,11,s.paused?'#c3c4b8':'#7de3bd','right');
  for(let i=0;i<3;i++){rounded(ctx,511+i*59,411,51,35,5,i===s.lane?'#2b8e82':'#263943');txt(ctx,String(i+1),536+i*59,434,16,i===s.lane?'#effaf5':'#82999f');}
  txt(ctx,`Lane ${s.lane+1} / 3`,500,467,12,'#c7dce0','left');txt(ctx,s.indicator?`${s.indicator.toUpperCase()} CHECK`:'NO MANEUVER',706,467,11,s.indicator?'#f2ce7d':'#92adb4','right');
  ctx.drawImage(vehicles[left?0:right?2:1],749,423);txt(ctx,'VEHICLE VIEW',800,515,10,'#b5cbcb');
  if(a&&a.key!=='NORMAL'&&!s.paused){const color=a.severity==='danger'?'#942537':a.severity==='fault'?'#303a45':'#765521';rounded(ctx,211,70,538,34,8,color);txt(ctx,a.title.toUpperCase(),480,92,14,'#fff');}
  ctx.restore();
 }
 return {draw:drawScene,cacheCount:7,width:VW,height:VH};
}
const api={draw,faceCount:faces.length,viewTransform,createScene,RenderBudget,profile,resolveQuality,projectRoad,recycledDepths,NEAR,FAR};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSVehicle=api;
})(globalThis);
