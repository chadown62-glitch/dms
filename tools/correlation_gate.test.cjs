'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{screen}=require('./correlation_gate.cjs');
const base={realInference:true,commit:'a'.repeat(40),runtimeDigest:'b'.repeat(64),modelDigest:'c'.repeat(64),captureDigest:'d'.repeat(64),evaluationWindow:'0-60000',configDigest:'e'.repeat(64),platformDigest:'f'.repeat(64),backend:'CPU',durationMs:60000,unknownFraction:0,unobservedFraction:0,avoidableUnknownFraction:0,callbackP95Ms:25,fps:32,missedCritical:0,falseForwardWhenUnobservable:0};
const fixture=()=>({schema:'dms-correlation-1',pairs:Array.from({length:3},(_,i)=>({id:String(i),condition:'nominal',kind:'nominal',independentLabelsReviewed:true,sameFramesReviewed:true,fullCoverageReviewed:true,live:{...base,captureDigest:String(i+1).repeat(64),source:'physical_camera',runId:'l'+i},replay:{...base,captureDigest:String(i+1).repeat(64),source:'recorded_replay',runId:'r'+i}}))});
test('matched nominal evidence remains review required',()=>a.equal(screen(fixture()).verdict,'SCREEN_PASS_REVIEW_REQUIRED'));
test('3% lab vs 50% physical is failure',()=>{let f=fixture();f.pairs[0].live.unknownFraction=.5;f.pairs[0].replay.unknownFraction=.03;a.equal(screen(f).verdict,'FAIL')});
test('cloud comparison cannot pass physical target screen',()=>{let f=fixture();f.pairs[0].replay.platformDigest='0'.repeat(64);a.equal(screen(f).verdict,'BLOCKED')});
test('same poor performance still fails',()=>{let f=fixture();f.pairs[0].live.fps=f.pairs[0].replay.fps=19;a.equal(screen(f).verdict,'FAIL')});
test('missing data and duplicate runs fail closed',()=>{let f=fixture();delete f.pairs[0].live.callbackP95Ms;f.pairs[1].live.runId=f.pairs[0].live.runId;a.equal(screen(f).verdict,'BLOCKED')});
test('false forward cannot be hidden',()=>{let f=fixture();f.pairs[1].live.falseForwardWhenUnobservable=1;a.equal(screen(f).verdict,'FAIL')});
test('event denominator and missing onset cannot pass',()=>{let f=fixture();f.pairs.forEach(p=>p.kind='events');a.equal(screen(f).verdict,'BLOCKED')});
test('one trial does not establish correlation',()=>{let f=fixture();f.pairs.pop();a.equal(screen(f).verdict,'BLOCKED')});

test('zero avoidable UNKNOWN cannot contradict nominal total UNKNOWN',()=>{let f=fixture();f.pairs[0].live.unknownFraction=f.pairs[0].replay.unknownFraction=.01;a.equal(screen(f).verdict,'FAIL')});
test('equally bad event performance is not acceptable',()=>{let f=fixture();f.eventAcceptance={reviewed:true,minRecall:.9,minPrecision:.9,minExpectedEvents:10};for(let p of f.pairs){p.kind='events';p.matchedOnsetErrorP95Ms=10;for(let s of [p.live,p.replay])Object.assign(s,{recall:.5,precision:.5,expectedEvents:20,warningOnsets:20})}a.equal(screen(f).verdict,'FAIL');delete f.eventAcceptance;a.equal(screen(f).verdict,'BLOCKED')});
test('nominal and event repeats are not pooled',()=>{let f=fixture();f.pairs[0].kind='events';let r=screen(f);a.equal(r.verdict,'BLOCKED')});

test('same recording with new IDs cannot masquerade as independent repeats',()=>{
 const f=fixture();
 for(const p of f.pairs){p.live.captureDigest=p.replay.captureDigest=f.pairs[0].live.captureDigest;}
 const r=screen(f);a.equal(r.verdict,'BLOCKED');a.equal(r.conditions['nominal / nominal'],1);a.ok(r.blocked.some(x=>x.includes('Duplicate capture')));
});
test('run ID cannot be reused across physical and replay roles',()=>{
 const f=fixture();f.pairs[1].replay.runId=f.pairs[0].live.runId;
 a.equal(screen(f).verdict,'BLOCKED');
});
test('one pair cannot use the same physical and replay ID',()=>{
 const f=fixture();f.pairs[1].replay.runId=f.pairs[1].live.runId;
 a.equal(screen(f).verdict,'BLOCKED');
});
test('same captures may be compared under separate named conditions',()=>{
 const f=fixture();const extra=f.pairs.map((p,i)=>({...p,id:'480-'+i,condition:'480',live:{...p.live,runId:'480-l'+i,configDigest:'1'.repeat(64)},replay:{...p.replay,runId:'480-r'+i,configDigest:'1'.repeat(64)}}));
 f.pairs.push(...extra);a.equal(screen(f).verdict,'SCREEN_PASS_REVIEW_REQUIRED');
});
