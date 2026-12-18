const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
const teachers=[],discovery=[];let cycles=0;
for(const seed of [1907,1913,1931,1933,1949,1951,2411,2417]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 const rows=[];
 for(let t=0;t<450;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh)&&(!w.mechanics.rig||L.rigOK(w.mechanics.rig)));if((t+1)%150===0){
  const before=clone({mesh:w.mesh,mechanics:w.mechanics,agent:w.agent});const result=L.discoverFunctional(w,12);
  assert.deepEqual({mesh:w.mesh,mechanics:w.mechanics,agent:w.agent},before);if(result.tested){const snapshot=clone(w);assert.equal(L.discoverFunctional(w,12).tested,0);assert.deepEqual(w,snapshot);}
  rows.push({cycle:t+1,tested:result.tested,accepted:result.accepted,saved:result.saved||0,support:result.rows.filter(x=>x.pass&&x.support).length,transmission:result.rows.filter(x=>x.pass&&x.transmission).length,both:result.rows.filter(x=>x.pass&&x.support&&x.transmission).length});
 }}
 assert.deepEqual(restore(w),w);
 for(const x of w.functional?.library||[]){assert.equal(x.origin.kind,'autonomous-search');assert(L.donorEvidenceMatches(L.functionalAssay(x.rig),x.evidence));}
 teachers.push(w);discovery.push({seed,rows,library:w.functional?.library.length||0,retainedSupport:(w.functional?.library||[]).filter(x=>x.origin.robust.support).length,retainedTransmission:(w.functional?.library||[]).filter(x=>x.origin.robust.transmission).length});
}
const pair=L.selectAutonomousPair(teachers);assert(pair,'Busca não encontrou par autônomo de carga e transmissão');const ab=[];const guidedAB=[];
if(pair){assert.notEqual(pair.support.seed,pair.motor.seed);
for(const seed of [2503,2521,2531,2539,2543,2549,2551,2557,2579,2591,2593,2609]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let t=0;t<200;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 if(!L.captureMechanics(w)){ab.push({seed,skipped:'no component'});continue;}
 const target=w.mechanics.rig,before=clone(target),a=L.compareAutonomousPair(target,pair,false),b=L.compareAutonomousPair(target,pair,true);
 assert.deepEqual(target,before);assert.deepEqual(a.base,b.base);assert.deepEqual(a.rows.slice(0,4),b.rows.slice(0,4));assert.equal(a.rows.length,6);assert.equal(b.rows.length,6);
 const c=L.combineAutonomous(w,teachers,false);assert.equal(c.a,a.best?.value??0);assert.equal(c.b,b.best?.value??0);assert.deepEqual(w.mechanics.rig,before);assert.deepEqual(restore(w),w);
 ab.push({seed,nodes:target.nodes.length,edges:target.edges.length,a:c.a,b:c.b,combinedWinner:c.combinedWinner,both:c.both,archived:c.archived,combinedCandidates:b.rows.slice(4).map(x=>({passed:x.passed,support:x.support,transmission:x.transmission,value:x.value,evidence:x.evidence}))});
}
for(const seed of [2707,2711,2713,2719,2729,2731,2741,2749,2753,2767,2777,2789]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let t=0;t<200;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 if(!L.captureMechanics(w)){guidedAB.push({seed,skipped:'no component'});continue;}
 const target=w.mechanics.rig,before=clone(target),a=L.compareAutonomousPair(target,pair,false,true),b=L.compareAutonomousPair(target,pair,true,true);
 assert.deepEqual(target,before);assert.deepEqual(a.base,b.base);assert.deepEqual(a.rows.slice(0,4),b.rows.slice(0,4));assert.equal(a.rows.length,6);assert.equal(b.rows.length,6);
 const c=L.combineAutonomous(w,teachers,true);assert.equal(c.a,a.best?.value??0);assert.equal(c.b,b.best?.value??0);assert.deepEqual(w.mechanics.rig,before);assert.deepEqual(restore(w),w);
 guidedAB.push({seed,a:c.a,b:c.b,combinedWinner:c.combinedWinner,both:c.both,archived:c.archived,combinedCandidates:b.rows.slice(4).map(x=>({passed:x.passed,support:x.support,transmission:x.transmission,value:x.value,evidence:x.evidence}))});
}}
console.log(JSON.stringify({cycles,discovery,pair:pair?{support:{seed:pair.support.seed,cycle:pair.support.cycle,key:pair.support.key},motor:{seed:pair.motor.seed,cycle:pair.motor.cycle,key:pair.motor.key}}:null,ab,guidedAB,notes:'Seeded role-guided parameter search on independently generated world meshes, no handcrafted donor geometry. Six matched candidates per A/B arm; four identical and two alternative individual or combined. Separate target seeds. A/B archives only combined winner with robust both functions and margin > .005. Simulation, not physical certification.'},null,2));
