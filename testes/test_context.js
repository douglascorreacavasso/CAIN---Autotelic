const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
const rows=[];let cycles=0;
function step(w){const before=A.observe(w.agent),row=L.tick(w);cycles++;assert(A.check(w.agent));return {cycle:w.agent.cycle,mode:w.mode,context:'free',action:row.action,ok:row.ok,before,after:A.observe(w.agent)};}
function cls(a){return a.op==='edit'||a.op==='world'?a.op+':'+a.field+':'+Math.sign(a.delta):a.op;}
function reject(fn){let rejected=false;try{fn();}catch{rejected=true;}assert(rejected);}
for(const seed of [1409,1423,1427,1451,1453,1459]){
 const w=L.create(seed,1).worlds[0],history=[];for(let i=0;i<900;i++)history.push(step(w));
 const original=clone(w.agent),report=L.fitContext(w,history);assert.deepEqual(w.agent,original);assert.equal(w.learning.contextActive,null);
 assert(report.trainEnd<report.validationEnd&&report.validationEnd<report.testEnd);
 assert.deepEqual(restore(w),w);
 const control=restore(w),student=restore(w),future=restore(w);
 let n=0,baseError=0,newError=0;
 const model=w.learning.contextCandidate;
 // Independent future observations on unchanged baseline trajectory, against
 // the current online EMA (not the class mean used in validation).
 for(let i=0;i<300;i++){const old=clone(future.agent.model),e=step(future),k=cls(e.action);if(!model.models[k])continue;const v=e.before.map((x,j)=>Math.max(0,Math.min(1,x+(old[k]?.delta[j]||0)))),p=L.predictContext(model,e.action,e.before,v);n++;baseError+=v.reduce((sum,x,j)=>sum+(x-e.after[j])**2/9,0);newError+=p.reduce((sum,x,j)=>sum+(x-e.after[j])**2/9,0);}
 if(report.passed)L.activateContext(student,true);else reject(()=>L.activateContext(student,true));
 const metrics=[];for(const agent of [control,student]){const bins=new Set(),initial=agent.agent.stats.goalHits;let gravity=0;for(let i=0;i<300;i++){const e=step(agent);if(i%10===0&&agent.agent.objects.length>=3)bins.add(L.descriptor(agent.agent).map(x=>Math.min(3,Math.floor(x*4))).join(':'));const acts=e.action.op==='skill'?e.action.steps:[e.action];gravity+=acts.filter(a=>a.op==='world'&&a.field==='gravity').length;}metrics.push({goalHits:agent.agent.stats.goalHits-initial,objects:agent.agent.objects.length,bins:bins.size,gravity});}
 const resumed=restore(student);assert.deepEqual(step(resumed),step(student));assert.deepEqual(resumed,student);
 L.activateContext(student,false);assert.equal(student.learning.contextActive,null);assert.deepEqual(restore(student),student);
 const invalid=clone(w.learning.contextCandidate);invalid.report.classes+=1;const broken=clone(w);broken.learning.contextCandidate=invalid;reject(()=>restore(broken));
 reject(()=>L.fitContext(w,history.slice(0,10)));assert.deepEqual(w.learning.contextCandidate,model);
 reject(()=>L.fitContext(w,[...history,history[0]]));assert.deepEqual(w.learning.contextCandidate,model);
 rows.push({seed,report,futureCompared:n,futureEMA:n?baseError/n:null,futureContext:n?newError/n:null,control:metrics[0],student:metrics[1]});
}
assert(rows.some(r=>r.report.passed));console.log(JSON.stringify({cycles,rows,passed:rows.filter(r=>r.report.passed).length,futureWins:rows.filter(r=>r.futureCompared&&r.futureContext<r.futureEMA).length,restore:true,rollback:true,invalidRejected:true,notes:'Fixed 60/20/20 chronological training/validation/test. Test uses class mean baseline; independent future replay compares online EMA on identical baseline actions. A/B behavioral outcomes are exploratory, not proof of creativity.'}));
