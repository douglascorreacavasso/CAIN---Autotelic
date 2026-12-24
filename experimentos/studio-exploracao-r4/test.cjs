'use strict';
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory'),E=require('../studio-exploracao-r1/explore.cjs'),B=require('./r3-control.cjs'),C=require('./stiffness.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const clone=x=>JSON.parse(JSON.stringify(x)),seeds=[25340001,25340011,25340021,25340031,25340041,25340051,25340061,25340071];
assert.deepEqual(C.solve([[2,0],[0,4]],[4,8]),[2,2]);assert.deepEqual(C.solve([[0,2],[1,0]],[8,3]),[3,4]);assert.throws(()=>C.solve([[0,0],[0,0]],[1,2]),/singular/);
function assay(r){const p=clone(r);for(const x of p.nodes)if(!x.pin)x.mass=Math.min(3,x.mass*1.1);return [L.functionalAssay(r),L.functionalAssay(p)];}
const robust=e=>Array.isArray(e)&&e.every(x=>x.valid&&x.support&&x.payload>=2),drop=e=>Math.max(...e.map(x=>x.loadDrop)),med=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2):null;};
const arms=['A','B','C'];
function summary(rows){
 const valid=rows.filter(r=>!r.invalid),s={paired:valid.length,invalid:rows.length-valid.length};
 for(const a of arms){s['pass'+a]=valid.filter(r=>r['pass'+a]).length;s['median'+a]=med(valid.map(r=>r['drop'+a]));s['invalid'+a]=valid.filter(r=>r[a].some(e=>!e.valid)).length;}
 for(const a of ['A','B']){s['winsC'+a]=valid.filter(r=>r.passC&&!r['pass'+a]).length;s['lossC'+a]=valid.filter(r=>!r.passC&&r['pass'+a]).length;s['dropBetterC'+a]=valid.filter(r=>r.dropC<r['drop'+a]-1e-12).length;s['dropWorseC'+a]=valid.filter(r=>r.dropC>r['drop'+a]+1e-12).length;}
 s.samePinsAB=valid.filter(r=>JSON.stringify(r.pinsA)===JSON.stringify(r.pinsB)).length;s.samePinsAC=valid.filter(r=>JSON.stringify(r.pinsA)===JSON.stringify(r.pinsC)).length;s.samePinsBC=valid.filter(r=>JSON.stringify(r.pinsB)===JSON.stringify(r.pinsC)).length;s.rankedB=valid.reduce((v,r)=>v+r.examinedB,0);s.rankedC=valid.reduce((v,r)=>v+r.examinedC,0);return s;
}
const runs=[];
for(const seed of seeds){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 const hash=E.hash(w),shadow=clone(w);shadow.seed=seed+100000;delete shadow.fragmentSearch;const base=L.discoverSupportFragments(shadow,12),rows=[];
 for(const a of base.rows){
  if(!a.rig||!a.evidence){rows.push({index:a.index,invalid:true,reason:a.reason||'no_evidence'});continue;}
  const b=B.geometryRank(a.rig),c=C.rank(a.rig);
  for(const v of [b,c]){const orig=clone(a.rig);v.q.nodes.forEach((p,i)=>orig.nodes[i].pin=p.pin);assert.deepEqual(orig,v.q);assert.equal(v.q.nodes.filter(p=>p.pin).length,a.rig.nodes.filter(p=>p.pin).length);assert(L.rigOK(v.q));}
  assert(c.best===null||c.best.loads>=Math.max(2,c.nativeLoad));const evidences={A:a.evidence,B:assay(b.q),C:assay(c.q)};assert.equal(a.pass,robust(a.evidence));
  const row={index:a.index,chosenB:b.best,chosenC:c.best,examinedB:b.examined,examinedC:c.examined,eligibleB:b.eligible,eligibleC:c.eligible,nativeLoad:c.nativeLoad,rigA:a.rig,rigB:b.q,rigC:c.q};
  for(const arm of arms){const e=evidences[arm];row[arm]=e;row['pass'+arm]=robust(e);row['drop'+arm]=drop(e);row['pins'+arm]=row['rig'+arm].nodes.filter(p=>p.pin).map(p=>p.id);}rows.push(row);
 }
 assert.equal(E.hash(w),hash);assert.deepEqual(shadow.agent,w.agent);assert.deepEqual(shadow.mesh,w.mesh);assert.deepEqual(shadow.mechanics,w.mechanics);
 const s={seed,hash,tested:base.tested,additionalArchiveAssaysA:(shadow.functional?.tests||0)-(w.functional?.tests||0),...summary(rows)};runs.push({...s,rows});console.log(JSON.stringify(s));
}
const all=runs.flatMap(r=>r.rows),totals=summary(all);
for(const a of ['A','B']){totals['betterSeedsC'+a]=runs.filter(r=>r.passC>r['pass'+a]).length;totals['worseSeedsC'+a]=runs.filter(r=>r.passC<r['pass'+a]).length;}
totals.additionalArchiveAssaysA=runs.reduce((n,x)=>n+x.additionalArchiveAssaysA,0);
totals.gate=totals.paired===96&&totals.invalid===0&&totals.passC>=10&&['A','B'].every(a=>totals.passC-totals['pass'+a]>=8&&totals['betterSeedsC'+a]>=5&&totals['worseSeedsC'+a]===0&&totals.invalidC<=totals['invalid'+a]);
fs.writeFileSync(P.join(__dirname,'RESULTADO.json'),JSON.stringify({scope:'candidate_only',totals,runs},null,2),{flag:'wx'});console.log(JSON.stringify(totals));
