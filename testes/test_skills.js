const assert=require('node:assert/strict'),A=require('../programa/motores/core');
let rows=[];
for(const seed of [11,22,33]){
 const s=A.state(seed);let executed=0;
 for(let i=0;i<2000;i++){
  const row=A.tick(s);assert(A.check(s));if(row.skill){executed++;assert(row.action.steps.length>=2&&row.action.steps.length<=A.MAX_SKILL_STEPS);assert.equal(row.skill.controlActions.length,row.action.steps.length);assert(row.skill.gain>row.skill.controlGain+.004);assert(row.skill.origin[1]<row.cycle);}
 }
 assert(s.skills.length<=A.SKILL_LIMIT);assert.equal(s.skillStats.executed,executed);assert.equal(s.skillStats.proposed,s.skillStats.executed+s.skillStats.rejected);
 const restored=A.restore(JSON.parse(JSON.stringify(s)));assert.deepEqual(A.tick(s),A.tick(restored));assert.deepEqual(s,restored);
 rows.push({seed,discovered:s.skillStats.discovered,retained:s.skills.length,executed,rejected:s.skillStats.rejected,goalHits:s.stats.goalHits});
}
assert(rows.every(x=>x.discovered>0));assert(rows.some(x=>x.executed>0));
const s=A.state(99),o={kind:'sphere',x:0,y:0,z:0,r:.5,hue:20};assert(A.apply(s,{op:'new',object:o}).ok);
const before=JSON.stringify(s),bad=[{op:'world',field:'x',delta:.5},{op:'new',object:o}];
assert(!A.skillTrial(s,bad).ok);assert.equal(JSON.stringify(s),before);
assert(!A.skillTrial(s,[{op:'erase',rank:0},{op:'world',field:'x',delta:.5}]).ok);
const ok=A.skillTrial(s,[{op:'world',field:'x',delta:.5},{op:'world',field:'y',delta:.5}]);assert(ok.ok);assert.equal(JSON.stringify(s),before);assert.equal(ok.world.x,5.5);
const legacy=A.state(10);delete legacy.skills;delete legacy.episodes;delete legacy.skillStats;assert.equal(A.restore(legacy).skills.length,0);
console.log(JSON.stringify({cycles:6000,rows,atomicSandbox:true,legacy:true,passed:true}));
