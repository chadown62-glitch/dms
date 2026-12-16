'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {normalizeSnapshot,makeXlsx}=require('./regenerate.cjs');
const load=()=>JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'snapshot.json'),'utf8'));
const sheet=(m,n)=>m.sheets.find(s=>s.name===n).rows;
test('normalization is idempotent and workbook deterministic',()=>{const a=normalizeSnapshot(load());assert.deepEqual(normalizeSnapshot(JSON.parse(JSON.stringify(a))),a);assert.deepEqual(makeXlsx(a),makeXlsx(a));});
test('a Jira test status change propagates without asserting new evidence',()=>{const m=load(),jira=sheet(m,'Jira').find(r=>r[0]==='SCRUM-73');jira[2]='À faire';const evidence=sheet(m,'Tests')[0][5];normalizeSnapshot(m);assert.equal(sheet(m,'Tests')[0][4].v,'À faire');assert.equal(sheet(m,'Matrice TC')[24][1].v,'À faire');assert.equal(sheet(m,'Tracabilite')[0][6].v,sheet(m,'Matrice TC')[0].slice(1).filter((v,i)=>v===1&&sheet(m,'Matrice TC')[24][i+1].v==='Terminé').length);assert.equal(sheet(m,'Tests')[0][5],evidence)});
test('inconsistent cross-reference is rejected',()=>{const m=load();sheet(m,'Tracabilite')[0][4]='TC-02 / SCRUM-74';assert.throws(()=>normalizeSnapshot(m),/Forward trace mismatch/)});
test('duplicate Jira identifier is rejected',()=>{const m=load();sheet(m,'Jira')[1][0]=sheet(m,'Jira')[0][0];assert.throws(()=>normalizeSnapshot(m),/Invalid Jira snapshot/)});
test('provisional requirements are not automatically approved',()=>{const m=load(),before=sheet(m,'Tracabilite').map(r=>r[11]);normalizeSnapshot(m);assert.deepEqual(sheet(m,'Tracabilite').map(r=>r[11]),before)});

test('lifecycle first tab covers all 29 requirements and all 134 Jira items',()=>{
 const m=normalizeSnapshot(load());assert.equal(m.sheets[0].name,'Lifecycle Trace');assert.equal(sheet(m,'Lifecycle Trace').length,29);assert.equal(sheet(m,'Jira Reverse').length,134);
 assert.equal(sheet(m,'Jira Reverse').filter(r=>r[3]!=='DMS').length,4);assert.ok(sheet(m,'Jira Reverse').filter(r=>r[3]==='DMS').every(r=>r[5]||r[6]||r[7]||r[8]));
 assert.ok(sheet(m,'Lifecycle Trace').slice(0,17).every(r=>r[5].startsWith('SWREQ-')&&r[6].includes('ARCH:')&&r[13].includes('TC-')));
 assert.ok(sheet(m,'Lifecycle Trace').slice(17,24).filter(r=>!['R20','R22'].includes(r[0])).every(r=>r[13].startsWith('No formal TC')));
});
test('all repository work-product paths are registered exactly once',()=>{
 const m=normalizeSnapshot(load());const tracked=require('node:child_process').execFileSync('git',['ls-files'],{cwd:require('node:path').join(__dirname,'../..'),encoding:'utf8'}).trim().split('\n').sort();
 assert.deepEqual(sheet(m,'Artifact Register').map(r=>r[0]).sort(),tracked);
});
test('lifecycle reverse links and Jira statuses derive without fabricating acceptance',()=>{
 const m=load();sheet(m,'Jira').find(r=>r[0]==='SCRUM-28')[2]='En cours';normalizeSnapshot(m);
 assert.ok(sheet(m,'Lifecycle Trace').find(r=>r[0]==='R02')[9].includes('SCRUM-28 (En cours)'));
 assert.equal(sheet(m,'Jira Reverse').find(r=>r[0]==='SCRUM-28')[2],'En cours');
 assert.ok(sheet(m,'Lifecycle Trace').find(r=>r[0]==='R02')[18].includes('non établie'));
});
test('missing artifact or invalid Jira reference blocks generation',()=>{
 let m=load();m.lifecycle.groups[0].paths.pop();assert.throws(()=>normalizeSnapshot(m),/artifact inventory incomplete/);
 m=load();m.lifecycle.groups[0].jira+=' SCRUM-9999';assert.throws(()=>normalizeSnapshot(m),/unknown Jira/);
});

test('simulator scope is traced but never accepted by planning',()=>{const m=normalizeSnapshot(load());assert.equal(sheet(m,'Simulator Requirements').length,5);assert.equal(sheet(m,'Simulator Tests').length,7);assert.equal(sheet(m,'Tests').length,23);assert.equal(sheet(m,'Simulator Tests').filter(r=>r[5]==='Not executed').length,1);assert.ok(sheet(m,'Lifecycle Trace').slice(24).every(r=>r[18].includes('approval pending')));assert.ok(sheet(m,'Lifecycle Trace').slice(24,26).every(r=>r[15].includes('EV-SIM-ALPHA')));assert.ok(sheet(m,'Lifecycle Trace').slice(24).every(r=>r[15].includes('EV-SIM-INT')));assert.ok(sheet(m,'Simulator Tests').find(r=>r[0]==='TC-30')[5]==='Not executed');});
