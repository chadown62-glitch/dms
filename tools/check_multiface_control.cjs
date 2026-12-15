'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function check(a,b){
 for(const [t,zone] of [[a,'all'],[b,'left']]){
  assert.equal(t.schema,'dms-replay-trace-1');assert.equal(t.mode,'replay');assert.equal(t.zone,zone);
  assert.equal(t.overflow,false);assert.equal(t.pending,false);
 }
 assert.equal(a.inputSha256,b.inputSha256);assert.equal(a.applicationSha256,b.applicationSha256);
 function part(t,start,end){const r=t.rows.filter(x=>x.t>=start&&x.t<end);assert.ok(r.length>=10,`Insufficient observations: zone=${t.zone}, phase=${start}-${end} ms, frames=${r.length}`);return r;}
 function fraction(r,p){return r.filter(p).length/r.length;}
 const strictPre=part(a,3500,4900),strictDual=part(a,6000,9500);
 const zonePre=part(b,3500,4900),zoneDual=part(b,6000,9500),zoneAbsent=part(b,11000,12500),zoneReturn=part(b,13500,17500),zoneReturnAll=b.rows.filter(x=>x.t>=13000&&x.t<17500);
 assert.ok(fraction(strictPre,x=>x.calibrated&&x.obs==='forward')>=.8,'Strict reference failed');
 assert.ok(fraction(zonePre,x=>x.calibrated&&x.obs==='forward')>=.8,'Zone reference failed');
 assert.ok(fraction(strictDual,x=>x.reason==='multiple_faces'&&x.obs==='unknown')>=.8,'Two-face detection not established');
 assert.ok(fraction(zoneDual,x=>x.calibrated&&x.obs==='forward')>=.8,'Bystander disturbed left zone');
 assert.ok(zoneAbsent.every(x=>x.obs==='unknown'&&!x.calibrated),'Missing driver incorrectly classified or calibration retained');
 assert.ok(zoneReturnAll.every(x=>x.obs==='unknown'&&!x.calibrated),'Silent calibration after driver disappearance');
 return {verdict:'PASS_SYNTHETIC_MULTIFACE_CONTROL_ONLY',strictMultipleFraction:fraction(strictDual,x=>x.reason==='multiple_faces'),zoneForwardFraction:fraction(zoneDual,x=>x.calibrated&&x.obs==='forward'),samples:{strictDual:strictDual.length,zoneDual:zoneDual.length,absent:zoneAbsent.length,returned:zoneReturn.length},limitations:'Two copies of one still image, not independent drivers or identity verification. Fractions count evaluated samples, not elapsed time.'};
}
module.exports={check};
if(require.main===module)console.log(JSON.stringify(check(...process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));
