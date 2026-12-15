'use strict';
// Documentation tool only; does not execute or modify the DMS.
const fs=require('node:fs');const path=require('node:path');const {deriveLifecycle,makeTraceMarkdown}=require('./lifecycle.cjs');

function normalizeSnapshot(m){
 if(m.schema!=='dms-stage-tracker-1'||!Array.isArray(m.sheets))throw Error('Unknown snapshot schema');
 const bySheet=new Map(m.sheets.map(s=>[s.name,s]));
 if(bySheet.size!==m.sheets.length)throw Error('Duplicate sheet');
 const sheet=n=>{const s=bySheet.get(n);if(!s||!Array.isArray(s.rows)||!s.rows.every(r=>r.length===s.headers.length))throw Error('Invalid sheet '+n);return s;};
 const j=sheet('Jira').rows,req=sheet('Exigences').rows,tc=sheet('Tests').rows,tr=sheet('Tracabilite').rows,matrix=sheet('Matrice TC'),pilot=sheet('Pilotage').rows;
 const allowed=new Set(['Terminé','En cours','À faire']),status=new Map(j.map(r=>[r[0],r[2]]));
 if(j.length!==(m.lifecycle?.simulator?.jiraCount??106)||status.size!==j.length||j.some(r=>!/^SCRUM-\d+$/.test(r[0])||!allowed.has(r[2])))throw Error('Invalid Jira snapshot');
 if(req.length!==24||tc.length!==23||tr.length!==24||matrix.rows.length!==25||matrix.headers.length!==24)throw Error('Requirement/test catalogue dimensions changed; review schema');
 const requireStatus=k=>{if(!status.has(k))throw Error('Missing Jira reference '+k);return status.get(k);};
 const end=j.length+1;const statusCell=(row,key)=>({f:'INDEX(Jira!$C$2:$C$'+end+',MATCH(B'+row+',Jira!$A$2:$A$'+end+',0))',v:requireStatus(key)});
 const count=s=>j.filter(r=>r[2]===s).length;
 const indicator=(name,v)=>{const r=pilot.find(x=>x[0]===name);if(!r||!r[1]||typeof r[1].f!=='string')throw Error('Missing indicator '+name);r[1].v=v;};
 for(const p of pilot)if(p[1]&&typeof p[1].f==='string')p[1].f=p[1].f.replace(/Jira!([AC])2:\1\d+/g,(_,c)=>'Jira!'+c+'2:'+c+end);
 indicator('Tickets total',j.length);indicator('Terminés',count('Terminé'));indicator('En cours',count('En cours'));indicator('À faire',count('À faire'));indicator('Avancement Jira',count('Terminé')/j.length);
 indicator('Tests clôturés',tc.filter(r=>requireStatus(r[1])==='Terminé').length);
 for(let i=0;i<tc.length;i++){
  const t=tc[i],id='TC-'+String(i+1).padStart(2,'0');
  if(t[0]!==id||matrix.headers[i+1]!==id)throw Error('Test order or identifier mismatch');
  const expected=matrix.rows.slice(0,24).filter(r=>r[i+1]===1).map(r=>r[0]);
  if(JSON.stringify(expected)!==JSON.stringify(t[3].match(/R\d\d/g)??[]))throw Error('Reverse trace mismatch '+id);
  t[4]=statusCell(i+2,t[1]);
  matrix.rows[24][i+1]={f:'Tests!E'+(i+2),v:requireStatus(t[1])};
 }
 for(let i=0;i<req.length;i++){
  const r=req[i],t=tr[i],row=matrix.rows[i],id='R'+String(i+1).padStart(2,'0');
  if(r[0]!==id||t[0]!==id||row[0]!==id||t[1]!==r[1]||row.slice(1).some(v=>v!==0&&v!==1))throw Error('Requirement order or matrix mismatch '+id);
  if(!t[7]||!r[8])throw Error('Missing verification role '+id);
  const links=tc.filter((x,k)=>row[k+1]===1);
  if(i<17&&!links.length)throw Error('Mandatory requirement without test '+id);
  const expectedLinks=links.map(x=>x[0]+' / '+x[1]).join('; ');
  if(t[4]!==expectedLinks)throw Error('Forward trace mismatch '+id);
  r[6]=statusCell(i+2,r[1]);t[10]=statusCell(i+2,r[1]);
  t[2]=t[2].replace(/SCRUM-\d+ \([^)]+\)/g,x=>{const key=x.match(/SCRUM-\d+/)[0];return key+' ('+requireStatus(key)+')'});
  for(const key of (t[2]+' '+t[3]).match(/SCRUM-\d+/g)??[])requireStatus(key);
  t[5].v=links.length;t[6].v=links.filter(x=>requireStatus(x[1])==='Terminé').length;
 }
 return deriveLifecycle(m);
}

function makeXlsx(manifest){
 const esc=x=>String(x??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const col=i=>{let s="";for(let n=i+1;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
 const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main",rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships",pns="http://schemas.openxmlformats.org/package/2006/relationships",xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',files={};
 files["[Content_Types].xml"]=xml+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${manifest.sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
 files["_rels/.rels"]=xml+`<Relationships xmlns="${pns}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 files["xl/workbook.xml"]=xml+`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${manifest.sheets.map((s,i)=>`<sheet name="${esc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
 files["xl/_rels/workbook.xml.rels"]=xml+`<Relationships xmlns="${pns}">${manifest.sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${manifest.sheets.length+1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`;
 const fonts=`<fonts count="3"><font><sz val="11"/><name val="Calibri"/><color rgb="FF24364A"/></font><font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font><font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF0A7669"/></font></fonts>`,fills=`<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${["17364D","EAF3F8","E1F4E9","FFF1D6"].map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join("")}</fills>`;
 const xf=(font,fill,num=0,center=false)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment vertical="center" wrapText="1"${center?' horizontal="center"':""}/></xf>`;
 files["xl/styles.xml"]=xml+`<styleSheet xmlns="${ns}">${fonts}${fills}<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xf(0,0)}${xf(1,2,0,true)}${xf(0,3)}${xf(2,4)}${xf(0,5)}${xf(0,0,9)}${xf(2,4,0,true)}${xf(0,0,0,true)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 for(let si=0;si<manifest.sheets.length;si++){
  const sh=manifest.sheets[si],rows=[sh.headers,...sh.rows],last=`${col(sh.headers.length-1)}${rows.length}`;
  const cells=rows.map((r,ri)=>{
   const height=ri===0?32:sh.name==="Matrice TC"?23:Math.min(sh.name==='Lifecycle Trace'||sh.name==='Jira Reverse'||sh.name==='Evidence Register'?220:150,Math.max(28,...r.map((v,ci)=>Math.ceil(String(v&&typeof v==="object"?v.v:v??"").length/Math.max(9,sh.widths[ci]-3))*15+8)));
   return `<row r="${ri+1}" ht="${height}" customHeight="1">${r.map((v,ci)=>{const ref=col(ci)+(ri+1),f=v&&typeof v==="object"&&"f" in v;let s=ri===0?1:ri%2===0?2:0;if(["Terminé","Fusionnée","PASS logiciel (selon Jira)","success"].includes(v))s=3;if(["En cours","NON VALIDÉ","in_progress"].includes(v))s=4;if(sh.name==="Matrice TC"&&ri>0&&ci>0&&typeof v==="number")s=v===1?6:7;if(f&&v.pct)s=5;if(f)return `<c r="${ref}" s="${s}"${typeof v.v==="string"?' t="str"':""}><f>${esc(v.f)}</f><v>${typeof v.v==="string"?esc(v.v):Number(v.v)||0}</v></c>`;if(typeof v==="number")return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`}).join("")}</row>`
  }).join("");
  files[`xl/worksheets/sheet${si+1}.xml`]=xml+`<worksheet xmlns="${ns}"><dimension ref="A1:${last}"/><sheetViews><sheetView workbookViewId="0">${sh.name==='Lifecycle Trace'?'<pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="C2" sqref="C2"/>':'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/>'}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${sh.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${cells}</sheetData>${["Pilotage","Matrice TC"].includes(sh.name)?"":`<autoFilter ref="A1:${last}"/>`}</worksheet>`
 }
 const utf8=s=>{const a=[];for(const ch of s){const c=ch.codePointAt(0);if(c<128)a.push(c);else if(c<2048)a.push(192|(c>>6),128|(c&63));else if(c<65536)a.push(224|(c>>12),128|((c>>6)&63),128|(c&63));else a.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63))}return Uint8Array.from(a)};
 const table=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0}),crc=b=>{let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
 const bytes=[],central=[],put=(a,v,n)=>{for(let i=0;i<n;i++)a.push((v>>>(i*8))&255)},append=(a,b)=>{for(const x of b)a.push(x)},date=((2026-1980)<<9)|(12<<5)|15;
 for(const [name,value] of Object.entries(files)){const n=utf8(name),d=utf8(value),c=crc(d),off=bytes.length;put(bytes,0x04034b50,4);for(const v of [20,0x800,0,0,date])put(bytes,v,2);put(bytes,c,4);put(bytes,d.length,4);put(bytes,d.length,4);put(bytes,n.length,2);put(bytes,0,2);append(bytes,n);append(bytes,d);put(central,0x02014b50,4);for(const v of [20,20,0x800,0,0,date])put(central,v,2);put(central,c,4);put(central,d.length,4);put(central,d.length,4);for(const v of [n.length,0,0,0,0])put(central,v,2);put(central,0,4);put(central,off,4);append(central,n)}
 const offset=bytes.length;append(bytes,central);put(bytes,0x06054b50,4);for(const v of [0,0,Object.keys(files).length,Object.keys(files).length])put(bytes,v,2);put(bytes,central.length,4);put(bytes,offset,4);put(bytes,0,2);return Uint8Array.from(bytes)
}
module.exports={makeXlsx,normalizeSnapshot};
if(require.main===module){
 const input=fs.readFileSync(path.join(__dirname,'snapshot.json'),'utf8'),manifest=normalizeSnapshot(JSON.parse(input));
 const serialized=JSON.stringify(manifest,null,2)+'\n',bytes=Buffer.from(makeXlsx(manifest)),md=makeTraceMarkdown(manifest),mdPath=path.join(__dirname,'../LIFECYCLE_TRACEABILITY.md');
 if(process.argv.includes('--check')){
  if(input!==serialized)throw Error('Snapshot derived fields are stale: regenerate');
  if(!fs.readFileSync(path.join(__dirname,'DMS_Suivi_Stage.xlsx')).equals(bytes))throw Error('Workbook differs from snapshot: regenerate');
  if(fs.readFileSync(mdPath,'utf8')!==md)throw Error('Lifecycle Markdown differs from snapshot: regenerate');
  console.log('PASS: stage tracker, lifecycle trace, cached counts and exact XLSX bytes');
 }else{
  fs.writeFileSync(path.join(__dirname,'snapshot.json'),serialized);
  fs.writeFileSync(path.join(__dirname,'DMS_Suivi_Stage.xlsx'),bytes);
  fs.writeFileSync(mdPath,md);
  console.log('Tracker generated from '+manifest.asOf+' / '+manifest.sourceCommit);
 }
}
