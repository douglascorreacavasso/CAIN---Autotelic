'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
const separate=[];let cycles=0;
for(const seed of [3501,3511,3527]){
 const w=L.create(seed,1).worlds[0];L.autoDiscoveryEnable(w,true);for(let t=0;t<450;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}separate.push(...w.functionalReplay);
}
let w=L.create(1907,1).worlds[0];L.autoDiscoveryEnable(w,true);const curve=[];let validation=null,net=null,reserved=null;
for(let t=1;t<=1800;t++){L.tick(w);cycles++;if(t>=750&&t%150===0){
 const before=w.functionalGuard?clone(w.functionalGuard.net):null,r=L.guardedFunctionalTrain(w),g=w.functionalGuard;
 if(!validation){validation=clone(g.validation);reserved=clone(g.reserved);}assert.deepEqual(g.validation,validation);assert.deepEqual(g.reserved,reserved);
 if(!r.accepted)assert.deepEqual(g.net,before);assert(g.bestLoss<=r.before);
 const trainCycles=w.functionalReplay.filter(e=>!g.reserved.includes(e.cycle));assert.equal(trainCycles.length,r.train);
 curve.push({...r,holdout:L.functionalBCELoss(g.net,separate),cycle:t});net=clone(g.net);w=restore(w);assert.deepEqual(w.functionalGuard.net,net);
}}
assert(curve.length===8);assert(w.functionalGuard.accepted>0);const bad=clone(w);bad.functionalGuard.bestLoss+=.01;assert.throws(()=>restore(bad),/Validação fixa inválida/);
console.log(JSON.stringify({cycles,validation:validation.length,reserved,holdout:separate.length,holdoutSeeds:[3501,3511,3527],holdoutPositive:separate.filter(x=>x.y).length,initialHoldout:L.functionalBCELoss(L.neuralNew(w.seed),separate),accepted:w.functionalGuard.accepted,rejected:w.functionalGuard.rejected,curve,roundtrip:true,notes:'Training on actual candidates from one evolving world; fixed validation window never used for gradients. Independent holdout from three complete different seeds, not consulted in selection. Guard preserves prior accepted weights on rejected update; no proof of creativity.'},null,2));
