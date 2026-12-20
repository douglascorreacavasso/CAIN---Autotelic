'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),parents=[],motors=[];let cycles=0;
const specs=[[2417,150,'native'],[1907,300,'motor'],[1931,150,'motor'],[1949,150,'motor'],[2411,150,'motor'],[3643,300,'fragment'],[3677,300,'fragment'],[3719,300,'fragment'],[3607,300,'motor'],[3613,300,'motor']];
for(const [seed,n,kind] of specs){const w=L.create(seed,1).worlds[0];if(kind==='fragment')L.autoFragmentEnable(w,true);else L.autoDiscoveryEnable(w,true);
 for(let t=1;t<=n;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 assert.deepEqual(L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0],w);(kind==='motor'?motors:parents).push(w);}
const requests=[[2417,1907],[2417,1931],[2417,1949],[2417,2411],[3643,3613],[3677,3607]],rows=[];
for(const [s,m] of requests){
 const a=parents.find(x=>x.seed===s),b=motors.find(x=>x.seed===m),w=L.create(s*1009+m,1).worlds[0];L.mechanicsEnable(w,true);const r=L.composeAutonomousParents(w,[a,b]);if(!r.archived){rows.push({s,m,reason:'no archived parent combination'});continue;}
 const index=w.functional.library.findIndex(x=>x.origin?.kind==='autonomous-parent-composition'),child=clone(w.functional.library[index]),bench=clone(w.mechanics),agent=clone(w.agent),x=L.evolveAutonomousChild(w,index);
 assert.deepEqual(w.mechanics,bench);assert.deepEqual(w.agent,agent);assert.deepEqual(w.functional.library[index],child);
 if(x.archived){const k=w.functional.library.findIndex(x=>x.origin?.kind==='autonomous-evolution'),e=w.functional.library[k];assert(e&&e.origin.generation===1&&e.origin.tests.every(t=>t.support&&t.transmission&&t.payload>=2));assert(e.origin.parentKey===child.key);assert(x.parents.every(p=>p!==x.topology)&&x.topology!==x.sourceTopology);
  const restored=L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];assert.deepEqual(restored,w);const check=L.functionalReuse(restored,k);assert(check.support&&check.transmission);
  const bad=clone(w);bad.functional.library[k].origin.tests[0].support=false;assert.throws(()=>L.restore({schema:2,count:1,worlds:[bad]}),/Memória funcional inválida/);
 }
 rows.push({s,m,...x});
}
assert(rows.some(x=>x.archived),'No robust evolved child');
const w=parents.find(x=>x.seed===3643),before=clone(w.fragmentAutomation);L.autoFragmentEnable(w,false);before.enabled=false;for(let i=0;i<150;i++){L.tick(w);cycles++;}assert.deepEqual(w.fragmentAutomation,before);
console.log(JSON.stringify({cycles,rows,automationPause:true,notes:'12 proposals per arm; A changes a spring stiffness and B changes topology by adding or removing an unpowered edge. Requires dual function under 4 mass conditions and >=2 payload nodes. B must preserve score within 0.05 of child baseline and differ from both parents and immediate predecessor. Derived topology, not independent receiver; no physical certification.'},null,2));
