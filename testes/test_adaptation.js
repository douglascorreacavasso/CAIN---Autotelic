const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
function fixture(){const w=L.create(17,1).worlds[0];L.meshEnable(w,true);for(const x of [0,1,2])assert(L.meshApply(w.mesh,{op:'node',point:{x,y:1,z:0}}));assert(L.meshApply(w.mesh,{op:'link',a:1,b:2}));assert(L.meshApply(w.mesh,{op:'link',a:2,b:3}));L.mechanicsEnable(w,true);assert(L.captureMechanics(w));L.mechApply(w.mechanics.rig,{op:'pin',id:1,value:true});for(let i=0;i<600;i++)L.mechStep(w.mechanics.rig);L.functionalEnable(w,true);assert(L.functionalTest(w).support);L.mechApply(w.mechanics.rig,{op:'motor',edge:0,value:.15});L.mechApply(w.mechanics.rig,{op:'mass',id:3,value:.8});assert(L.functionalTest(w).transmission);L.adaptationEnable(w,true);return w;}
const w=fixture(),original=clone(w);assert(L.adaptFunctions(w).reason);assert.deepEqual(w,original);
for(const p of w.mesh.nodes.slice())assert(L.meshApply(w.mesh,{op:'erase',id:p.id}));
for(let i=0;i<4;i++)assert(L.meshApply(w.mesh,{op:'node',point:{x:0,y:2-i*.5,z:0}}));for(let i=4;i<7;i++)assert(L.meshApply(w.mesh,{op:'link',a:i,b:i+1}));
const before=clone(w),result=L.adaptFunctions(w);assert(result.passed&&result.archived&&result.combined>0);assert(result.evidence.every(e=>e.transmission&&e.support));assert.deepEqual(w.agent,before.agent);assert.deepEqual(w.mesh,before.mesh);assert.deepEqual(w.mechanics,before.mechanics);assert.equal(w.functional.library.length,3);
const item=w.functional.library.find(x=>x.key===result.key);assert(item&&item.rig.nodes.length===4);assert.deepEqual(item.rig.nodes.map(p=>[p.id,p.x,p.y,p.z]),w.mesh.nodes.map(p=>[p.id,p.x,p.y,p.z]));assert.deepEqual(L.functionalAssay(item.rig),item.evidence);
assert.deepEqual(restore(w),w);assert(L.functionalReuse(w,w.functional.library.indexOf(item)).transmission);
const legacy=L.create(17,1);delete legacy.worlds[0].adaptation;assert.equal(L.restore(legacy).worlds[0].adaptation,null);
let rejected=false;const bad=clone(w);bad.adaptation.log[0].evidence[0].transmission=false;bad.adaptation.log[0].evidence[0].support=false;try{restore(bad);}catch{rejected=true;}assert(rejected);
const rows=[];let cycles=0;
for(const seed of [1907,1913,1931,1933,1949,1951]){
 const a=L.create(seed,1).worlds[0];L.meshEnable(a,true);L.mechanicsEnable(a,true);L.functionalEnable(a,true);const c=restore(a);L.adaptationEnable(a,true);
 for(let i=0;i<700;i++){L.tick(a);L.tick(c);cycles+=2;assert(A.check(a.agent)&&L.geometryOK(a.mesh));assert.deepEqual(a.agent,c.agent);assert.deepEqual(a.mesh,c.mesh);assert.deepEqual(a.mechanics,c.mechanics);}
 assert.deepEqual(restore(a),a);for(const item of a.functional.library)assert.deepEqual(L.functionalAssay(item.rig),item.evidence);
 const cp=restore(a);assert.deepEqual(L.tick(cp),L.tick(a));cycles+=2;assert.deepEqual(cp,a);
 rows.push({seed,runs:a.adaptation.runs,candidates:a.adaptation.candidates,passed:a.adaptation.passed,archived:a.adaptation.archived,combinations:a.adaptation.log.reduce((s,x)=>s+x.combined,0),controlLibrary:c.functional.library.length,adaptedLibrary:a.functional.library.length});
 L.adaptationEnable(a,false);const frozen=clone(a.adaptation);L.tick(a);cycles++;assert.deepEqual(a.adaptation,frozen);
}
console.log(JSON.stringify({cycles,fixture:result,rows,totals:Object.fromEntries(['runs','candidates','passed','archived','combinations'].map(k=>[k,rows.reduce((s,x)=>s+x[k],0)])),restore:true,nonInterference:true,notes:'Fixture is manually constructed. Six autonomous seeds compare identical live trajectories with and without adaptation; archive changes only. Two assay conditions (nominal and +10% unpinned mass), not general robustness or learned neural transfer. Degree histogram conservatively distinguishes some topologies.'}));
