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
const PAINT_COLORS=new Set(['#2e4759','#59788b','#47687b','#7595a5','#54798c','#95b3c2','#51798e','#b4cbd2','#91aebb','#bccdd1']);
const BODY_SHAPES={coupe:[1,1,1],hypercar:[.96,.88,.86],grandTourer:[1.04,1.12,1.04],rally:[1.06,1.02,1.12]};
function viewTransform([px,py,pz],yaw=0,options={}){
 const shape=BODY_SHAPES[options.car]||BODY_SHAPES.coupe;px*=shape[0];py=py*shape[2]+(Number(options.rideHeight)||0);pz*=shape[1];
 const a=-.75+yaw,b=.52,c=Math.cos(a),s=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const X=px*c-pz*s,Z=px*s+pz*c,Y=py-.68;
 // Elevated rear-quarter camera: higher world points are closer, not farther.
 return [X,Y*cb+Z*sb,-Y*sb+Z*cb+8.5];
}
function draw(ctx,x,y,w,h,yaw=0,options={}){
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(options.background!==false){ctx.fillStyle='#122333';ctx.fillRect(x,y,w,h);}
 // Rotate actual world-space mesh; transform to elevated camera space.
 const transform=v=>viewTransform(v,yaw,options);
 const paint=options.paint||'#91aebb';
 const projected=faces.map(f=>{const v=f.v.map(transform),color=PAINT_COLORS.has(f.color)?paint:f.color;return {v,color,depth:v.reduce((n,p)=>n+p[2],0)/v.length};}).sort((a,b)=>b.depth-a.depth);
 const focal=Math.min(w,h)*1.47;
 ctx.fillStyle='#091019';ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.68,w*.28,h*.13,0,0,Math.PI*2);ctx.fill();
 for(const f of projected){ctx.fillStyle=f.color;ctx.beginPath();f.v.forEach(([X,Y,Z],i)=>{const u=x+w/2+X*focal/Z,v=y+h*.50-Y*focal/Z;i?ctx.lineTo(u,v):ctx.moveTo(u,v);});ctx.closePath();ctx.fill();}
 const wheel=options.wheelColor||'#dce7e9',spokes=options.wheelStyle==='rally'?5:options.wheelStyle==='aero'?3:8;
 for(const wx of [-.99,.99])for(const wz of [-1.34,1.34]){const [X,Y,Z]=transform([wx,.36,wz]),cx=x+w/2+X*focal/Z,cy=y+h*.5-Y*focal/Z,r=Math.max(2,.16*focal/Z);ctx.fillStyle='#11191d';ctx.beginPath();ctx.arc(cx,cy,r*1.25,0,Math.PI*2);ctx.fill();ctx.strokeStyle=wheel;ctx.lineWidth=Math.max(1,r*.14);ctx.beginPath();ctx.arc(cx,cy,r*.76,0,Math.PI*2);ctx.stroke();for(let i=0;i<spokes;i++){const t=i*2*Math.PI/spokes;stroke(ctx,cx,cy,cx+Math.cos(t)*r*.66,cy+Math.sin(t)*r*.66,wheel,Math.max(.7,r*.1));}}
 if(options.livery&&options.livery!=='none'){const livery=options.livery==='racing'?'#f7f4e9':options.livery==='electric'?'#39edcf':'#f1bc53';for(const dx of [-.22,.22]){const p1=transform([dx,.99,-1.7]),p2=transform([dx,.99,-.2]);stroke(ctx,x+w/2+p1[0]*focal/p1[2],y+h*.5-p1[1]*focal/p1[2],x+w/2+p2[0]*focal/p2[2],y+h*.5-p2[1]*focal/p2[2],livery,Math.max(1,w*.012));}}
 if(Number(options.spoiler)>0){const lift=.1+Number(options.spoiler)*.11,a=transform([-.72,.9+lift,2.0]),b=transform([.72,.9+lift,2.0]);stroke(ctx,x+w/2+a[0]*focal/a[2],y+h*.5-a[1]*focal/a[2],x+w/2+b[0]*focal/b[2],y+h*.5-b[1]*focal/b[2],options.trim||'#1b242c',Math.max(2,w*.025));}
 if(options.neon&&options.neon!=='none'){const colors={cyan:'#48e9dc',violet:'#b576ff',amber:'#ffc35b'};ctx.globalAlpha=.38;ctx.fillStyle=colors[options.neon]||colors.cyan;ctx.beginPath();ctx.ellipse(x+w*.5,y+h*.70,w*.25,h*.09,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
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
function drawAircraft(c,x,y,scale,color='#e7f2eb'){
 c.save();c.translate(x,y);c.scale(scale,scale);c.fillStyle='#213944';c.beginPath();c.moveTo(-33,0);c.lineTo(-15,-3);c.lineTo(-8,-11);c.lineTo(-3,-11);c.lineTo(-6,-3);c.lineTo(22,-1.5);c.lineTo(33,0);c.lineTo(22,1.5);c.lineTo(-6,3);c.lineTo(-3,11);c.lineTo(-8,11);c.lineTo(-15,3);c.lineTo(-28,6);c.lineTo(-33,5);c.lineTo(-30,1);c.closePath();c.fill();c.strokeStyle='#ffffffaa';c.lineWidth=1.1;c.stroke();c.restore();
}
function drawTrain(c,x,y,scale){
 c.save();c.translate(x,y);c.scale(scale,scale);c.fillStyle='#27343a';c.fillRect(-8,25,178,4);for(let i=0;i<3;i++){const bx=i*56;c.fillStyle=i===0?'#344e5a':'#38525c';c.fillRect(bx,1,51,24);c.fillStyle='#a5bdc0';for(let j=0;j<4;j++)c.fillRect(bx+5+j*11,5,7,8);c.fillStyle='#c2cec5';c.fillRect(bx+49,4,3,18);c.fillStyle='#151d21';for(const wx of [bx+10,bx+39]){c.beginPath();c.arc(wx,29,4,0,Math.PI*2);c.fill();}}c.fillStyle='#d3b86e';c.fillRect(0,23,163,2);c.restore();
}
function drawWings(c,cx,cy,progress){const p=Math.max(0,Math.min(1,progress)),span=18+100*p;for(const sign of [-1,1]){c.beginPath();c.moveTo(cx+sign*7,cy);c.lineTo(cx+sign*span,cy-30*p);c.lineTo(cx+sign*(span-8),cy-7*p);c.lineTo(cx+sign*8,cy+6);c.closePath();c.fillStyle='#b9d1d6';c.fill();c.strokeStyle='#e7f2ef';c.lineWidth=1.5;c.stroke();c.beginPath();c.moveTo(cx+sign*10,cy);c.lineTo(cx+sign*(span-9),cy-12*p);c.strokeStyle='#527b88';c.stroke();}}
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
 // Build all terrain materials once. Fine procedural strokes do not run on the camera clock.
 const rr=rng(741);
 box(c,0,0,VW,VH,grad(c,0,0,0,224,[[0,'#4686b4'],[.46,'#83b1d0'],[.76,'#b1d0de'],[1,'#e1e4d7']]));
 const sun=c.createRadialGradient(170,32,1,170,32,200);sun.addColorStop(0,'#fff6d265');sun.addColorStop(1,'#fff6d200');box(c,0,0,VW,220,sun);
 for(let j=0;j<9;j++){const x=rr()*VW,y=18+rr()*86;for(let i=0;i<8;i++){const X=x+i*15,Y=y+rr()*11,rx=22+rr()*38,ry=3+rr()*11;c.save();c.translate(X,Y);c.scale(1,ry/rx);const cloud=c.createRadialGradient(0,0,rx*.04,0,0,rx);cloud.addColorStop(0,'#fffcef78');cloud.addColorStop(.7,'#fffcef26');cloud.addColorStop(1,'#fffcef00');ellipse(c,0,0,rx,rx,cloud);c.restore();}}
 // Fine ridge control points and shaded rock faces create atmosphere and believable relief.
 function ridge(points,top,bottom,facets,seed){
  const r=rng(seed),shape=p=>{p.moveTo(-20,211);for(const q of points)p.lineTo(...q);p.lineTo(980,211);};
  path(c,grad(c,0,64,0,211,[[0,top],[1,bottom]]),shape);
  c.save();c.beginPath();shape(c);c.closePath();c.clip();
  for(let i=1;i<points.length-1;i++){const [x,y]=points[i],w=15+r()*65;poly(c,[[x,y],[x+w,y+15+r()*19],[x+w*1.6,198],[x+w*.15,198]],facets[i%facets.length]);}
  for(let i=0;i<190;i++){const x=r()*VW,y=82+r()*110;stroke(c,x,y,x+2+r()*13,y+1+r()*6,i%3?'#344d4920':'#e0e0cf2b',.5+r());}
  c.restore();
 }
 ridge([[-20,143],[39,119],[82,103],[126,128],[172,110],[205,78],[230,92],[252,88],[288,112],[327,106],[358,94],[388,118],[430,137],[488,126],[526,119],[577,96],[620,73],[635,82],[665,98],[711,113],[748,99],[780,86],[816,111],[850,124],[905,101],[980,89]],'#92aeb7','#a1b9bc',['#d2d6d22c','#54778d35'],19);
 ridge([[-20,155],[30,137],[70,121],[116,139],[153,151],[200,130],[258,108],[283,124],[335,150],[372,140],[420,132],[480,159],[521,142],[571,125],[610,136],[651,144],[699,117],[746,104],[777,117],[840,140],[915,123],[980,113]],'#678b88','#839d90',['#c1c9a83b','#3e656545'],23);
 ridge([[-20,168],[25,155],[77,139],[111,153],[168,168],[211,159],[257,148],[294,160],[335,172],[382,159],[440,151],[480,174],[530,166],[582,156],[645,164],[680,166],[730,155],[790,141],[827,148],[882,148],[928,155],[980,166]],'#527d66','#718c66',['#304f3c55','#a3ac6750'],29);
 box(c,0,HORIZON,VW,VH-HORIZON,grad(c,0,HORIZON,0,VH,[[0,'#9aa379'],[.12,'#8c9969'],[.42,'#79864f'],[.77,'#596d3e'],[1,'#344e33']]));
 // Meadows, terraces and straw-colored paths are baked into the static canvas.
 for(const side of [-1,1])for(let i=0;i<5;i++){const x=480+side*(85+i*105),y=180+i*5;path(c,i%2?'#b9ad7160':'#596e4750',p=>{p.moveTo(x,y);p.lineTo(x+side*100,y-1);p.lineTo(x+side*165,y+14+i*5);p.lineTo(x+side*25,y+9+i*3);});}
 for(let i=0;i<1850;i++){const y=178+rr()*207,x=rr()*VW,scale=(y-HORIZON)/180;ellipse(c,x,y,.6+scale*(1+rr()*8),.3+scale*(.4+rr()*2),['#324b2c2d','#c5b8783b','#b0aa6f35','#e0ce9b24','#4f693a38'][i%5]);}
 for(let i=0;i<280;i++){const x=rr()*VW,y=146+rr()*43;if(x>435&&x<525)continue;const h=1+rr()*7;ellipse(c,x,y,1+h*.85,h*.3,i%3===0?'#889969':i%3===1?'#42694a':'#5f8050');}
 // Village clusters: shaded stone facades, roof planes, windows, shutters and cypress outlines.
 function house(x,y,w,h){
  box(c,x,y,w,h,'#decba5');poly(c,[[x+w,y],[x+w*.74,y-4],[x+w*.74,y+h],[x+w,y+h]],'#ac9f85');
  poly(c,[[x-2,y],[x+w*.46,y-h*.47],[x+w+2,y]],'#a5684d');poly(c,[[x+w*.46,y-h*.47],[x+w+2,y],[x+w*.72,y]],'#824d3c');
  for(let i=0;i<2;i++){box(c,x+w*(.19+i*.40),y+h*.30,w*.13,h*.29,'#536862');box(c,x+w*(.16+i*.40),y+h*.30,w*.035,h*.29,'#82917b');}
  box(c,x+w*.44,y+h*.63,w*.13,h*.37,'#8a826b');
 }
 for(const v of [[100,156,18,10],[123,152,20,12],[145,160,20,11],[166,154,14,9],[185,160,12,8],[768,155,17,10],[791,160,13,9],[811,149,20,12],[833,157,24,12],[858,160,14,9]])house(...v);
 for(const [x,y,h] of [[91,166,14],[178,166,15],[758,166,18],[874,167,16]]){box(c,x,y-4,2,5,'#62553e');path(c,'#35583e',p=>{p.moveTo(x+1,y-h);p.quadraticCurveTo(x-6,y-2,x+1,y);p.quadraticCurveTo(x+7,y-2,x+1,y-h);});}
}
function makeCockpit(c){
 // Windscreen and tactile materials: satin trim, leather grain, layered instrument hood.
 const dark=grad(c,0,0,0,370,[[0,'#212a2e'],[.32,'#303b3f'],[.72,'#233038'],[1,'#141c22']]);
 box(c,0,0,960,12,'#20272c');
 path(c,dark,p=>{p.moveTo(0,0);p.lineTo(35,0);p.lineTo(119,335);p.lineTo(101,381);p.lineTo(0,349);});
 path(c,dark,p=>{p.moveTo(925,0);p.lineTo(960,0);p.lineTo(960,349);p.lineTo(859,381);p.lineTo(841,335);});
 stroke(c,35,7,115,336,'#778183',1.8);stroke(c,925,7,845,336,'#778183',1.8);
 stroke(c,7,20,80,330,'#152126',2);stroke(c,953,20,880,330,'#152126',2);
 // Top edge of a metallic bonnet with sculpted creases, windscreen reflections and wipers.
 path(c,grad(c,0,324,0,394,[[0,'#879ca4'],[.23,'#536c75'],[.48,'#3f5964'],[1,'#1b303a']]),p=>{p.moveTo(77,371);p.bezierCurveTo(235,335,342,334,480,334);p.bezierCurveTo(618,334,725,335,883,371);p.lineTo(960,401);p.lineTo(0,401);});
 path(c,'#c7dce015',p=>{p.moveTo(314,339);p.quadraticCurveTo(480,327,646,339);p.lineTo(729,354);p.quadraticCurveTo(480,343,231,354);});
 stroke(c,348,339,235,361,'#b7c9cd',1);stroke(c,612,339,725,361,'#b7c9cd',1);
 stroke(c,66,369,390,350,'#172a32',3);stroke(c,66,370,390,351,'#6b7b7f',1);
 stroke(c,896,369,564,350,'#172a32',3);stroke(c,896,370,564,351,'#6b7b7f',1);
 const dashShape=p=>{p.moveTo(0,368);p.bezierCurveTo(158,345,260,353,383,360);p.bezierCurveTo(590,359,771,345,960,368);p.lineTo(960,540);p.lineTo(0,540);};
 path(c,grad(c,0,350,0,504,[[0,'#526065'],[.12,'#38474f'],[.28,'#26343b'],[.58,'#18262d'],[1,'#10181d']]),dashShape);
 // Fine grain and seams are clipped to cached dash materials; no per-frame texture cost.
 c.save();c.beginPath();dashShape(c);c.closePath();c.clip();
 const r=rng(50872);
 for(let i=0;i<4100;i++){const x=r()*VW,y=351+r()*190;box(c,x,y,.55+r()*1.5,.4+r()*.5,i%2?'#d8dcdd0b':'#0000001a');}
 c.restore();
 const trimShape=p=>{p.moveTo(0,408);p.quadraticCurveTo(250,383,445,401);p.quadraticCurveTo(700,386,960,403);p.lineTo(960,438);p.quadraticCurveTo(720,415,445,433);p.quadraticCurveTo(250,420,0,445);};
 path(c,grad(c,0,393,0,445,[[0,'#85918f'],[.10,'#4e6465'],[.22,'#363f42'],[.7,'#17282d'],[1,'#31454a']]),trimShape);
 for(let i=0;i<100;i++){const x=i*9.7,y=400-8*Math.sin(x/960*Math.PI);stroke(c,x,y,x+4,y-.3,'#a8b7b54a',.8);}
 c.strokeStyle='#a5b1ad';c.lineWidth=1.5;c.beginPath();c.moveTo(0,409);c.quadraticCurveTo(250,384,445,402);c.quadraticCurveTo(700,387,960,404);c.stroke();
 // Contoured instrument binnacle with twin dial bezels and sunken glass.
 path(c,grad(c,0,348,0,451,[[0,'#424d53'],[.2,'#202a30'],[1,'#080e13']]),p=>{p.moveTo(96,467);p.bezierCurveTo(87,399,116,353,170,350);p.lineTo(327,350);p.bezierCurveTo(380,350,410,394,400,467);});
 rounded(c,109,365,280,94,15,'#56666d');rounded(c,112,368,274,88,13,'#17272d');rounded(c,117,373,264,78,10,grad(c,0,373,0,451,[[0,'#192a35'],[.5,'#07131d'],[1,'#101e25']]));
 // Passenger and center vents with a satin lip and individual louvers.
 for(const [x,w] of [[49,62],[438,67],[886,84]]){rounded(c,x-w/2,401,w,32,8,'#11191d');rounded(c,x-w/2+2,403,w-4,28,6,'#526267');rounded(c,x-w/2+5,406,w-10,23,4,'#101a1f');for(let i=0;i<4;i++){stroke(c,x-w/2+10,409+i*5,x+w/2-10,409+i*5,'#718087',1);stroke(c,x-w/2+10,410+i*5,x+w/2-10,410+i*5,'#1b282d',1);}rounded(c,x-4,410,8,13,2,'#8b9b9e');}
 // Floating infotainment frame and central console, lit warm metallic controls.
 rounded(c,475,369,252,131,12,'#080f15');rounded(c,479,373,244,123,10,'#728287');rounded(c,482,376,238,117,8,grad(c,0,376,0,493,[[0,'#182e38'],[.2,'#10252e'],[1,'#08171f']]));
 rounded(c,739,414,119,89,10,'#182429');rounded(c,742,417,113,83,8,'#576971');rounded(c,747,422,105,78,6,'#10232d');
 rounded(c,478,505,248,32,7,'#070e12');for(let i=0;i<7;i++){const x=487+i*34;rounded(c,x,510,29,18,4,grad(c,0,510,0,528,[[0,'#526367'],[1,'#233237']]));stroke(c,x+8,517,x+21,517,i===3?'#df9f78':'#b0c1be',1);}
 // Rear-view and side mirrors use explicitly illustrative views, not actual clearance.
 rounded(c,403,15,154,47,13,'#080f13');rounded(c,406,18,148,42,11,'#52646b');rounded(c,411,22,138,34,8,'#7f9da8');
 poly(c,[[412,56],[548,56],[504,36],[456,36]],'#3b494d');stroke(c,480,37,480,56,'#dedfd8',1);stroke(c,417,24,540,24,'#c2d0d44d',1);
 for(const x of [18,792]){rounded(c,x,267,150,71,18,'#0c161b');rounded(c,x+3,270,144,65,16,'#58686d');rounded(c,x+7,274,136,57,12,'#5d8291');box(c,x+11,286,128,45,'#8d9d7c');poly(c,[[x+11,331],[x+139,331],[x+93,286],[x+57,286]],'#454e50');stroke(c,x+57,287,x+11,331,'#c9d1c5',1);stroke(c,x+93,287,x+139,331,'#c9d1c5',1);stroke(c,x+13,276,x+130,276,'#d7e5df80',1);}
 // Realistic-size leather steering rim: lower part extends naturally beyond the field of view.
 const cx=249,cy=507;
 c.strokeStyle='#05090d';c.lineWidth=26;c.beginPath();c.ellipse(cx,cy,106,65,0,0,Math.PI*2);c.stroke();
 c.strokeStyle=grad(c,0,438,0,540,[[0,'#6a7274'],[.23,'#38464c'],[.53,'#242f35'],[1,'#141e22']]);c.lineWidth=20;c.beginPath();c.ellipse(cx,cy,106,65,0,0,Math.PI*2);c.stroke();
 c.strokeStyle='#9ca7a5';c.lineWidth=1.5;c.beginPath();c.ellipse(cx,cy,115,73,0,Math.PI+.18,2*Math.PI-.18);c.stroke();
 for(let i=0;i<35;i++){const a=Math.PI+.2+i*(Math.PI-.4)/34;const x=cx+99*Math.cos(a),y=cy+58*Math.sin(a);stroke(c,x,y,x+4*Math.cos(a),y+3*Math.sin(a),'#bdad9470',.85);}
 poly(c,[[144,486],[203,492],[230,521],[154,508]],'#131e23');poly(c,[[354,486],[295,492],[268,521],[344,508]],'#131e23');
 poly(c,[[148,488],[202,494],[220,514],[158,505]],'#4e5e62');poly(c,[[350,488],[296,494],[278,514],[340,505]],'#4e5e62');
 for(const x of [172,320]){rounded(c,x-15,493,30,13,3,'#19262d');stroke(c,x-8,499,x+8,499,'#b3c5c6',1);}
 rounded(c,201,487,96,60,23,grad(c,201,487,295,546,[[0,'#657178'],[.25,'#36464e'],[1,'#152127']]));
 rounded(c,208,495,82,44,17,'#24343b');rounded(c,237,506,24,12,5,'#aebfbe');txt(c,'DMS',249,515,8,'#263b3d');
}
function createScene(ctx,createCanvas){
 // Exactly two full-size raster layers, two tiny tree sprites and three mesh thumbnails.
 const layer=(w,h,fn)=>{const canvas=createCanvas(w,h),c=canvas.getContext('2d');fn(c);return canvas;};
 const landscape=layer(VW,VH,makeLandscape),cockpit=layer(VW,VH,makeCockpit);
 const trees=[0,1].map(i=>layer(96,116,c=>makeTree(c,i)));
 const vehicles=[-.2,0,.2].map(yaw=>layer(103,77,c=>draw(c,0,0,103,77,yaw)));
 function drawScene(s,a,quality='balanced',viewMode='cockpit',style={}){
  const q=profile(quality),cameraX=s.x*3.6,phase=s.roadPhaseM,pr=(x,z)=>projectRoad(x,z,cameraX),z0=NEAR,z1=FAR;
  ctx.save();ctx.setTransform(q.width/VW,0,0,q.height/VH,0,0);ctx.drawImage(landscape,0,0);
  const strip=(left,right,fill)=>poly(ctx,[pr(left,z1),pr(right,z1),pr(right,z0),pr(left,z0)],fill);
  const patch=(left,right,near,far,fill)=>poly(ctx,[pr(left,far),pr(right,far),pr(right,near),pr(left,near)],fill);
  // Paved shoulders with ochre verge and edge line; fog gives depth to the asphalt.
  strip(-8.1,8.1,'#b1a582');strip(-7.15,7.15,'#666e70');strip(-6.15,6.15,'#777e7a');
  strip(-ROAD_HALF,ROAD_HALF,grad(ctx,0,HORIZON,0,410,[[0,'#929992'],[.13,'#757c78'],[.48,'#565e60'],[1,'#3a4143']]));
  for(const side of [-1,1]){const x=side*6.28;strip(x-.05,x+.05,'#b9beb4');const kerb=side*7.42;strip(kerb-.08,kerb+.08,'#9c8b67');}
  // Longitudinal wear in wheel paths, subtle rather than distracting.
  for(const center of [-3.6,0,3.6]){strip(center-.91,center-.49,'#212a2b10');strip(center+.49,center+.91,'#212a2b10');strip(center-.1,center+.10,'#b7bdb40a');}
  for(const side of [-1,1]){const edge=side*ROAD_HALF;strip(edge-.045,edge+.045,'#f2f1e7');}
  for(const z of recycledDepths(phase,12,21,6)){let end=Math.min(FAR,z+5.0);if(end>z)for(const x of [-1.8,1.8])patch(x-.055,x+.055,z,end,'#f6f5eb');}
  // Sparse deterministic surface seams (phase-locked and no per-frame random generator).
  for(const z of recycledDepths(phase,30,9,13)){if(z<110){patch(-ROAD_HALF,ROAD_HALF,z,z+.035,'#1c272531');patch(-ROAD_HALF,ROAD_HALF,z+.035,z+.055,'#b1b8b21f');}}
  // Roadside gravel and verge details follow the same closed phase. Eco omits the decorative tufts.
  if(quality==='balanced')for(const z of recycledDepths(phase,12,21,4)){if(z>92)continue;for(const side of [-1,1]){const x=side*7.62,near=Math.max(z0,z-.2),far=Math.min(FAR,z+.3);patch(x-.24,x+.24,near,far,'#514c342d');const [u,v]=pr(side*8.15,z),h=FOCAL*.14/z;stroke(ctx,u-h,v,u+h*.15,v-h*2.2,'#53643e',Math.max(.5,h*.25));stroke(ctx,u+h,v,u+h*.15,v-h*1.5,'#79804e',Math.max(.5,h*.18));}}
  // A second, sparser line of trees supplies depth/parallax in balanced mode.
  if(quality==='balanced')for(const z of recycledDepths(phase,60,5,39)){for(const side of [-1,1]){const n=Math.floor((phase+z)/60)%20,variant=n%2;const [x,y]=pr(side*(20+(n%3)*3),z),h=(4.8+variant*.8)*FOCAL/z,w=h*96/116;if(x+w>=0&&x-w<=VW)ctx.drawImage(trees[variant],x-w/2,y-h,w,h);}}
  // Guardrail rails are static world-space bands, posts and reflectors recycle.
  for(const side of [-1,1]){const x=side*7.1;strip(x-.075,x+.075,'#424e4a');const railPoint=(h,z)=>{const [u,v]=pr(x,z);return [u,v-h*FOCAL/z];};poly(ctx,[railPoint(.63,FAR),railPoint(.86,FAR),railPoint(.86,NEAR),railPoint(.63,NEAR)],'#717f7b');poly(ctx,[railPoint(.76,FAR),railPoint(.86,FAR),railPoint(.86,NEAR),railPoint(.76,NEAR)],'#c0cac4');}
  for(const z of recycledDepths(phase,20,13,9))for(const side of [-1,1]){const [x,y]=pr(side*7.1,z),h=.85*FOCAL/z,w=Math.max(1,.10*FOCAL/z);box(ctx,x-w/2,y-h,w,h,'#7f8e89');box(ctx,x-w/2,y-h,w,Math.max(1,h*.26),'#e4e8df');}
  // Fixed object budget; eco sparsifies the same recycled world without changing lane geometry.
  const spacing=quality==='eco'?40:30;const depths=recycledDepths(phase,spacing,Math.ceil(FAR/spacing)+1,17);
  for(let i=0;i<depths.length;i++){const z=depths[i],segment=(Math.floor((phase+z)/spacing))%(1200/spacing);for(const side of [-1,1]){const variant=(segment+(side===1?2:0))%3===0?1:0;const [x,y]=pr(side*(10.3+(segment%4)*1.6),z),h=(variant===1?5.5:6.5)*FOCAL/z,w=h*96/116;if(x+w<0||x-w>VW||y-h>VH)continue;ellipse(ctx,x,y,w*.43,Math.max(1,w*.09),'#26372555');ctx.drawImage(trees[variant],x-w/2,y-h,w,h);}}
  if(viewMode==='cockpit')ctx.drawImage(cockpit,0,0);
  const left=s.indicator==='left',right=s.indicator==='right';
  // Dynamic mirror indicator is intentionally an alert cue, not a sensor interpretation.
  for(const [x,side,active] of [[18,'L',left],[792,'R',right]]){const dashPhase=phase%12;for(let i=0;i<3;i++){const u=(i*4+dashPhase)%12/12,y=287+u*u*40;stroke(ctx,x+75,y,x+75,y+2+u*5,'#ecebe0',1+u*.6);}rounded(ctx,x+9,278,22,18,6,active?'#ba9c52':'#233943');txt(ctx,side,x+20,291,11,active?'#17232a':'#d7e5df');if(active){stroke(ctx,x+16,331,x+132,331,'#f4cc71',3);}}
  // Train overtake, drift, wing deployment and takeoff are stylized simulation-only effects.
  const stunt=s.stuntSequence,stuntPhase=stunt?.phase;
  if(stunt&&(stuntPhase==='train_approach'||stuntPhase==='train_overtake')){
   const k=Math.min(1,stunt.elapsedMs/2800),tx=820-320*k,ty=198+16*k,scale=.48+.42*k;
   drawTrain(ctx,tx,ty,scale);
   rounded(ctx,331,111,298,25,7,'#10232bd9');txt(ctx,'TRAIN OVERTAKE  |  SIMULATION',480,128,11,'#e3f2ef');
  }else if(stuntPhase==='drift'){
   rounded(ctx,355,111,250,25,7,'#5d331ed9');txt(ctx,'DRIFT  |  SIMULATION',480,128,12,'#ffe2a1');
   for(let i=0;i<5;i++){stroke(ctx,372+i*18,425+i*2,340+i*18,430+i*2,'#d7e5df75',2);}
  }else if(stuntPhase==='wings_deploy'){
   rounded(ctx,343,111,274,25,7,'#17384bd9');txt(ctx,'WINGS DEPLOYING  |  SIMULATION',480,128,11,'#d2f3ff');
  }else if(stuntPhase==='takeoff'||stuntPhase==='airborne'){
   rounded(ctx,352,111,256,25,7,'#17384bd9');txt(ctx,'AIRBORNE  |  SIMULATION',480,128,11,'#d2f3ff');
   for(let i=0;i<5;i++)stroke(ctx,380+i*32,164,368+i*32,184,'#f1f7f359',1);
  }
  if(viewMode==='thirdPerson'){
   const takeoff=stuntPhase==='takeoff'?Math.min(1,(stunt.elapsedMs-5600)/2600):stuntPhase==='airborne'?1:0;
   const drifting=stuntPhase==='drift'?Math.sin(stunt.elapsedMs/85)*.30:stuntPhase==='takeoff'?.18:0;
   const y=347-takeoff*158,scale=1-takeoff*.28,cx=480,cy=y+48*scale;
   ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.translate(-cx,-cy);
   draw(ctx,cx-105,y,210,157,drifting,{...style,background:false});
   if(stuntPhase==='wings_deploy'||stuntPhase==='takeoff'||stuntPhase==='airborne'){
    const wingProgress=stuntPhase==='wings_deploy'?Math.min(1,(stunt.elapsedMs-4200)/1400):1;
    drawWings(ctx,cx,cy+18,wingProgress);
   }
   if(stuntPhase==='airborne')stroke(ctx,cx-90,cy+18,cx+90,cy+18,'#d7e6ea80',2);
   ctx.restore();
  }
  // Digital speed, transmission gear and an engine-speed bar that turns red near redline.
  const speedText=s.speedKmh<100000000?Math.round(s.speedKmh).toLocaleString('en-US'):Number(s.speedKmh).toExponential(2);txt(ctx,speedText,249,416,speedText.length>8?22:speedText.length>6?30:42,'#f1f8f6');txt(ctx,'km/h',249,430,11,'#b6cbcc');
  ctx.strokeStyle='#3d535a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(249,410,108,31,0,Math.PI*1.06,Math.PI*1.94);ctx.stroke();
  ctx.strokeStyle='#77e0bd';ctx.beginPath();ctx.ellipse(249,410,108,31,0,Math.PI*1.06,Math.PI*(1.06+.88*Math.min(1,s.speedKmh/650)));ctx.stroke();
  txt(ctx,'◀',144,416,17,left?'#83e3a8':'#456461');txt(ctx,'▶',354,416,17,right?'#83e3a8':'#456461');
  rounded(ctx,371,396,69,50,7,'#102027');txt(ctx,'SPORT',405,407,8,'#a8c0c2');txt(ctx,String(s.gear),405,434,23,'#edf6ef');txt(ctx,'DCT',405,444,8,'#a8c0c2');
  rounded(ctx,145,443,209,7,3,'#293b40');rounded(ctx,145,443,209*Math.min(1,s.engineRpm/s.redlineRpm),7,3,s.engineRpm>s.redlineRpm*.88?'#df735d':'#62d9b4');txt(ctx,Math.round(s.engineRpm).toLocaleString('en-US')+' RPM',250,466,9,'#b6cbcc');
  txt(ctx,'SIMULATED VEHICLE',500,395,11,'#84aab5','left');txt(ctx,s.paused?'PAUSED':'DRIVE',706,395,11,s.paused?'#c3c4b8':'#7de3bd','right');
  for(let i=0;i<3;i++){rounded(ctx,511+i*59,407,51,36,6,i===s.lane?'#2b8e82':'#263943');txt(ctx,String(i+1),536+i*59,431,16,i===s.lane?'#effaf5':'#82999f');}
  txt(ctx,`Lane ${s.lane+1} / 3`,500,467,12,'#c7dce0','left');txt(ctx,s.indicator?`${s.indicator.toUpperCase()} CHECK`:'NO MANEUVER',706,467,11,s.indicator?'#f2ce7d':'#92adb4','right');
  ctx.drawImage(vehicles[left?0:right?2:1],749,423);txt(ctx,'SIM VIEW',800,513,10,'#b5cbcb');
  if(a&&a.key!=='NORMAL'&&!s.paused){const color=a.severity==='danger'?'#942537':a.severity==='fault'?'#303a45':'#765521';rounded(ctx,211,70,538,34,8,color);txt(ctx,a.title.toUpperCase(),480,92,14,'#fff');}
  ctx.restore();
 }
 return {draw:drawScene,cacheCount:7,width:VW,height:VH};
}
const api={draw,drawVehicle:(ctx,x,y,w,h,style={})=>draw(ctx,x,y,w,h,-.75,{...style,background:true}),faceCount:faces.length,viewTransform,createScene,RenderBudget,profile,resolveQuality,projectRoad,recycledDepths,NEAR,FAR};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSVehicle=api;
})(globalThis);
