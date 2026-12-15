const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x));
function rejects(fn){let rejected=false;try{fn();}catch{rejected=true;}assert(rejected,'expected rejection');}
const initial=L.initialPack(),fresh=L.create(17,1).worlds[0];L.importKnowledge(fresh);
assert.equal(fresh.agent.cycle,0);assert.equal(fresh.agent.stats.attempts,0);assert.equal(fresh.agent.skillStats.discovered,0);assert.equal(fresh.agent.objects.length,0);assert.equal(fresh.agent.skills.length,6);assert.equal(Object.keys(fresh.agent.model).length,23);
const initialSaved=clone(fresh);rejects(()=>L.importKnowledge(fresh));assert.deepEqual(fresh,initialSaved);
for(const mutate of [p=>p.engine='wrong',p=>p.model.new.delta=[1],p=>p.neural.weights[0][0]=Infinity,p=>p.skills[0].steps[0].op='execute',p=>p.skills[0].wins=p.skills[0].tests+1,p=>p.skills.push(p.skills[0])]){
 const target=L.create(17,1).worlds[0],saved=clone(target),p=clone(initial);mutate(p);rejects(()=>L.importKnowledge(target,p));assert.deepEqual(target,saved);
}
const migrated=L.create(8,1);delete migrated.worlds[0].learning;assert.equal(L.restore(migrated).worlds[0].learning.strategy,'original');
function bins(s){
 const n=s.objects.length;if(n<3)return null;const o=s.objects,adj=o.map(()=>[]);let edges=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.hypot(o[i].x-o[j].x,o[i].y-o[j].y,o[i].z-o[j].z)<=o[i].r+o[j].r+.55){edges++;adj[i].push(j);adj[j].push(i);}
 const seen=new Set();let components=0,largest=0;for(let i=0;i<n;i++)if(!seen.has(i)){components++;let size=0;const stack=[i];seen.add(i);while(stack.length){size++;for(const j of adj[stack.pop()])if(!seen.has(j)){seen.add(j);stack.push(j);}}largest=Math.max(largest,size);}
 return [Math.min(5,Math.floor(components/n*6)),Math.min(5,Math.floor(edges/n*3)),Math.min(5,Math.floor(largest/n*6)),Math.min(5,Math.floor(new Set(o.map(p=>Math.floor(p.hue/45))).size*6/8))].join(':');
}
let cycles=0,restorePairs=0;
function step(w){L.tick(w);cycles++;assert(A.check(w.agent));}
function roundtrip(w){const c=L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];assert.deepEqual(c,w);assert.deepEqual(L.tick(c),L.tick(w));assert.deepEqual(c,w);restorePairs++;}
const free=[];
for(const seed of [811,823,827,829,839,853])for(const mode of ['original','balanced','warm']){
 const w=L.create(seed,1).worlds[0];if(mode==='balanced')L.setStrategy(w,'balanced');if(mode==='warm')L.importKnowledge(w);
 const seen=new Set();let extreme=0;
 for(let i=0;i<500;i++){step(w);if(w.agent.objects.length<3||w.agent.objects.length>=94)extreme++;if(i%10===0){const b=bins(w.agent);if(b)seen.add(b);}}
 free.push({seed,mode,bins:seen.size,extremes:extreme/500,gravity:w.gravityActions/w.steps,discoveries:w.agent.skillStats.discovered,importedUses:w.learning.importedUses,steps:w.steps});
 assert.equal(w.learning.experience.length,128);assert(w.learning.novelty.length<=40);roundtrip(w);
 const exported=L.exportKnowledge(w),target=L.create(seed+1,1).worlds[0];L.importKnowledge(target,exported);assert.equal(target.agent.cycle,0);assert.equal(target.agent.stats.attempts,0);
}
const missions=[];
for(const sample of [1,5,9])for(const seed of [877,881])for(const mode of ['cold','warm','neural']){
 const w=L.create(seed,1).worlds[0];if(mode!=='cold')L.importKnowledge(w);if(mode==='neural')L.setNeural(w,true);
 L.setReference(w,A.scienceRef(sample));L.makeMission(w,'silhouette',1);let first=null,late=0;
 for(let i=0;i<250;i++){step(w);if(w.mission.status==='complete'&&first===null)first=w.agent.cycle;if(i>=200)late+=L.measure(w.agent,w.mission).score;}
 missions.push({sample,seed,mode,late:late/50,best:w.mission.best,complete:first,importedUses:w.learning.importedUses,steps:w.steps});
 roundtrip(w);
}
// Real teacher/student, read-only proposals and three-context retests.
const lab=L.create(903,4);L.resize(lab,16);
for(let i=0;i<16;i++){if(i%2===0)L.importKnowledge(lab.worlds[i]);for(let k=0;k<150;k++)step(lab.worlds[i]);}
const w=lab.worlds[4],teacher=lab.worlds[1],before=clone(w.agent),source=clone(teacher);
const trial=L.examineTransfer(w,teacher);assert.deepEqual(w.agent,before);assert.deepEqual(teacher,source);
assert(trial.tested>0);assert.equal(w.learning.transferTrials,trial.tested*3);
for(const q of w.learning.quarantine)assert.equal(q.results.length,3);
const n=L.admitTransfers(w);assert(n<=trial.qualified);assert.equal(w.learning.transferAccepted,n);
assert.deepEqual(w.agent.objects,before.objects);assert.equal(w.agent.cycle,before.cycle);assert.equal(w.agent.seed,before.seed);
const known=new Set([...w.agent.skills,...w.agent.skillMemory].map(x=>x.id));assert.equal(known.size,w.agent.skills.length+w.agent.skillMemory.length);
assert.equal(L.admitTransfers(w),0);
L.setObservers(lab,4,[1,3,5,7]);rejects(()=>L.setObservers(lab,4,[4]));rejects(()=>L.setObservers(lab,4,[1,2,3,5,6]));
for(let k=0;k<50;k++)step(w);const countBefore=w.learning.transferAccepted,peer=clone(lab.worlds[1]);const observation=L.observeTeachers(lab,4);assert(observation&&observation.cycle===200);assert.equal(w.learning.transferAccepted,countBefore);assert.deepEqual(lab.worlds[1],peer);assert.equal(L.observeTeachers(lab,4),null);assert.equal(w.learning.observerCursor,1);
const saved=L.restore(clone(lab));assert.deepEqual(saved,lab);L.resize(saved,4);assert.equal(saved.worlds.length,16);L.resize(saved,16);assert.deepEqual(saved,lab);
const other=clone(saved.worlds[1]);step(saved.worlds[0]);assert.deepEqual(saved.worlds[1],other);
// Synthetic approval fixture tests the admission code, not autonomous qualification.
const fixture=L.create(777,1).worlds[0];fixture.learning.quarantine.push({skill:clone(initial.skills[0]),source:'fixture',cycle:0,results:Array.from({length:3},()=>({ok:true,own:.02,gain:.03})),status:'qualified'});
assert.equal(L.admitTransfers(fixture),1);assert.equal(fixture.agent.skillMemory.length,1);assert.equal(fixture.agent.skillMemory[0].wins,0);assert.equal(fixture.agent.skillStats.discovered,0);assert.equal(L.admitTransfers(fixture),0);assert.deepEqual(L.restore({schema:2,count:1,worlds:[clone(fixture)]}).worlds[0],fixture);
const invalid=clone(lab);invalid.worlds[0].learning.novelty=[[99]];rejects(()=>L.restore(invalid));
const avg=(a,k)=>a.reduce((s,x)=>s+x[k],0)/a.length;
const freeSummary=Object.fromEntries(['original','balanced','warm'].map(mode=>{const a=free.filter(x=>x.mode===mode);return [mode,{bins:avg(a,'bins'),extremes:avg(a,'extremes'),gravity:avg(a,'gravity'),discoveries:avg(a,'discoveries'),importedUses:a.reduce((s,x)=>s+x.importedUses,0)}];}));
const missionSummary=Object.fromEntries(['cold','warm','neural'].map(mode=>{const a=missions.filter(x=>x.mode===mode);return [mode,{late:avg(a,'late'),best:avg(a,'best'),completed:a.filter(x=>x.complete!==null).length,importedUses:a.reduce((s,x)=>s+x.importedUses,0)}];}));
console.log(JSON.stringify({cycles,restorePairs,extraRestoreTicks:restorePairs*2,freeSummary,missionSummary,free,missions,transfer:trial,admitted:n,malformedRejected:6,admissionFixture:true,observation,worlds:16,isolated:true,migration:true,roundtrip:true}));
