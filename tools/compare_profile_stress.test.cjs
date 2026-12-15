'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{compare}=require('./compare_profile_stress.cjs');
function fixture(p){
 return {schema:'dms-replay-trace-1',mode:'replay',inputProfile:p,backend:'CPU',zone:'all',speedKmh:50,inferenceInputSize:p==='native'?{width:640,height:480}:{width:480,height:360},sourceCommit:'commit',inputSha256:'clip',applicationSha256:'app',overflow:false,pending:false,interruptions:[],rows:Array.from({length:601},(_,i)=>({t:i*50,obs:'forward',calibrated:true,reason:'forward'}))};
}
test('matched stress controls require review',()=>a.equal(compare(fixture('native'),fixture('480')).verdict,'SCREEN_PASS_REVIEW_REQUIRED'));
test('unknown or false off-center is never hidden',()=>{let b=fixture('480');b.rows[100].obs='unknown';a.equal(compare(fixture('native'),b).verdict,'FAIL_OR_INSUFFICIENT_COVERAGE');b.rows[100].obs='away';a.equal(compare(fixture('native'),b).verdict,'FAIL_OR_INSUFFICIENT_COVERAGE')});
test('gaps and wrong input size block',()=>{let b=fixture('480');b.rows=b.rows.filter(r=>r.t<6000||r.t>=6500);a.equal(compare(fixture('native'),b).verdict,'FAIL_OR_INSUFFICIENT_COVERAGE');b.inferenceInputSize.width=640;a.throws(()=>compare(fixture('native'),b))});
