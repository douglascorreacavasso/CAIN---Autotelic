const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
function fixture(){const w=L.create(17,1).worlds[0];L.meshEnable(w,true);for(const x of [0,1])assert(L.meshApply(w.mesh,{op:'node',point:{x,y:1,z:0}}));assert(L.meshApply(w.mesh,{op:'link',a:1,b:2}));L.mechanicsEnable(w,true);assert(L.captureMechanics(w));return w;}
const w=fixture(),r=w.mechanics.rig,dt=1/60;const y=r.nodes[0].y;L.mechStep(r);assert(Math.abs(r.nodes[0].y-(y-9.81*dt*dt))<1e-10);assert(Math.abs(r.nodes[1].y-r.nodes[0].y)<1e-10);
assert(L.mechApply(r,{op:'pin',id:1,value:true}));const anchor=clone(r.nodes[0]);for(let i=0;i<600;i++){L.mechStep(r);assert(L.rigOK(r));assert.deepEqual(r.nodes[0],anchor);}const settled=L.mechMetrics(r);assert(settled.maxStrain<.02);
assert(L.mechApply(r,{op:'motor',edge:0,value:.15}));let min=Infinity,max=-Infinity;for(let i=0;i<180;i++){L.mechStep(r);assert(L.rigOK(r));const d=Math.hypot(r.nodes[1].x-anchor.x,r.nodes[1].y-anchor.y,r.nodes[1].z-anchor.z);min=Math.min(min,d);max=Math.max(max,d);}assert(max-min>.2);
const before=clone(r);assert(!L.mechApply(r,{op:'mass',id:1,value:-1}));assert(!L.mechApply(r,{op:'motor',edge:0,value:1}));assert(!L.mechApply(r,{op:'kick',id:1,axis:0,value:1}));assert.deepEqual(r,before);
const floor=fixture().mechanics.rig;for(let i=0;i<600;i++){L.mechStep(floor);assert(L.rigOK(floor));}assert.equal(L.mechMetrics(floor).floor,2);
// A large discovered component remains usable via a connected induced fragment.
const large=L.create(23,1).worlds[0];L.meshEnable(large,true);
for(let i=0;i<16;i++)assert(L.meshApply(large.mesh,{op:'node',point:{x:-3+i*.4,y:1,z:0}}));
for(let i=1;i<16;i++)assert(L.meshApply(large.mesh,{op:'link',a:i,b:i+1}));
const largeBefore=clone(large.mesh);L.mechanicsEnable(large,true);assert(L.captureMechanics(large));assert.equal(large.mechanics.rig.nodes.length,12);assert.equal(large.mechanics.rig.edges.length,11);assert.deepEqual(large.mesh,largeBefore);
// Actuator moves a remote, unactuated mass through another spring.
const chain=fixture();assert(L.meshApply(chain.mesh,{op:'node',point:{x:2,y:1,z:0}}));assert(L.meshApply(chain.mesh,{op:'link',a:2,b:3}));assert(L.captureMechanics(chain));const cr=chain.mechanics.rig;L.mechApply(cr,{op:'pin',id:1,value:true});for(let i=0;i<600;i++)L.mechStep(cr);const passive=clone(cr);L.mechApply(cr,{op:'motor',edge:0,value:.15});let remote=0;for(let i=0;i<180;i++){L.mechStep(cr);L.mechStep(passive);remote=Math.max(remote,Math.hypot(...['x','y','z'].map(k=>cr.nodes[2][k]-passive.nodes[2][k])));}assert(remote>.05);
const legacy=L.create(17,1);delete legacy.worlds[0].mechanics;assert.equal(L.restore(legacy).worlds[0].mechanics,null);
let cycles=0;const rows=[];
for(const seed of [1907,1913,1931,1933,1949,1951]){
 const a=L.create(seed,1).worlds[0];L.meshEnable(a,true);const control=restore(a);L.mechanicsEnable(a,true);
 let events=0,maxStrain=0,motors=0,pins=0;
 for(let i=0;i<500;i++){const event=L.tick(a);L.tick(control);cycles+=2;assert(A.check(a.agent)&&L.geometryOK(a.mesh));assert.deepEqual(a.agent,control.agent);assert.deepEqual(a.mesh,control.mesh);if(event.mechanical){events++;assert(L.rigOK(a.mechanics.rig));maxStrain=Math.max(maxStrain,event.mechanical.metrics.maxStrain);motors=Math.max(motors,event.mechanical.metrics.motors);pins=Math.max(pins,event.mechanical.metrics.pinned);}}
 assert(a.mechanics.rig&&events>100);const restored=restore(a);assert.deepEqual(restored,a);assert.deepEqual(L.tick(a),L.tick(restored));cycles+=2;assert.deepEqual(restored,a);
 rows.push({seed,events,maxStrain,motors,pins,stats:clone(a.mechanics.stats),metrics:L.mechMetrics(a.mechanics.rig)});
 const bad=clone(a);bad.mechanics.rig.nodes[0].mass=-1;let rejected=false;try{restore(bad);}catch{rejected=true;}assert(rejected);
 L.mechanicsEnable(a,false);const paused=clone(a.mechanics);L.tick(a);cycles++;assert.deepEqual(a.mechanics,paused);
 L.mechanicsEnable(a,true);L.makeMission(a,'triangle');const frozen=clone(a.mechanics);L.tick(a);cycles++;assert.deepEqual(a.mechanics,frozen);
}
const lab=L.create(1973,16);for(const w of lab.worlds){L.meshEnable(w,true);L.mechanicsEnable(w,true);}
for(let i=0;i<100;i++)for(const w of lab.worlds){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh)&&(!w.mechanics.rig||L.rigOK(w.mechanics.rig)));}
assert.deepEqual(L.restore(clone(lab)),lab);
console.log(JSON.stringify({cycles,fixtureSteps:2341,remoteDisplacement:remote,largeFragment:true,freeFall:true,anchor:true,springError:settled.maxStrain,motorExcursion:max-min,floor:true,invalidRejected:true,solidAndMeshIdentical:true,restore:true,worlds:16,rows,totalPhysicsSteps:rows.reduce((s,x)=>s+x.stats.steps,0),totalRollouts:rows.reduce((s,x)=>s+x.stats.rollouts,0),totalAccepted:rows.reduce((s,x)=>s+x.stats.accepted,0),notes:'PBD approximation, not rigid-body simulation. Fixtures manually created to verify solver. Autonomous changes on captured components; no proof of functional invention. Physics isolated from original geometry.'}));
