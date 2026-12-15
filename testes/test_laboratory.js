const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const lab=L.create(17,4);L.resize(lab,8);L.resize(lab,16);assert.equal(lab.worlds.length,16);L.resize(lab,4);assert.equal(lab.worlds.length,16);
let cycles=0;for(const w of lab.worlds){for(let i=0;i<200;i++){L.tick(w);assert(A.check(w.agent));cycles++;}}
assert.equal(new Set(lab.worlds.map(w=>w.agent.seed)).size,16);
const copy=L.restore(JSON.parse(JSON.stringify(lab)));assert.deepEqual(copy,lab);const before=JSON.stringify(copy.worlds[1]);L.tick(copy.worlds[0]);assert.equal(JSON.stringify(copy.worlds[1]),before);
const z=L.create(8,1).worlds[0];L.makeMission(z,'square',1);assert.equal(L.measure(z.agent,z.mission).coverage,0);
// Synthetic geometry fixture, not an autonomous solution.
for(let i=0;i<6;i++)for(let j=0;j<6;j++)assert(A.apply(z.agent,{op:'new',object:{kind:'cube',r:.68,x:i-2.5,y:j-2.5,z:((i+j)%2? .6:-.6),hue:100}}).ok,'fixture overlap');
const achieved=L.measure(z.agent,z.mission);assert(achieved.coverage>=.75&&achieved.precision>=.8,JSON.stringify({coverage:achieved.coverage,precision:achieved.precision}));
z.agent.world.x=12;z.agent.world.y=12;assert.deepEqual(L.measure(z.agent,z.mission),achieved);
for(let i=0;i<3;i++){z.agent.cycle++;L.evaluate(z);}assert.equal(z.mission.status,'complete');assert.equal(z.mission.solutions.length,1);for(let i=0;i<10;i++){z.agent.cycle++;L.evaluate(z);}assert.equal(z.mission.solutions.length,1);
const repeat=L.create(8,1).worlds[0];L.makeMission(repeat,'square',10);repeat.agent.objects=JSON.parse(JSON.stringify(z.agent.objects));repeat.agent.serial=z.agent.serial;
for(let i=0;i<3;i++){repeat.agent.cycle++;L.evaluate(repeat);}assert.equal(repeat.mission.solutions.length,1);
const same=JSON.parse(JSON.stringify(repeat.agent.objects));repeat.agent.objects=[];repeat.agent.cycle++;L.evaluate(repeat);repeat.agent.objects=same;
for(let i=0;i<8;i++){repeat.agent.cycle++;L.evaluate(repeat);}assert.equal(repeat.mission.solutions.length,1);assert.equal(repeat.mission.status,'pending');
const control=L.create(8,1).worlds[0];control.mode='random';L.makeMission(control,'square',1);control.agent.objects=same;control.agent.serial=z.agent.serial;for(let i=0;i<3;i++){control.agent.cycle++;L.evaluate(control);}assert.equal(control.mission.status,'complete');assert.equal(control.agent.stats.feedback,0);
const results=[];for(const kind of ['triangle','circle','square','star','sphere3d','cube3d']){const w=L.create(31,1).worlds[0];L.makeMission(w,kind,1);for(let i=0;i<1000&&w.mission.status!=='complete';i++){L.tick(w);assert(A.check(w.agent));}results.push({kind,cycles:w.agent.cycle,best:w.mission.best,status:w.mission.status,coverage:w.mission.coverage,precision:w.mission.precision,gravity:w.gravityActions});}assert(results.slice(0,4).every(x=>x.status==='complete'));console.log(JSON.stringify({autonomous:results}));
console.log(JSON.stringify({cycles,worlds:16,isolated:true,resizePreserves:true,deterministicRestore:true,missionFixture:{coverage:achieved.coverage,precision:achieved.precision},autoFeedback:true,noDuplicate:true,repeatedSolutionRejected:true,controlNoFeedback:true}));

const course=L.create(31,1).worlds[0];L.startCurriculum(course);
for(let i=0;i<1000&&!course.curriculum.completed.length;i++){L.tick(course);assert(A.check(course.agent));}
assert.equal(course.curriculum.completed[0].kind,'triangle');assert.equal(course.mission.kind,'square');assert.equal(course.curriculum.index,1);
const mat=L.create(33,1).worlds[0],pixels=Array.from({length:1024},(_,i)=>i%4===3?255:(i*13)%256);
L.setMaterial(mat,pixels);L.setReference(mat,A.visualFromPixels(pixels));for(let i=0;i<400;i++){L.tick(mat);assert(A.check(mat.agent));}
assert(mat.materialStats.changed>0);assert.deepEqual(mat.material.pixels,pixels);
assert(Object.keys(mat.material.bindings).every(id=>mat.agent.objects.some(o=>String(o.id)===id)));
const restoredMat=L.restore({schema:2,count:1,worlds:[JSON.parse(JSON.stringify(mat))]}).worlds[0];assert.deepEqual(restoredMat,mat);assert.deepEqual(L.tick(restoredMat),L.tick(mat));assert.deepEqual(restoredMat,mat);
console.log(JSON.stringify({curriculumAdvance:true,firstMissionCycle:course.curriculum.completed[0].cycle,materialCycles:400,material:mat.materialStats,bindings:Object.keys(mat.material.bindings).length,materialRestore:true}));
