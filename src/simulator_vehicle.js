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
const api={draw,faceCount:faces.length,viewTransform};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DMSVehicle=api;
})(globalThis);
