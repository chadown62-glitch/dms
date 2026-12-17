'use strict';
const uniq=a=>[...new Set(a)],split=s=>uniq(String(s??'').match(/SCRUM-\d+/g)??[]),tcs=s=>uniq(String(s??'').match(/TC-\d\d/g)??[]),join=a=>uniq(a).join('; ');
function reqs(s){const a=[];for(const m of String(s??'').matchAll(/R(\d\d)(?:[–-]R?(\d\d))?/g))for(let i=Number(m[1]);i<=Number(m[2]??m[1]);i++)a.push('R'+String(i).padStart(2,'0'));return uniq(a)}
function deriveLifecycle(m){
 const d=m.lifecycle,ok=(b,msg)=>{if(!b)throw Error('Lifecycle: '+msg)};ok(d&&Array.isArray(d.paths),'missing configuration');
 const sheet=n=>m.sheets.find(s=>s.name===n).rows,jira=sheet('Jira'),rqs=sheet('Exigences'),tr=sheet('Tracabilite'),tests=sheet('Tests'),arch=sheet('Architecture'),iface=sheet('Interfaces'),risks=sheet('Risques');
 const J=new Map(jira.map(r=>[r[0],r])),R=new Map(rqs.map(r=>[r[0],r])),T=new Map(tests.map(r=>[r[0],r])),P=new Set(d.paths),S=new Map(d.software),A=new Map();
 ok(P.size===d.paths.length&&S.size===17&&d.alloc.length===R.size,'invalid dimensions');
 for(const g of d.groups)for(const p of g.paths){ok(P.has(p)&&!A.has(p),'unknown or duplicate artifact '+p);const rs=reqs(g.req),js=split(g.jira);ok(rs.length&&js.length,'unlinked artifact '+p);for(const r of rs)ok(R.has(r),'invalid requirement '+r);for(const j of js)ok(J.has(j),'unknown Jira '+j);A.set(p,{...g,rs,js});}ok(A.size===P.size,'artifact inventory incomplete');
 const links=[],seen=new Set(),E=new Set(d.evidence.map(e=>e[0])),known=new Set([...R.keys(),...J.keys(),...T.keys(),...P,...E,...d.needs.map(n=>n[0]),...d.software.map(x=>x[1].split(' ')[0]),...arch.map(a=>'ARCH:'+a[0]),...iface.map(i=>i[0]),...risks.map(k=>k[0])]);
 const link=(a,rel,b,grade,basis)=>{ok(known.has(a)&&known.has(b),'dangling edge '+a+' → '+b);const k=[a,rel,b].join('\0');if(!seen.has(k)){seen.add(k);links.push([a,rel,b,grade,basis])}};
 for(const n of d.needs){for(const r of reqs(n[5]))link(n[0],'motivates',r,'Derived / review','Reconstructed from recorded scope; not approved need');for(const j of split(n[3]))link(n[0],'source work item',j,'Derived / review','Need source');}
 for(const [j,rs,b] of d.shared)for(const r of reqs(rs))link(r,'governed/supporting item',j,'Derived / review',b);
 for(const e of d.evidence){for(const r of reqs(e[6]))link(r,'has evidence record',e[0],'Recorded / limited',e[5]);for(const t of tcs(e[7]))link(t,'evidence relates to',e[0],'Recorded / limited',e[5]);for(const j of split(e[8]))link(j,'evidence relates to',e[0],'Recorded / limited',e[5]);}
 const rows=[];
 for(let i=0;i<rqs.length;i++){
  const r=rqs[i],x=tr[i],id=r[0],key=r[1],a=d.alloc[i],draft=S.get(id),isBase=i<17;
  ok(x[0]===id&&x[1]===key&&J.has(key),'catalogue mismatch '+id);link(id,'tracked by',key,'Recorded','Existing requirement/Jira catalogue');
  const needs=d.needs.filter(n=>reqs(n[5]).includes(id));ok(needs.length,'no parent need '+id);
  const blocks=arch.filter(k=>reqs(k[5]).includes(id)&&!k[0].startsWith('ENG-')).map(k=>'ARCH:'+k[0]);
  if(isBase)ok(blocks.length&&draft,'missing software/architecture allocation '+id);
  const ifs=a[0].split(' ').map(k=>'IF-'+k.padStart(2,'0')),rr=a[4].split(' ');
  if(draft){const sid=draft.split(' ')[0];link(id,'allocated to',sid,'Draft / review','Alias of draft SW-xx in ASPICE plan; not architecture ID');for(const b of blocks)link(sid,'allocated to component',b,'Derived / review','Architecture requirement allocation');}
  else for(const b of blocks)link(id,'related component',b,'Derived / review','Proposal, not approved implementation');
  for(const k of ifs)link(id,'interface allocation',k,'Derived / review','Interface catalogue');for(const k of rr)link(id,'risk relates to',k,'Derived / review','Risk register');
  const dev=split(x[2]),ivv=split(x[3]),tc=tcs(x[4]);for(const k of dev)link(id,'delivery item',k,'Recorded','Existing delivery mapping');for(const k of ivv)link(id,'verification item',k,'Recorded','Existing IVV mapping');
  const epics=uniq([...dev,...ivv].flatMap(k=>{let p=J.get(k)?.[4];const seen=new Set();while(p&&J.has(p)&&!seen.has(p)){seen.add(p);const parent=J.get(p);if(/^EP-/.test(parent[1]))return [p];p=parent[4]}return []}));
  for(const k of epics)link(id,'epic scope',k,'Derived / hierarchy','Jira parent snapshot');
  const testRows=tc.map(t=>{const q=T.get(t);ok(q&&reqs(q[3]).includes(id),'reverse TC mismatch '+t);link(id,'verified by',t,'Recorded','Matrice TC and Tests');link(t,'tracked by',q[1],'Recorded','Test catalogue');const files=d.tcMap[Number(t.slice(3))-1];ok(files&&files.length,'missing test work products '+t);for(const p of files)link(t,'verification work product',p,'Derived / review','Test code or planned protocol; not execution proof');return q});
  ok(!isBase||testRows.length,'baseline without test '+id);
  const files=uniq(tc.flatMap(t=>d.tcMap[Number(t.slice(3))-1]));const ev=d.evidence.filter(e=>reqs(e[6]).includes(id)).map(e=>e[0]);const shared=d.shared.filter(y=>reqs(y[1]).includes(id)).map(y=>y[0]);
  const implementation=uniq(String(x[8]).match(/(?:src|tests|tools|docs)\/[A-Za-z0-9_./-]+\.(?:js|cjs|py|md|html)/g)??[]);for(const p of implementation){ok(P.has(p),'legacy work product missing '+p);link(id,'legacy work product',p,'Recorded / limited','Existing trace matrix; see scope and limitations');}
  rows.push([id,key,J.get(key)[2],join(needs.map(n=>n[0])),r[4],draft??'Not allocated — proposed gap',join(blocks),join(ifs),join(epics),join(dev.map(k=>k+' ('+J.get(k)[2]+')')),a[1],join(implementation.filter(p=>p.startsWith('src/')||p.startsWith('tools/')||p.startsWith('docs/'))),join(ivv),testRows.length?join(testRows.map(t=>t[0]+' / '+t[1]+' ('+J.get(t[1])[2]+')')):'No formal TC — proposal',join(files),join(ev),a[2],x[7],x[11]+'; '+a[3],join(rr),join(shared)]);
 }
 const artifacts=[...A.entries()].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(([p,g])=>{const l=links.filter(l=>l[2]===p);const direct=uniq(l.flatMap(x=>R.has(x[0])?[x[0]]:T.has(x[0])?reqs(T.get(x[0])[3]):[]));return [p,g.kind,g.phase,join(g.rs),join(direct),join(g.js),join(l.filter(x=>T.has(x[0])).map(x=>x[0])),g.relation,d.reference]});
 const reverse=jira.map(j=>{const k=j[0],l=links.filter(x=>x[0]===k||x[2]===k),nodes=uniq(l.flatMap(x=>[x[0],x[2]])),rs=nodes.filter(x=>R.has(x)),tc=nodes.filter(x=>T.has(x));for(const t of tc)rs.push(...reqs(T.get(t)[3]));const files=uniq([...nodes.filter(x=>P.has(x)),...artifacts.filter(a=>split(a[5]).includes(k)).map(a=>a[0]),...tc.flatMap(t=>d.tcMap[Number(t.slice(3))-1])]);const outside=j[3]!=='DMS';ok(outside||rs.length||tc.length||files.length||nodes.some(x=>E.has(x)),'untraced DMS Jira '+k);return [k,j[1],j[2],j[3],j[4],join(rs.sort()),join(tc),join(files),join(nodes.filter(x=>E.has(x))),join(l.map(x=>x[1]))||'Shared work product support / scope',outside?'Explicit exclusion — owner disposition required':'Mapped; not accepted by linkage']});
 const defs=[
 ['Lifecycle Trace',['System req ID','Requirement Jira','Jira status','Stakeholder need IDs (derived)','System requirement / proposal (source)','Software requirement (draft)','Architecture blocks','Interface IDs (derived)','Epics (derived)','Development work items + status','Detailed design / implementation unit','Implementation / design paths','IVV work items','Test case / Jira / status','Verification work products','Evidence IDs','Closure gates','IVV responsibility','Approval / remaining gap','Risks','Cross-cutting Jira'],[12,15,14,20,42,42,25,19,24,35,46,42,24,35,48,30,17,27,46,15,36],rows],
 ['Artifact Register',['Artifact path (stable ID)','Type','Lifecycle process','Requirement scope (group)','Specific requirement trace (derived/recorded)','Jira work items (group)','TC associations','Relationship / evidence limit','Inventory baseline'],[52,25,25,30,32,35,24,42,42],artifacts],
 ['Jira Reverse',['Jira work item','Summary','Current status','Scope','Parent (snapshot)','Requirements (reverse)','Tests (reverse)','Artifact paths (reverse)','Evidence IDs','Relation types','Disposition'],[15,44,14,14,15,30,25,55,28,36,37],reverse],
 ['Need Register',['Need ID','Stakeholder need (derived)','Description','Source Jira','Source work products','System requirement IDs','Approval'],[12,38,58,35,48,34,30],d.needs.map(n=>[...n,'Derived from recorded scope; review required'])],
 ['Evidence Register',['Evidence ID','Record','Version / source identity','Source references','Observed result','Limit / acceptance','Related requirements','Related tests','Related Jira'],[23,38,48,65,58,52,30,34,35],d.evidence],
 ['Trace Links',['From artifact ID','Relation','To artifact ID','Link status','Basis / limitation'],[45,33,45,24,60],links],
 ['V-cycle map',['Process','Lifecycle activity / work product','Jira work items / ranges','Disposition (ASPICE plan snapshot)'],[23,65,44,40],d.process]
 ];
 for(const [n,h,w,r] of defs)ok(h.length===w.length&&r.every(x=>x.length===h.length),'sheet shape '+n);
 const names=new Set(defs.map(x=>x[0]));m.sheets=[...defs.map(([name,headers,widths,rows])=>({name,headers,widths,rows})),...m.sheets.filter(x=>!names.has(x.name))];return m;
}
function makeTraceMarkdown(m){
 const s=n=>m.sheets.find(s=>s.name===n),esc=x=>String(x??'').replace(/\|/g,'\\|').replace(/\n/g,' '),table=(headers,rows)=>'| '+headers.map(esc).join(' | ')+' |\n| '+headers.map(()=> '---').join(' | ')+' |\n'+rows.map(r=>'| '+r.map(esc).join(' | ')+' |').join('\n')+'\n';
 const l=s('Lifecycle Trace'),a=s('Artifact Register'),j=s('Jira Reverse'),v=s('V-cycle map'),n=s('Need Register'),e=s('Evidence Register');
 return '# End-to-end lifecycle traceability — DMS Studio RC1\n\nGenerated from docs/stage/snapshot.json. Inventory reference: \`'+m.lifecycle.reference+'\`. Jira snapshot: '+m.asOf+'. Current work-product paths include this documentation update. **Links are not proof of acceptance.** Jira status, software execution, physical validation and supervisor approval remain distinct. SWREQ-xx aliases existing draft software SW-xx IDs; ARCH:SW-xx identifies pre-existing architecture blocks. Nxx are reconstructed stakeholder needs, not a signed requirements baseline. Group scope links are supporting associations, not requirement-specific implementation proof. No fabricated test IDs, real-speed implementation or approval. Private Jira URLs and raw participant data are omitted.\n\n## Master lifecycle chain (first table)\n\n'+table(['Req / Jira / status','Need','System requirement','Draft software requirement','Architecture / interfaces','Epics / delivery','Implementation / paths','Verification Jira / TC','Verification work products','Evidence IDs','Gate / disposition'],l.rows.map(r=>[[r[0],r[1],r[2]].join(' / '),r[3],r[4],r[5],r[6]+' / '+r[7],r[8]+' / '+r[9],r[10]+' / '+r[11],r[12]+' / '+r[13],r[14],r[15],r[16]+' — '+r[18]]))+'\n## Stakeholder needs\n\n'+table(n.headers,n.rows)+'\n## Lifecycle process map\n\n'+table(v.headers,v.rows)+'\n## Evidence register\n\n'+table(e.headers,e.rows)+'\n## Artifact inventory ('+a.rows.length+' repository files)\n\n'+table(a.headers.slice(0,8),a.rows.map(r=>r.slice(0,8)))+'\n## Reverse Jira trace ('+j.rows.length+' work items)\n\n'+table(j.headers.filter((_,i)=>i!==7),j.rows.map(r=>r.filter((_,i)=>i!==7)))+'\nThe complete [Excel register](stage/DMS_Suivi_Stage.xlsx) opens on Lifecycle Trace. It includes a filterable Artifact Register, Jira Reverse with artifact paths, Need Register, Evidence Register, Trace Links, V-cycle map, original catalogues and binary requirement-to-test matrix. Regenerate with \`node docs/stage/regenerate.cjs\`. The stage CI checks references, coverage, deterministic XLSX and this Markdown.\n';
}

function extendSimulator(m){
 const d=m.lifecycle.simulator;if(!d)return m;
 const sh=n=>m.sheets.find(s=>s.name===n),J=new Map(sh('Jira').rows.map(r=>[r[0],r])),rows=sh('Lifecycle Trace').rows,links=sh('Trace Links').rows,plan=d.plan;
 const ok=(v,msg)=>{if(!v)throw Error('Simulator: '+msg)},reqIds=new Set([...rows.map(r=>r[0]),...d.requirements.map(r=>r[0])]),testIds=new Map(d.tests.map(t=>[t[0],t]));
 const known=new Set([...reqIds,...J.keys(),...testIds.keys(),...d.needs.map(n=>n[0]),...d.requirements.map(r=>r[4].split(' ')[0]),...sh('Architecture').rows.map(r=>'ARCH:'+r[0]),...sh('Interfaces').rows.map(r=>r[0]),plan,...(d.foundation?.paths??[]),...(d.foundation?['EV-SIM-ALPHA']:[])]);
 const add=(a,rel,b)=>{ok(known.has(a)&&known.has(b),'dangling planned link '+a+' → '+b);if(!links.some(x=>x[0]===a&&x[1]===rel&&x[2]===b))links.push([a,rel,b,'Planned / draft','Simulator extension; no implementation, test execution or approval']);};
 const status=k=>{ok(J.has(k),'missing Jira '+k);return J.get(k)[2]},fmt=k=>k+' ('+status(k)+')',tcLabel=t=>t[0]+' / '+fmt(t[1])+' — planned';
 ok(d.requirements.length===5&&d.tests.length===7&&J.size===d.jiraCount,'unexpected catalogue size');
 for(const n of d.needs){for(const r of n[5].split(' '))add(n[0],'motivates',r);for(const j of split(n[3]))add(n[0],'source work item',j);}
 for(const t of d.tests){add(t[0],'tracked by',t[1]);add(t[0],'verification work product',plan);for(const r of t[2].split(' '))add(r,'planned verification',t[0]);}
 for(const r of d.requirements){
  const [id,key,ns,requirement,sw,blocks,ifs,epics,dev,detail,tc,limit]=r,swid=sw.split(' ')[0];
  ok(ns.split(' ').every(n=>d.needs.some(x=>x[0]===n&&x[5].split(' ').includes(id))),'need coverage '+id);
  add(id,'tracked by',key);add(id,'allocated to',swid);for(const b of blocks.split(' '))add(swid,'allocated to component',b);for(const i of ifs.split(' '))add(id,'interface allocation',i);
  for(const k of epics)add(id,'epic scope',k);for(const k of dev)add(id,'delivery item',k);for(const k of ['SCRUM-121','SCRUM-122'])add(id,'verification item',k);add(id,'planned work product',plan);
  const ts=tc.map(t=>{const x=testIds.get(t);ok(x&&x[2].split(' ').includes(id),'test reverse mismatch '+id);return tcLabel(x)});
  rows.push([id,key,status(key),ns,requirement,sw,blocks,ifs,join(epics),join(dev.map(fmt)),detail,plan,'SCRUM-121; SCRUM-122',join(ts),plan,'Not executed','G1 G2 G3 G4 G5','Proposed engineering / IVV roles','Draft, approval pending; '+limit,'Extension risk review pending','SCRUM-14; SCRUM-17; SCRUM-110']);
 }
 for(const [id,t,epic,dev,need] of [['R20','TC-27','SCRUM-108',['SCRUM-115','SCRUM-116'],'N09'],['R22','TC-28','SCRUM-109',['SCRUM-117','SCRUM-118','SCRUM-119'],'N10']]){
  const r=rows.find(x=>x[0]===id);r[3]=join([r[3],need]);r[8]=join([r[8],epic]);r[9]=join([r[9],...dev.map(fmt)]);r[13]=tcLabel(testIds.get(t))+'; not baseline';r[14]=plan;r[18]+='; extension verification planned, approval pending';add(id,'epic scope',epic);for(const k of dev)add(id,'delivery item',k);
 }
 sh('Need Register').rows.push(...d.needs);
 sh('V-cycle map').rows=[...sh('V-cycle map').rows,['SYS.1–VAL.1 extension','Simulator planning / proposed design / planned verification','SCRUM-107–134','Draft; no code or test result']];
 const ar=sh('Artifact Register').rows.find(r=>r[0]===plan);ar[4]=join([...d.requirements.map(r=>r[0]),'R20','R22']);ar[6]=join(d.tests.map(t=>t[0]));
 for(const r of sh('Jira Reverse').rows){
  const matches=links.filter(l=>l[0]===r[0]||l[2]===r[0]),nodes=uniq(matches.flatMap(l=>[l[0],l[2]])),tc=nodes.filter(n=>testIds.has(n));
  const ids=uniq([...nodes.filter(n=>reqIds.has(n)),...tc.flatMap(t=>testIds.get(t)[2].split(' '))]);
  if(ids.length)r[5]=join([...(String(r[5]).match(/R\d\d/g)??[]),...ids]);if(tc.length)r[6]=join([...(String(r[6]).match(/TC-\d\d/g)??[]),...tc]);
  if(Number(r[0].slice(6))>=107){r[7]=plan;r[9]='Planned scope / work item; see Trace Links';r[10]='Planned — no acceptance';ok(r[5]||r[6]||r[7],'unmapped Jira '+r[0])}
 }
 if(d.foundation){
  const f=d.foundation,ev='EV-SIM-ALPHA',basis='Foundation-stage evidence only: native Node and Chromium PASS; physical endurance and camera synchronization open; actual 3D geometry was not present at foundation stage';
  const register=sh('Artifact Register').rows;
  for(const p of f.paths){
   const a=register.find(r=>r[0]===p);ok(a,'missing foundation artifact '+p);
   a[3]='R25; R26';a[4]='R25; R26';a[6]=p.startsWith('tests/')||p.startsWith('.github/')?'TC-24; TC-25':'';
   a[7]=basis;
   for(const id of ['R25','R26'])links.push([id,'partial implementation / supporting work product',p,'Implemented alpha',basis]);
   if(a[6])for(const id of ['TC-24','TC-25'])links.push([id,'partial verification work product',p,'Executed partial',basis]);
  }
  const es=sh('Evidence Register');
  es.rows=[...es.rows,[ev,'Simulator foundation CI',f.reference,f.run,'11 deterministic tests + Chromium smoke passed; 30 simulated minutes',basis,'R25 R26','TC-24 TC-25','SCRUM-111 SCRUM-112 SCRUM-113 SCRUM-114 SCRUM-128 SCRUM-129']];
  for(const id of ['R25','R26','TC-24','TC-25','SCRUM-111','SCRUM-112','SCRUM-113','SCRUM-114','SCRUM-128','SCRUM-129'])links.push([id,'has partial evidence',ev,'Recorded / limited',basis]);
  for(const r of rows.filter(r=>['R25','R26'].includes(r[0]))){r[11]=join([plan,...f.paths]);r[14]=join([plan,...f.paths.filter(p=>p.startsWith('tests/')||p.startsWith('.github/'))]);r[15]=ev;r[18]+='; '+basis;}
  for(const r of sh('Jira Reverse').rows.filter(r=>['SCRUM-111','SCRUM-112','SCRUM-113','SCRUM-114','SCRUM-128','SCRUM-129'].includes(r[0]))){r[7]=join([plan,...f.paths]);r[8]=ev;r[9]='Partial implemented alpha; see Trace Links';r[10]='In progress; full acceptance open';}
 }
 if(d.integrated){
  const v=d.integrated,ev=v.evidence,basis=v.limit,register=sh('Artifact Register').rows;
  const reqMap={
   R25:['src/simulator_vehicle.js','src/simulator_ui.js','Simulator.html','docs/SIMULATOR_INTEGRATION.md'],
   R26:['src/simulator_core.js','src/simulator_ui.js','src/app.js','docs/SIMULATOR_INTEGRATION.md'],
   R27:['src/core.js','src/simulator_supervision.js','src/simulator_ui.js','src/app.js','docs/SIMULATOR_INTEGRATION.md'],
   R28:['Simulator.html','src/simulator_ui.js','src/simulator_supervision.js','docs/SIMULATOR_INTEGRATION.md'],
   R29:['src/app.js','DMS.html','src/simulator_ui.js','src/simulator_supervision.js','Launch_DMS.command','Launch_Simulator.command','docs/SIMULATOR_INTEGRATION.md']};
  const verification=['tests/simulator_core.test.cjs','tests/simulator_supervision.test.cjs','tests/simulator_browser_test.py','.github/workflows/simulator.yml'];
  const testsByReq={R25:['TC-24'],R26:['TC-25'],R27:['TC-26','TC-27'],R28:['TC-28'],R29:['TC-29']};
  for(const p of v.paths)ok(register.some(a=>a[0]===p),'missing integrated artifact '+p);
  const related=['SCRUM-111','SCRUM-112','SCRUM-113','SCRUM-114','SCRUM-115','SCRUM-116','SCRUM-117','SCRUM-118','SCRUM-119','SCRUM-120','SCRUM-121','SCRUM-128','SCRUM-129','SCRUM-130','SCRUM-131','SCRUM-132','SCRUM-133'];
  sh('Evidence Register').rows.push([ev,'Integrated simulator local software campaign',v.reference,'docs/SIMULATOR_INTEGRATION.md; tests/simulator_supervision.test.cjs',v.result,basis,'R25 R26 R27 R28 R29','TC-24 TC-25 TC-26 TC-27 TC-28 TC-29',join(related)]);
  for(const id of Object.keys(reqMap)){
   const r=rows.find(x=>x[0]===id);r[11]=join([plan,...reqMap[id]]);r[14]=join([plan,...verification]);r[15]=join([...(id==='R25'||id==='R26'?['EV-SIM-ALPHA']:[]),ev]);r[13]=r[13].replaceAll(' — planned',' — partial software evidence');if(id==='R29')r[13]=r[13].replace('TC-30 / '+fmt('SCRUM-134')+' — partial software evidence','TC-30 / '+fmt('SCRUM-134')+' — not executed');r[18]+='; '+basis;
   for(const p of reqMap[id]){const a=register.find(a=>a[0]===p);a[4]=join([...(String(a[4]).match(/R\d\d/g)??[]),id]);links.push([id,'implemented work product',p,'Implemented preview',basis]);}
   links.push([id,'has partial evidence',ev,'Recorded / limited',basis]);
   for(const tc of testsByReq[id]){links.push([tc,'has partial evidence',ev,'Recorded / limited',basis]);for(const p of verification)links.push([tc,'verification work product',p,'Partial',basis]);}
  }
  for(const r of sh('Jira Reverse').rows.filter(r=>related.includes(r[0]))){r[7]=join([plan,...v.paths]);r[8]=join([...(r[8]?[r[8]]:[]),ev]);r[9]='Integrated preview; see Trace Links';r[10]=status(r[0])==='Terminé'?'Software story closed; physical/requirement acceptance open':'Partial local software evidence; acceptance open';links.push([r[0],'has partial evidence',ev,'Recorded / limited',basis]);}
  sh('V-cycle map').rows.push(['SWE.3–SWE.6 extension','Simulator implementation and deterministic local verification','SCRUM-111–121; SCRUM-128–133','Partial software evidence; physical validation and approval open']);
 }
 const defs=[
 ['Simulator Requirements',['ID','Jira','Needs','Draft requirement','Software allocation','Architecture','Interfaces','Epics','Development','Implementation plan','Tests','Acceptance gap','Jira status'],[12,15,20,50,45,25,20,24,32,42,24,45,14],d.requirements.map(r=>[...r.slice(0,7),join(r[7]),join(r[8]),r[9],join(r[10]),r[11],status(r[1])])],
 ['Simulator Tests',['ID','Jira','Requirement IDs','Planned procedure / criteria','Jira status','Execution'],[12,15,24,70,14,24],d.tests.map(t=>[...t,status(t[1]),d.integrated&&t[0]!=='TC-30'?'Partial local software evidence':'Not executed'])]
 ];
 const names=new Set(defs.map(x=>x[0]));m.sheets=m.sheets.filter(s=>!names.has(s.name));for(const [name,headers,widths,rows] of defs)m.sheets.push({name,headers,widths,rows});return m;
}

module.exports={deriveLifecycle:m=>extendSimulator(deriveLifecycle(m)),makeTraceMarkdown};
