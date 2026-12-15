'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PipelineMetrics}=require('../src/core.js');
test('empty metrics do not invent throughput or exposure latency',()=>{const p=new PipelineMetrics('camera');const s=p.snapshot();assert.equal(s.processedFrames,0);assert.equal(s.averageProcessedFps,null);assert.equal(s.captureToResultMs,null);assert.equal(s.inference,null)});
test('known rate and latency distributions',()=>{const p=new PipelineMetrics('video');for(let i=0;i<101;i++)assert.equal(p.record(i*40,5+i/10,10+i/10),true);const s=p.snapshot();assert.equal(s.averageProcessedFps,25);assert.equal(s.processedFrames,101);assert.equal(s.elapsedMs,4000);assert.equal(s.inference.p50Ms,10);assert.equal(s.inference.p95Ms,14.5);assert.equal(s.callbackToDecision.maxMs,20)});
test('bounded latest-sample window; counts all processed frames',()=>{const p=new PipelineMetrics('camera',3);for(let i=0;i<10;i++)p.record(i*20,i,i+1);const s=p.snapshot();assert.equal(s.processedFrames,10);assert.equal(s.latencySampleCount,3);assert.equal(s.inference.p50Ms,8);assert.equal(s.inference.maxMs,9);assert.equal(s.averageProcessedFps,50)});
test('invalid durations and nonmonotonic clocks rejected without polluting metrics',()=>{const p=new PipelineMetrics('camera');p.record(10,2,3);for(const row of [[9,2,3],[11,4,3],[11,-1,3],[NaN,2,3],[11,2,Infinity]])assert.equal(p.record(...row),false);const s=p.snapshot();assert.equal(s.processedFrames,1);assert.equal(s.rejectedMeasurements,5);assert.equal(s.averageProcessedFps,null)});
test('same rounded wall timestamp accepted without dividing by zero',()=>{const p=new PipelineMetrics('camera');p.record(5,0,0);p.record(5,0,0);assert.equal(p.snapshot().averageProcessedFps,null);assert.equal(p.snapshot().processedFrames,2)});

test('counts skipped browser presentations without claiming sensor loss',()=>{
 const p=new PipelineMetrics('camera');p.record(0,10,12,100);p.record(50,11,14,102);p.record(100,9,13,105);
 const s=p.snapshot();assert.equal(s.presentationIntervals,2);assert.equal(s.skippedPresentations,3);assert.equal(s.presentationSkipFraction,.6);assert.equal(s.otherProcessing.p50Ms,3);
});
test('unknown, repeated and reset counters do not fabricate skipped frames',()=>{
 const p=new PipelineMetrics('video');p.record(0,1,2,100);p.record(30,1,2,null);p.record(60,1,2,1000);p.record(90,1,2,1000);p.record(120,1,2,1);p.record(150,1,2,2);
 const s=p.snapshot();assert.equal(s.presentationIntervals,1);assert.equal(s.skippedPresentations,0);assert.equal(s.presentationDiscontinuities,3);assert.equal(s.presentationSkipFraction,0);
});
test('unsupported presentation counters remain unavailable',()=>{
 const p=new PipelineMetrics('camera');p.record(0,2,3);p.record(33,2,3);
 assert.equal(p.snapshot().skippedPresentations,null);assert.equal(p.snapshot().presentationSkipFraction,null);
});
test('rejected latency measurement does not advance presentation baseline',()=>{
 const p=new PipelineMetrics('camera');p.record(0,2,3,1);assert.equal(p.record(10,4,3,2),false);p.record(30,2,3,3);
 assert.equal(p.snapshot().skippedPresentations,1);
});

const {processingFresh}=require('../src/core.js');
test('processing deadline rejects stale, invalid and negative elapsed time',()=>{
 for(const t of [0,33,349,350])assert.equal(processingFresh(t),true);
 for(const t of [350.001,500,NaN,Infinity,-1])assert.equal(processingFresh(t),false);
});
