'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{summarizeStress}=require('./summarize_portrait_stress.cjs');
function fixture(){return {schema:'dms-replay-trace-1',mode:'replay',overflow:false,pending:false,interruptions:[],rows:Array.from({length:601},(_,i)=>({t:i*50,obs:'forward',calibrated:true,reason:'forward'}))};}
test('complete nominal timeline',()=>{let r=summarizeStress(fixture());a.ok(r.phases.every(p=>p.forwardFraction===1&&p.unobservedFraction===0));});
test('unknown and unobserved are not silently excluded',()=>{let t=fixture();t.rows=t.rows.filter(r=>r.t<6000||r.t>=6500);for(let r of t.rows)if(r.t>=7000&&r.t<7500){r.obs='unknown';r.reason='ambiguous_gaze';}let p=summarizeStress(t).phases[1];a.equal(p.coverageMs.unknown,500);a.equal(p.coverageMs.unobserved,550);a.equal(p.coverageMs.forward,3950);});
test('missing tail remains unobserved',()=>{let t=fixture();t.rows=t.rows.filter(r=>r.t<=26000);let p=summarizeStress(t).phases.at(-1);a.equal(p.coverageMs.unobserved,2000);});
