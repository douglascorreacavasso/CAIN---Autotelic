'use strict';
const L=require('../programa/motores/laboratory'),A=require('../programa/motores/core'),assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
let w=L.create(1907,1).worlds[0];L.autoDiscoveryEnable(w,true);
const curve=[]; 
for(let t=1;t<=1800;t++){L.tick(w);if(t>=750&&t%150===0){const r=L.guardedFunctionalTrain(w);curve.push({...r,cycle:t});w=restore(w);}}
const net=clone(w.functionalGuard.net),initial=L.neuralNew(w.seed);
const seeds=[4013,4019,4021,4027,4049,4051,4057,4073,4079,4091,4093,4099],rows=[];
for(const seed of seeds){
 const q=L.create(seed,1).worlds[0];L.meshEnable(q,true);L.mechanicsEnable(q,true);
 for(let t=1;t<=300;t++){L.tick(q);assert(A.check(q.agent)&&L.geometryOK(q.mesh));if(t%150!==0)continue;
  const a=clone(q),b=clone(q),c=clone(q),snapshot=clone({agent:q.agent,mesh:q.mesh,mechanics:q.mechanics});
  const Aresult=L.discoverFunctional(a,6),Bresult=L.discoverGuidedFunctional(b,6,24,net),Cresult=L.discoverGuidedFunctional(c,6,24,initial);
  if(!Aresult.tested){assert.equal(Bresult.tested,0);assert.equal(Cresult.tested,0);rows.push({seed,cycle:t,reason:'no target'});continue;}
  for(const [world,result] of [[a,Aresult],[b,Bresult],[c,Cresult]]){assert.equal(result.tested,6);assert.deepEqual({agent:world.agent,mesh:world.mesh,mechanics:world.mechanics},snapshot);assert.deepEqual(restore(world),world);assert.equal(world.functionalReplay.length,6);}
  const corrupted=clone(b);corrupted.functionalPolicy.selected[0].prediction=2;assert.throws(()=>restore(corrupted),/Histórico da política neural inválido/); 
  const stats=r=>({indexes:r.rows.map(x=>x.index),pass:r.accepted,support:r.rows.filter(x=>x.pass&&x.support).length,transmission:r.rows.filter(x=>x.pass&&x.transmission).length,score:r.rows.reduce((s,x)=>s+(x.pass?x.value:0),0),best:Math.max(0,...r.rows.filter(x=>x.pass).map(x=>x.value)),evidence:r.rows});
  rows.push({seed,cycle:t,A:stats(Aresult),B:stats(Bresult),C:stats(Cresult),policy:Bresult.selected,untrainedPolicy:Cresult.selected});
 }
 process.stderr.write('seed '+seed+' done\n');
}
assert.deepEqual(net,w.functionalGuard.net);const full=rows.filter(r=>r.A),sum=arm=>Object.fromEntries(['pass','support','transmission','score','best'].map(k=>[k,full.reduce((s,r)=>s+r[arm][k],0)]));
console.log(JSON.stringify({trainSeed:w.seed,curve,holdoutSeeds:seeds,windows:full.length,assaysPerArm:full.length*6,A:sum('A'),B:sum('B'),C:sum('C'),rows,notes:'Operational fixed budget: A first six, B scores 24 proposals with trained weights and physically evaluates only two per family, C identical ranking with untrained initial network. Frozen weights before fresh seeds, same live geometry, no unselected outcomes measured. Count refers to candidate tests, each has a nominal and +10% assay and archive may retest.'},null,2));
