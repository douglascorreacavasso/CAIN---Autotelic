'use strict';
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory'),E=require('../studio-exploracao-r1/explore.cjs'),F=require('./feedback.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),{performance}=require('node:perf_hooks');
const clone=x=>JSON.parse(JSON.stringify(x)),dev=[25350001,25350011],holdout=[25350101,25350111,25350121,25350131,25350141,25350151,25350161,25350171],mode=process.argv[2];
assert(['dev','holdout'].includes(mode));const seeds=mode==='dev'?dev:holdout,arms=['A','B','C','D'];
const robust=e=>e.every(x=>x.valid&&x.support&&x.payload>=2),drop=e=>Math.max(...e.map(x=>x.loadDrop)),med=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?(x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2:null;};
function perturb(r,f){const p=clone(r);for(const x of p.nodes)if(!x.pin)x.mass=Math.min(3,x.mass*f);return p;}
function checkUnchanged(r,q){const orig=clone(r);q.nodes.forEach((p,i)=>orig.nodes[i].pin=p.pin);assert.deepEqual(q,orig);assert.equal(F.native(q).length,F.native(r).length);assert(L.rigOK(q));}
function summary(rows){
 const valid=rows.filter(r=>!r.invalid),s={paired:valid.length,invalid:rows.length-valid.length};
 for(const a of arms){s['pass'+a]=valid.filter(r=>r['pass'+a]).length;s['median'+a]=med(valid.map(r=>r['drop'+a]));s['invalid'+a]=valid.filter(r=>r[a].some(e=>!e.valid)).length;}
 for(const a of ['A','B','C']){s['winsD'+a]=valid.filter(r=>r.passD&&!r['pass'+a]).length;s['lossD'+a]=valid.filter(r=>!r.passD&&r['pass'+a]).length;s['dropBetterD'+a]=valid.filter(r=>r.dropD<r['drop'+a]-1e-12).length;s['dropWorseD'+a]=valid.filter(r=>r.dropD>r['drop'+a]+1e-12).length;}
 for(const a of ['C','D']){s['nominalBudget'+a]=valid.reduce((v,r)=>v+r['search'+a].budget,0);s['actualExtraNominal'+a]=valid.reduce((v,r)=>v+r['search'+a].trace.filter(x=>x.origin!=='shared').length,0);s['invalidNominal'+a]=valid.reduce((v,r)=>v+r['search'+a].trace.filter(x=>!x.evidence.valid).length,0);s['elapsedMs'+a]=valid.reduce((v,r)=>v+r['time'+a],0);}
 s.sameTrace=valid.filter(r=>JSON.stringify(r.searchC.trace.map(x=>x.pins))===JSON.stringify(r.searchD.trace.map(x=>x.pins))).length;s.sameChoice=valid.filter(r=>F.key(r.searchC.chosen.pins)===F.key(r.searchD.chosen.pins)).length;
 s.sharedB=valid.filter(r=>r.sharedB).length;s.nominalInfeasible=valid.filter(r=>r.searchC.eligible===1).length;s.finalAssays=valid.length*3*4;
 return s;
}
const runs=[];
for(const seed of seeds){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 const hash=E.hash(w),shadow=clone(w);shadow.seed=seed+100000;delete shadow.fragmentSearch;const base=L.discoverSupportFragments(shadow,12),rows=[];
 for(const a of base.rows){
  if(!a.rig||!a.evidence){rows.push({index:a.index,invalid:true,reason:a.reason||'no_evidence'});continue;}
  const r=a.rig,b=F.R4.rank(r),pA=F.native(r),pB=F.native(b.q),sharedB=F.key(pA)!==F.key(pB);
  checkUnchanged(r,b.q);
  const evA=a.evidence[0],evB=sharedB?L.functionalAssay(b.q):evA,initial=[{pins:pA,evidence:evA},{pins:pB,evidence:evB}];
  const t1=performance.now(),c=F.search({r,seed,index:a.index,arm:'C',initial,evaluate:L.functionalAssay}),timeC=performance.now()-t1;
  const t2=performance.now(),d=F.search({r,seed,index:a.index,arm:'D',initial,evaluate:L.functionalAssay}),timeD=performance.now()-t2;
  assert.equal(c.budget,d.budget);assert.equal(c.eligible,d.eligible);assert.equal(c.trace.filter(x=>x.origin==='shared').length,d.trace.filter(x=>x.origin==='shared').length);
  const rigs={A:r,B:b.q,C:F.rigWith(r,c.chosen.pins),D:F.rigWith(r,d.chosen.pins)},row={index:a.index,sharedB,searchC:c,searchD:d,timeC,timeD,pinsA:pA,pinsB:pB,rigA:r};
  // Final conditions are never provided to search. Nominal recheck is proof of deterministic entrypoint.
  for(const arm of arms){checkUnchanged(r,rigs[arm]);const e=[1,1.1,1.2].map(f=>L.functionalAssay(perturb(rigs[arm],f)));assert.deepEqual(e[0],({A:evA,B:evB,C:c.chosen.evidence,D:d.chosen.evidence})[arm]);row[arm]=e;row['pass'+arm]=robust(e);row['drop'+arm]=drop(e);row['pins'+arm]=F.native(rigs[arm]);}
  assert.deepEqual(a.evidence[1],row.A[1]);rows.push(row);
 }
 assert.equal(E.hash(w),hash);assert.deepEqual(shadow.agent,w.agent);assert.deepEqual(shadow.mesh,w.mesh);assert.deepEqual(shadow.mechanics,w.mechanics);
 const s={seed,hash,tested:base.tested,additionalArchiveAssaysA:(shadow.functional?.tests||0)-(w.functional?.tests||0),...summary(rows)};runs.push({...s,rows});console.log(JSON.stringify(s));
}
const all=runs.flatMap(r=>r.rows),totals=summary(all);
for(const a of ['A','B','C']){totals['betterSeedsD'+a]=runs.filter(r=>r.passD>r['pass'+a]).length;totals['worseSeedsD'+a]=runs.filter(r=>r.passD<r['pass'+a]).length;}
totals.additionalArchiveAssaysA=runs.reduce((n,x)=>n+x.additionalArchiveAssaysA,0);totals.discoveryAssays=2*totals.paired;totals.actualTotalAssays=totals.discoveryAssays+totals.additionalArchiveAssaysA+totals.sharedB+totals.actualExtraNominalC+totals.actualExtraNominalD+totals.finalAssays;
totals.gate=mode==='holdout'?totals.paired===96&&totals.invalid===0&&totals.passD>=10&&totals.passD-totals.passA>=8&&totals.passD-totals.passB>=8&&totals.passD-totals.passC>=4&&totals.betterSeedsDC>=4&&totals.worseSeedsDC<=1&&totals.invalidD===0&&totals.invalidNominalD<=totals.invalidNominalC:null;
fs.writeFileSync(P.join(__dirname,'RESULTADO-'+mode+'.json'),JSON.stringify({scope:'candidate_only',mode,totals,runs},null,2),{flag:'wx'});console.log(JSON.stringify(totals));
