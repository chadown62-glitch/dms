'use strict';
// A synthetic stimulus made from a real portrait. This tests adapter/decision
// continuity, not human occlusion accuracy or driver behavior.
const fs=require('node:fs'),assert=require('node:assert/strict');
const t=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(t.schema,'dms-replay-trace-1');assert.equal(t.overflow,false);assert.equal(t.pending,false);
const rows=t.rows;
const pre=rows.filter(r=>r.t>=3500&&r.t<4900),hidden=rows.filter(r=>r.t>=5300&&r.t<6900),returned=rows.filter(r=>r.t>=7500&&r.t<10000);
for(const [name,r] of [['before',pre],['hidden',hidden],['returned',returned]])assert.ok(r.length>=5,name+' lacks samples');
assert.ok(pre.some(r=>r.calibrated&&r.obs==='forward'),'No established reference before occlusion');
assert.ok(hidden.every(r=>r.obs==='unknown'),'Classified face during full occlusion');
assert.ok(hidden.some(r=>!r.calibrated),'Prolonged disappearance failed to invalidate calibration');
assert.ok(returned.every(r=>!r.calibrated&&r.obs==='unknown'),'Silent recalibration after face loss');
assert.ok(returned.some(r=>r.reason==='calibration_required'),'No detected return of face');
console.log(JSON.stringify({verdict:'PASS_SYNTHETIC_OCCLUSION_CONTROL_ONLY',preFrames:pre.length,hiddenFrames:hidden.length,returnedFrames:returned.length}));
