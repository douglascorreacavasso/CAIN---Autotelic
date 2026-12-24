'use strict';
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory'),E=require('../studio-exploracao-r1/explore.cjs'),T=require('./topology.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const clone=x=>JSON.parse(JSON.stringify(x)),arms=['A','B','C'],dev=[25360001,25360011],holdout=[25360101,25360111,25360121,25360131,25360141,25360151,25360161,25360171],mode=process.argv[2];assert(['dev','holdout'].includes(mode));
const robust=e=>e.every(x=>x.valid&&x.support&&x.payload>=2), drop=e=>Math.max(...e.map(x=>x.loadDrop)),median=a=>{const s=a.slice().sort((a,b)=>a-b);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2:null;};
function perturb(r,kind){const q=clone(r),ys=q.nodes.filter(p=>!p.pin).map(p=>p.y),mid=median(ys);for(const p of q.nodes)if(!p.pin)p.mass=Math.max(.5,Math.min(3,p.mass*(kind==='asym'?(p.y<=mid?1.2:.9):kind)));return q;}
function aggregate(rows){const rs=rows.filter(r=>!r.invalid),out={paired:rs.length,invalid:rows.length-rs.length};
 for(const a of arms){out['pass'+a]=rs.filter(r=>r[a].pass).length;out['novelPass'+a]=rs.filter(r=>r[a].pass&&r[a].fingerprint!==r.A.fingerprint).length;out['medianDrop'+a]=median(rs.map(r=>drop(r[a].evidence)));out['invalid'+a]=rs.filter(r=>r[a].evidence.some(x=>!x.valid)).length;out['graphChanges'+a]=rs.filter(r=>r[a].graph!==r.A.graph).length;}
 for(const a of ['A','B']){out['winsC'+a]=rs.filter(r=>r.C.pass&&!r[a].pass).length;out['lossC'+a]=rs.filter(r=>!r.C.pass&&r[a].pass).length;out['dropBetterC'+a]=rs.filter(r=>drop(r.C.evidence)<drop(r[a].evidence)-1e-12).length;out['dropWorseC'+a]=rs.filter(r=>drop(r.C.evidence)>drop(r[a].evidence)+1e-12).length;}
 out.novelWinsCB=rs.filter(r=>r.C.pass&&!r.B.pass&&r.C.fingerprint!==r.A.fingerprint).length;out.composedChosen=rs.filter(r=>r.C.winner.origin==='feedback-composition').length;out.composedRobust=rs.filter(r=>r.C.pass&&r.C.winner.origin==='feedback-composition').length;
 out.nominalBudgetB=out.nominalBudgetC=rs.reduce((n,r)=>n+r.search.budget,0);out.extraActualNominal=rs.reduce((n,r)=>n+r.search.actualNominal,0);out.sharedNominal=rs.reduce((n,r)=>n+r.search.shared,0);out.compositionsTested=rs.reduce((n,r)=>n+r.C.trace.filter(x=>x.origin==='feedback-composition').length,0);out.sameChoice=rs.filter(r=>r.C.graph===r.B.graph).length;
 out.invalidNominalB=rs.reduce((n,r)=>n+r.B.trace.filter(x=>!x.evidence.valid).length,0);out.invalidNominalC=rs.reduce((n,r)=>n+r.C.trace.filter(x=>!x.evidence.valid).length,0);out.finalAssays=rs.length*4*3;return out;}
const runs=[];
for(const seed of mode==='dev'?dev:holdout){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 const topologies=new Set(),nonEmpty=Array.from({length:300},()=>{const t=L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));if(w.mesh?.nodes.length>=2&&w.mesh?.edges.length)topologies.add(w.mesh.nodes.map(p=>w.mesh.edges.filter(e=>e.includes(p.id)).length).sort((a,b)=>a-b).join(','));return +(w.mesh?.edges.length>0);}).reduce((a,b)=>a+b,0);
 const hash=E.hash(w),shadow=clone(w);shadow.seed=seed+100000;delete shadow.fragmentSearch;const f=L.discoverSupportFragments(shadow,12),rows=[];
 for(const a of f.rows){if(!a.rig||!a.evidence){rows.push({index:a.index,invalid:true,reason:a.reason||'missing_rig'});continue;}
  const r=a.rig;const source=E.hash(r);let nominalCount=0;const assess=q=>{T.guard(r,q);assert(L.rigOK(q));nominalCount++;return L.functionalAssay(q);};
  const s=T.search({r,seed,index:a.index,base:a.evidence[0],evaluate:assess});assert.equal(nominalCount,s.actualNominal);assert.equal(s.B.budget,s.C.budget);
  const row={index:a.index,rigA:r,search:{budget:s.budget,pool:s.pool,singles:s.singles,shared:s.shared,actualNominal:s.actualNominal}};
  for(const arm of arms){const sr=arm==='A'?{winner:{op:null,k:'native',evidence:a.evidence[0]}}:s[arm],q=sr.winner.op?T.apply(r,sr.winner.op):clone(r);T.guard(r,q);assert(L.rigOK(q));const evidence=[1,1.1,1.2,'asym'].map(k=>L.functionalAssay(perturb(q,k)));assert.deepEqual(evidence[0],sr.winner.evidence);row[arm]={...sr,pass:robust(evidence),evidence,fingerprint:T.fingerprint(q),graph:T.exactGraph(q)};}
  assert.deepEqual(row.A.evidence[1],a.evidence[1]);assert.equal(source,E.hash(r));rows.push(row);
 }
 assert.equal(E.hash(w),hash);assert.deepEqual(shadow.mesh,w.mesh);assert.deepEqual(shadow.mechanics,w.mechanics);assert.deepEqual(shadow.agent,w.agent);
 const s={seed,sourceHash:hash,tested:f.tested,nativeFree:{nonEmpty,uniqueDegreeSignatures:topologies.size,meshAttempts:w.mesh.stats.attempts,meshAccepted:w.mesh.stats.accepted,reused:w.mesh.stats.reused,objects:w.agent.objects.length,goalHits:w.agent.stats.goalHits},archiveAssays:(shadow.functional?.tests||0)-(w.functional?.tests||0),...aggregate(rows)};
 runs.push({...s,rows});console.log(JSON.stringify(s));
}
const totals=aggregate(runs.flatMap(s=>s.rows));for(const a of ['A','B']){totals['betterSeedsC'+a]=runs.filter(s=>s.passC>s['pass'+a]).length;totals['worseSeedsC'+a]=runs.filter(s=>s.passC<s['pass'+a]).length;}
totals.discoveryAssays=2*totals.paired;totals.archiveAssays=runs.reduce((s,x)=>s+x.archiveAssays,0);totals.actualTotalAssays=totals.discoveryAssays+totals.archiveAssays+totals.extraActualNominal+totals.finalAssays;
totals.nativeNonEmpty=runs.reduce((n,r)=>n+r.nativeFree.nonEmpty,0);totals.nativeDegreeSignaturesSum=runs.reduce((n,r)=>n+r.nativeFree.uniqueDegreeSignatures,0);
totals.gate=mode==='holdout'?totals.paired===96&&totals.invalid===0&&totals.passC>=10&&totals.passC-totals.passA>=8&&totals.passC-totals.passB>=4&&totals.betterSeedsCB>=4&&totals.worseSeedsCB<=1&&totals.invalidC===0&&totals.invalidNominalC<=totals.invalidNominalB&&totals.novelWinsCB>=4:null;
for(const s of runs)fs.writeFileSync(P.join(__dirname,'SEED-'+mode+'-'+s.seed+'.json'),JSON.stringify(s),{flag:'wx'});
fs.writeFileSync(P.join(__dirname,'SUMARIO-'+mode+'.json'),JSON.stringify({scope:'candidate_only',mode,totals}),{flag:'wx'});
console.log(JSON.stringify(totals));
