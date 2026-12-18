'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
const worlds=[];let cycles=0;
for(const [seed,limit] of [[2417,150],[1907,300],[1913,150],[1931,150],[1933,150],[1949,150],[1951,150],[2411,150]]){
 const w=L.create(seed,1).worlds[0],control=L.create(seed,1).worlds[0];L.autoDiscoveryEnable(w,true);L.meshEnable(control,true);L.mechanicsEnable(control,true);
 for(let i=0;i<limit;i++){L.tick(w);L.tick(control);cycles+=2;assert(A.check(w.agent)&&L.geometryOK(w.mesh));assert.deepEqual(w.agent,control.agent);assert.deepEqual(w.mesh,control.mesh);assert.deepEqual(w.mechanics,control.mechanics);}
 assert.equal(w.functionalAutomation.runs,limit/150);assert.deepEqual(restore(w),w);worlds.push(w);
}
const support=worlds[0],rows=[],before=clone(worlds);
for(const motor of worlds.slice(1)){
 const recipient=L.create((motor.seed+50003)>>>0,1).worlds[0];L.mechanicsEnable(recipient,true);
 const starting=clone(recipient),r=L.composeAutonomousParents(recipient,[support,motor]);assert.deepEqual(worlds,before);assert.deepEqual(recipient.agent,starting.agent);assert.deepEqual(recipient.mechanics,starting.mechanics);assert.deepEqual(recipient.mesh,starting.mesh);
 if(!r.reason){assert(r.sharedIdentical);assert.deepEqual(r.tested,[6,6]);assert.notEqual(r.donors[0].seed,r.donors[1].seed);assert.deepEqual(restore(recipient),recipient);if(r.archived){const item=recipient.functional.library[0];assert.equal(item.origin.kind,'autonomous-parent-composition');assert(item.evidence.support&&item.evidence.transmission);assert(r.qualified&&r.extra.every(x=>x.evidence.support&&x.evidence.transmission));const restored=restore(recipient);assert.deepEqual(restored,recipient);const evidence=L.functionalReuse(restored,0);assert(evidence.support&&evidence.transmission);
 const bad=clone(recipient);bad.functionalParent.extra[0].evidence.support=false;assert.throws(()=>restore(bad),/Composição parental inválida/);
 }}
 rows.push({motorSeed:motor.seed,...r});
}
assert(rows.some(x=>x.archived),'No robust composed child found');
const w=worlds[0];L.autoDiscoveryEnable(w,false);const frozen=clone(w.functionalAutomation);for(let i=0;i<150;i++){L.tick(w);cycles++;}assert.deepEqual(w.functionalAutomation,frozen);
console.log(JSON.stringify({cycles,rows,automation:{worlds:worlds.length,nonInterference:true,roundtrip:true,pause:true},notes:'The support parent geometry is reused, not novel. Six matched candidates per arm, four identical. Archive requires both functions at nominal and +10% mass as well as independent -10%/+20% checks. Eight donor worlds generated without fixtures.'},null,2));
