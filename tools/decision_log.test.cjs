'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Engine}=require('../src/core.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../src/app.js'),'utf8');
function harness(){
 const showSource=source.split('\n').find(l=>l.startsWith('function show(r,'));
 const setTextSource=source.split('\n').find(l=>l.startsWith('function setText('));
 assert.ok(showSource&&setTextSource);
 const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,{dataset:{},replaceChildren(){}});return elements.get(id)};
 const document={createElement:()=>({})};
 const bridge=[];const runtime=new Function('$','document','simulatorPublish',`let mode='manual',prevState='',log=[];${setTextSource};${showSource};return {show,events:()=>log.slice().reverse(),setMode:m=>mode=m};`)($,document,(zone,r)=>bridge.push([zone,r.state]));
 return {...runtime,$,bridge};
}
test('same state and speed but changed reason creates an event',()=>{
 const h=harness(),engine=new Engine();
 const r=engine.step('unknown',0,null);
 h.show(r);h.show(r);
 assert.equal(h.events().length,1);
 h.show(engine.fail('Injected ambiguous geometry','UNKNOWN'));
 assert.equal(h.events().length,2);
 assert.equal(h.events()[1].reason,'Injected ambiguous geometry');
 assert.equal(h.$('reason').textContent,'Injected ambiguous geometry');
 assert.deepEqual(h.bridge,[['unknown','UNKNOWN'],['unknown','UNKNOWN'],['unknown','UNKNOWN']]);
});
test('timer snapshots agree with engine and UI; unchanged timer alone is not a transition',()=>{
 const h=harness(),e=new Engine();let r;
 for(let t=0;t<=3100;t+=100){r=e.step('away',t,{kmh:50,atMs:t});h.show(r)}
 const warning=h.events().find(x=>x.state==='DISTRACTED');
 assert.equal(warning.awayMs,3000);assert.equal(warning.cumulativeMs,3000);assert.equal(warning.closureMs,0);
 assert.equal(h.$('away').textContent,'3.10');assert.equal(h.$('cumulative').textContent,'3.10');assert.equal(h.$('closure').textContent,'0.00');
 assert.equal(h.events().filter(x=>x.state==='DISTRACTED').length,1);
 assert.ok(Number.isFinite(Date.parse(warning.time)));
});
test('source changes retained, bounded export contains no raw frame fields',()=>{
 const h=harness(),e=new Engine();
 const r=e.step('forward',0,{kmh:50,atMs:0});
 h.setMode('camera');h.show(r);h.setMode('video');h.show(r);
 assert.deepEqual(h.events().map(x=>x.mode),['camera','video']);
 for(let i=0;i<120;i++)h.show({...r,reason:'test reason '+i});
 assert.equal(h.events().length,100);
 for(const x of h.events())assert.deepEqual(Object.keys(x).sort(),['activeWarning','awayMs','closureMs','criticalMs','cumulativeLimitMs','cumulativeMs','mode','potentialMs','reason','speedKmh','speedSource','speedStatus','state','time','warningMs'].sort());
});

test('frame-owned bridge publishing renders UNKNOWN without a duplicate message',()=>{
 const h=harness(),engine=new Engine();
 const r=engine.step('unknown',0,null);
 h.show(r,false);
 assert.equal(h.$('state').textContent,'UNKNOWN');
 assert.deepEqual(h.bridge,[]);
 h.show(engine.fail('Stream stopped','FAULT'));
 assert.deepEqual(h.bridge,[['unknown','FAULT']]);
});
