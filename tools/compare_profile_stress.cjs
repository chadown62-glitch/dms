'use strict';
const assert=require('node:assert/strict');
const {summarizeStress}=require('./summarize_portrait_stress.cjs');
function compare(native,reduced){
 for(const [t,p] of [[native,'native'],[reduced,'480']]){
  assert.equal(t.inputProfile,p);assert.equal(t.backend,'CPU');assert.equal(t.zone,'all');assert.equal(t.speedKmh,50);
  assert.ok(t.inferenceInputSize&&t.inferenceInputSize.width===Number(p==='native'?640:480)&&t.inferenceInputSize.height===Number(p==='native'?480:360));
 }
 for(const k of ['inputSha256','applicationSha256','sourceCommit']){
  assert.ok(typeof native[k]==='string'&&native[k].length>0);assert.equal(native[k],reduced[k]);
 }
 const a=summarizeStress(native),b=summarizeStress(reduced),failures=[];
 for(const [profile,r] of [['native',a],['480',b]])for(const p of r.phases){
  if(p.coverageMs.unknown>0||p.coverageMs.away>0||p.coverageMs.closed>0)failures.push(profile+' '+p.condition+': non-forward observations');
  if(p.unobservedFraction>.02+1e-10)failures.push(profile+' '+p.condition+': >2% unobserved duration');
 }
 return {schema:'dms-profile-stress-screen-1',verdict:failures.length?'FAIL_OR_INSUFFICIENT_COVERAGE':'SCREEN_PASS_REVIEW_REQUIRED',failures,native:a.phases,reduced:b.phases,limitations:'One transformed still photo, not independent human gaze ground truth. Provisional 2% per-phase missing-time screening margin, not target acceptance. No physical or performance qualification.'};
}
module.exports={compare};
if(require.main===module){
 const fs=require('node:fs');const r=compare(...process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8'))));console.log(JSON.stringify(r,null,2));if(r.failures.length)process.exitCode=1;
}
