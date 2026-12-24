'use strict';
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory'),E=require('../studio-exploracao-r1/explore.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const clone=x=>JSON.parse(JSON.stringify(x)),samples=[];
for(const seed of [25210001,25210011,25210021,25210031]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 const sourceHash=E.hash(w),batchSeed=seed+100000,a=L.exploreFunctional(w,{batchSeed,budget:12,objective:'support'}),b=clone(w);b.seed=batchSeed;delete b.fragmentSearch;const f=L.discoverSupportFragments(b,12);
 const summary=r=>({tested:r.tested,pass:r.rows.filter(x=>x.evidence?.every(e=>e.support&&e.payload>=2)).length,dropFails:r.rows.filter(x=>x.evidence?.some(e=>e.loadDrop>.25)).length,strainFails:r.rows.filter(x=>x.evidence?.some(e=>e.loadStrain>.15)).length,noPayload:r.rows.filter(x=>x.evidence?.some(e=>e.payload<2)).length,invalid:r.rows.filter(x=>!x.evidence||x.evidence.some(e=>!e.valid)).length});
 assert.equal(E.hash(w),sourceHash);assert.deepEqual(b.agent,w.agent);assert.deepEqual(b.mesh,w.mesh);assert.deepEqual(b.mechanics,w.mechanics);
 samples.push({seed,batchSeed,sourceHash,A:summary(a),B:{...summary(f),additionalArchiveAssays:(b.functional?.tests||0)-(w.functional?.tests||0)},Arows:a.rows,Brows:f.rows});
}
let idle=[];
for(const seed of [25220001,25220011,25220021,25220031])for(const strategy of ['original','balanced']){
 const w=L.create(seed,1).worlds[0];L.setStrategy(w,strategy);const trajectory=[],actions={};let nonempty=0,peak=0;
 for(let i=0;i<100;i++){const r=L.tick(w);assert(A.check(w.agent));const n=w.agent.objects.length;nonempty+=+(n>0);peak=Math.max(peak,n);if(r.ok){const all=r.action.op==='skill'?r.action.steps:[r.action];for(const x of all)actions[x.op]=(actions[x.op]||0)+1;}trajectory.push({cycle:w.agent.cycle,objects:n,goalAxis:w.agent.goal.axis,op:r.action.op,accepted:r.ok,goalHits:w.agent.stats.goalHits});}
 idle.push({seed,strategy,nonemptyCycles:nonempty,peak,final:w.agent.objects.length,accepted:w.agent.stats.accepted,goalHits:w.agent.stats.goalHits,roomChanges:w.agent.stats.roomChanges,actions,novelty:w.learning.novelty.length,trajectory});
}
const out={scope:'isolated diagnostic only',samples,idle,totals:Object.fromEntries(['A','B'].map(k=>[k,{tested:samples.reduce((s,x)=>s+x[k].tested,0),pass:samples.reduce((s,x)=>s+x[k].pass,0),dropFails:samples.reduce((s,x)=>s+x[k].dropFails,0)}]))};
fs.writeFileSync(P.join(__dirname,'RESULTADO.json'),JSON.stringify(out,null,2),{flag:'wx'});console.log(JSON.stringify({totals:out.totals,pairs:samples.map(({Arows,Brows,...r})=>r),idle:idle.map(({trajectory,...i})=>i)}));
