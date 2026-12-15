'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{check}=require('./check_multiface_control.cjs');
function fixture(){
 const common={schema:'dms-replay-trace-1',mode:'replay',overflow:false,pending:false,inputSha256:'fixture',applicationSha256:'app'};
 const rows=zone=>Array.from({length:360},(_,i)=>{const t=i*50,pre=t<5000,duo=t>=5000&&t<10000,good=pre||(zone==='left'&&duo);return {t,calibrated:good,obs:good?'forward':'unknown',reason:good?'forward':duo?'multiple_faces':'driver_outside_zone'};});
 return [{...common,zone:'all',rows:rows('all')},{...common,zone:'left',rows:rows('left')}];
}
test('expected two-face control passes',()=>a.equal(check(...fixture()).verdict,'PASS_SYNTHETIC_MULTIFACE_CONTROL_ONLY'));
test('missing driver or silent recovery blocks',()=>{let [x,y]=fixture();y.rows.find(r=>r.t===11000).obs='forward';a.throws(()=>check(x,y));[x,y]=fixture();y.rows.find(r=>r.t===14000).calibrated=true;a.throws(()=>check(x,y));});
test('input mismatch or undetected second face blocks',()=>{let [x,y]=fixture();y.inputSha256='other';a.throws(()=>check(x,y));[x,y]=fixture();x.rows.forEach(r=>r.reason='no_face');a.throws(()=>check(x,y));});

test('undersampled phase remains blocked and early return cannot hide false classification',()=>{let [x,y]=fixture();y.rows=y.rows.filter(r=>r.t<13500||r.t>=17500);a.throws(()=>check(x,y));[x,y]=fixture();y.rows.find(r=>r.t===13100).obs='forward';a.throws(()=>check(x,y));});
