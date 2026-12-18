const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const copy=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[copy(w)]}).worlds[0];
const seeds=[1913,1931,1949,1933],rows=[],data=[];let cycles=0;
for(const seed of seeds){const w=L.create(seed,1).worlds[0];const boot=L.bootstrapFunctional(w);assert.equal(w.agent.cycle,0);assert.equal(w.agent.stats.attempts,0);assert(boot.donors>=1);assert.equal(boot.classes,23);assert(w.functional.library.every(x=>x.origin.kind==='native-donor'));for(let i=0;i<700;i++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh)&&(!w.mechanics.rig||L.rigOK(w.mechanics.rig)));}assert(w.functional.library.length>0);assert.deepEqual(restore(w),w);rows.push({seed,initial:boot.donors,library:w.functional.library.length,adaptations:w.adaptation.passed,replay:w.functionalReplay.length});data.push({seed,rows:copy(w.functionalReplay)});}
const donor=L.create(17,1).worlds[0];L.bootstrapFunctional(donor);const motor=copy(donor.functional.library[0].rig);
const reference=L.functionalAssay(motor);
assert(L.donorEvidenceMatches(reference,{...reference,rms:reference.rms+1e-9}));
assert(!L.donorEvidenceMatches(reference,{...reference,rms:reference.rms+.001}));
assert(!L.donorEvidenceMatches(reference,{...reference,transmission:!reference.transmission}));
assert(!L.donorEvidenceMatches(reference,{...reference,payload:reference.payload+1}));
assert(!L.donorEvidenceMatches(reference,{...reference,peak:NaN}));
// Independent controlled support donor (not a spontaneous discovery).
const fixture=L.create(17,1).worlds[0];L.meshEnable(fixture,true);for(const x of [0,1,2])assert(L.meshApply(fixture.mesh,{op:'node',point:{x,y:1,z:0}}));assert(L.meshApply(fixture.mesh,{op:'link',a:1,b:2}));assert(L.meshApply(fixture.mesh,{op:'link',a:2,b:3}));L.mechanicsEnable(fixture,true);assert(L.captureMechanics(fixture));L.mechApply(fixture.mechanics.rig,{op:'pin',id:1,value:true});for(let i=0;i<600;i++)L.mechStep(fixture.mechanics.rig);const support=copy(fixture.mechanics.rig);assert(L.functionalAssay(support).support);assert(L.functionalAssay(motor).transmission);
const ab=[];for(const seed of [2301,2303,2309,2311,2333,2339,2341,2347,2351,2357,2371,2377]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<200;i++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 assert(L.captureMechanics(w));const target=w.mechanics.rig,before=copy(target);
 const a=L.compareCombination(target,support,motor,false),b=L.compareCombination(target,support,motor,true);assert.deepEqual(target,before);assert.deepEqual(a.base,b.base);assert.deepEqual(a.rows.slice(0,2),b.rows.slice(0,2));
 ab.push({seed,nodes:target.nodes.length,edges:target.edges.length,a:a.best?.value||0,b:b.best?.value||0,aPassed:!!a.best,bPassed:!!b.best,combinedWinner:!!b.best?.combined,combinedPassed:b.rows[2].passed,combinedEvidence:b.rows[2].evidence});
 data.push({seed,rows:[...a.rows,...b.rows.slice(2)].map(x=>({x:L.neuralFeatures(x.rig),y:+x.passed}))});
}
// Fixed holdout by whole target seed, never used for weight updates. Add new training groups with replay.
const test=data.filter(d=>[1933,2357,2371,2377].includes(d.seed)).flatMap(d=>d.rows);
const groups=data.filter(d=>![1933,2357,2371,2377].includes(d.seed));const learner=L.create(409,1).worlds[0];const train=[];const curve=[];
function loss(n,rows){return rows.reduce((s,e)=>{const p=L.neuralForward(n,e.x).p;return s-e.y*Math.log(p)-(1-e.y)*Math.log(1-p);},0)/rows.length;}
curve.push({generation:0,test:loss(L.neuralNew(learner.seed),test)});
let current=learner;for(let i=0;i<groups.length;i++){train.push(...groups[i].rows);if(train.length<2)continue;const metrics=L.neuralTrain(current,train,test);curve.push(metrics);const n=copy(current.functionalNet);current=restore(current);assert.deepEqual(current.functionalNet,n);}
const off=L.creativeObservation(current);assert.equal(off.status,'offline');const packet={schema:'cain-stroke5-1',model:'Sketch-RNN',checkpoint:'fixture-not-model',strokes:[[1,0,1,0,0],[0,1,0,1,0],[0,0,0,0,1]]};assert.equal(L.creativeObservation(current,packet).segments.length,2);assert.deepEqual(restore(current),current);
console.log(JSON.stringify({cycles,bootstrap:rows,ab,curve,trainCount:train.length,testCount:test.length,testPositives:test.filter(x=>x.y).length,trainPositives:train.filter(x=>x.y).length,weightsPersisted:true,offline:true,adapterFixture:true,notes:'Native donor trials; A/B fixed 3 candidates per arm, same initial target; support donor controlled fixture, motor donor autonomous. Neural classifier trained on actual assay labels, held-out complete seeds, no automatic control by network.'}));