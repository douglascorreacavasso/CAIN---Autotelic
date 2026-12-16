const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
function fixture(){const w=L.create(17,1).worlds[0];L.meshEnable(w,true);for(const x of [0,1,2])assert(L.meshApply(w.mesh,{op:'node',point:{x,y:1,z:0}}));assert(L.meshApply(w.mesh,{op:'link',a:1,b:2}));assert(L.meshApply(w.mesh,{op:'link',a:2,b:3}));L.mechanicsEnable(w,true);assert(L.captureMechanics(w));L.functionalEnable(w,true);return w;}
const w=fixture(),r=w.mechanics.rig,free=L.functionalAssay(r);assert(!free.support&&!free.transmission);
assert(L.mechApply(r,{op:'pin',id:1,value:true}));for(let i=0;i<600;i++)L.mechStep(r);
const passive=L.functionalAssay(r);assert(passive.support&&!passive.transmission);
assert(L.mechApply(r,{op:'motor',edge:0,value:.15}));const before=clone(r),active=L.functionalTest(w);assert(active.transmission&&active.support);assert.deepEqual(r,before);assert.equal(w.functional.library.length,1);L.functionalTest(w);assert.equal(w.functional.library.length,1);assert.equal(w.functional.saved,1);
assert(L.functionalReuse(w,0).transmission);assert.equal(w.functional.reused,1);assert.equal(w.mechanics.rig.time,0);assert(w.mechanics.rig.nodes.every(p=>p.v.every(v=>v===0)));
assert.deepEqual(restore(w),w);
const legacy=L.create(17,1);delete legacy.worlds[0].functional;assert.equal(L.restore(legacy).worlds[0].functional,null);
const corrupt=clone(w);corrupt.functional.library[0].key='bad';let rejected=false;try{restore(corrupt);}catch{rejected=true;}assert(rejected);
const bogus=clone(w);bogus.functional.library[0].evidence.transmission=false;let refused=false;const original=clone(bogus.mechanics);try{L.functionalReuse(bogus,0);}catch{refused=true;}assert(refused);assert.deepEqual(bogus.mechanics,original);
const rows=[];let cycles=0;
for(const seed of [1907,1913,1931,1933,1949,1951]){
 const a=L.create(seed,1).worlds[0];L.meshEnable(a,true);L.mechanicsEnable(a,true);const control=restore(a);L.functionalEnable(a,true);
 let transmissions=0,supports=0;
 for(let i=0;i<500;i++){const event=L.tick(a);L.tick(control);cycles+=2;assert(A.check(a.agent)&&L.geometryOK(a.mesh));assert.deepEqual(a.agent,control.agent);assert.deepEqual(a.mesh,control.mesh);assert.deepEqual(a.mechanics,control.mechanics);if(event.functional){transmissions+=+event.functional.transmission;supports+=+event.functional.support;}}
 assert(a.functional.tests>0&&a.functional.library.length<=12);const cp=restore(a);assert.deepEqual(cp,a);assert.deepEqual(L.tick(cp),L.tick(a));cycles+=2;assert.deepEqual(cp,a);
 for(let j=0;j<a.functional.library.length;j++){const item=a.functional.library[j],e=L.functionalAssay(item.rig);assert.deepEqual(e,item.evidence);}
 const row={seed,tests:a.functional.tests,qualified:a.functional.qualified,saved:a.functional.saved,library:a.functional.library.length,transmissions,supports};
 if(a.functional.library.length){const src=clone(a.mesh),e=L.functionalReuse(a,0);assert(e.transmission||e.support);assert.deepEqual(a.mesh,src);row.reused=true;}
 L.functionalEnable(a,false);const frozen=clone(a.functional);L.tick(a);cycles++;assert.deepEqual(a.functional,frozen);rows.push(row);
}
const lab=L.create(2003,16);for(const w of lab.worlds){L.meshEnable(w,true);L.mechanicsEnable(w,true);L.functionalEnable(w,true);}
for(let i=0;i<100;i++)for(const w of lab.worlds){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh)&&(!w.mechanics.rig||L.rigOK(w.mechanics.rig)));}
assert.deepEqual(L.restore(clone(lab)),lab);
console.log(JSON.stringify({cycles,fixture:{free,passive,active},rows,totalTests:rows.reduce((s,x)=>s+x.tests,0),totalQualified:rows.reduce((s,x)=>s+x.qualified,0),totalSaved:rows.reduce((s,x)=>s+x.saved,0),worlds:16,nonInterference:true,retention:true,invalidRejected:true,notes:'Four matched 120-step rollouts per assay. Support uses passive load; transmission measures remote node displacement relative to passive. Heuristics, not mechanical engineering certification. No automatic adaptation to new topology.'}));
