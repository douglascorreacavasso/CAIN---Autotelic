const assert=require('node:assert/strict'),A=require('../programa/motores/core');
let reports=[];
for(const seed of [17,29,47]){
 const s=A.state(seed);let maxDepth=1,maxSteps=2,compound=0,compositions=0;
 for(let i=0;i<3000;i++){
  const row=A.tick(s);assert(A.check(s));
  if(row.skill){assert.equal(row.action.steps.length,row.skill.controlActions.length);assert(row.skill.gain>row.skill.controlGain+.004);if(row.action.steps.length>2){compound++;assert(row.skill.parents.length>0);}maxDepth=Math.max(maxDepth,row.skill.depth);maxSteps=Math.max(maxSteps,row.action.steps.length);}
  for(const x of s.skills){assert(x.steps.length<=A.MAX_SKILL_STEPS);if(x.steps.length>2)assert(x.parents.length>0);}
 }
 assert.equal(compound,s.skillStats.compoundExecuted);assert(s.skillStats.physicalSteps>=3000);assert(s.skills.length<=A.SKILL_LIMIT);
 const report={seed,composed:s.skillStats.composed,compoundExecuted:compound,maxDepth,maxSteps,physicalSteps:s.skillStats.physicalSteps,retained:s.skills.length};
 const restored=A.restore(JSON.parse(JSON.stringify(s)));assert.deepEqual(A.tick(s),A.tick(restored));assert.deepEqual(s,restored);
 reports.push(report);
}
assert(reports.some(x=>x.compoundExecuted>0));assert(reports.some(x=>x.maxDepth>1));
const s=A.state(7),steps=Array.from({length:8},()=>({op:'world',field:'x',delta:.2})),before=JSON.stringify(s);
assert(A.skillTrial(s,steps).ok);assert.equal(JSON.stringify(s),before);assert(!A.skillTrial(s,[...steps,steps[0]]).ok);
const older=A.state(2);older.episodes=[{template:{op:'world',field:'x',delta:.2},before:A.observe(older),goal:0,cycle:0}];assert.equal(A.restore(older).episodes[0].steps.length,1);
console.log(JSON.stringify({cycles:9000,reports,atomic:true,legacy:true}));
