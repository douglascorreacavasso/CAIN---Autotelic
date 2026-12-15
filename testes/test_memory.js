const assert=require('node:assert/strict'),A=require('../programa/motores/core');
const rows=[];
for(const seed of [17,29,47]){
 const s=A.state(seed);let recalled=0,oldest=0;
 for(let i=0;i<6000;i++){
  const row=A.tick(s);assert(A.check(s));
  if(row.skill?.recalled){recalled++;assert(row.skill.gain>row.skill.controlGain+.004);assert.equal(row.action.steps.length,row.skill.controlActions.length);oldest=Math.max(oldest,row.cycle-row.skill.origin[1]);}
  if(i%100===0){assert(s.skills.length<=A.SKILL_LIMIT);assert(s.skillMemory.length<=A.MEMORY_LIMIT);assert.equal(new Set([...s.skills,...s.skillMemory].map(x=>x.id)).size,s.skills.length+s.skillMemory.length);}
 }
 assert.equal(recalled,s.skillStats.recallWins);assert(s.skillStats.recallWins<=s.skillStats.recallTrials);
 const raw=JSON.stringify(s),restored=A.restore(JSON.parse(raw));assert.deepEqual(restored,s);assert.deepEqual(A.tick(s),A.tick(restored));assert.deepEqual(s,restored);
 rows.push({seed,cycles:6000,active:restored.skills.length,historical:restored.skillMemory.length,recalled,oldest,recallTrials:restored.skillStats.recallTrials,evictions:restored.skillStats.memoryEvictions,goalHits:restored.stats.goalHits,bytes:raw.length});
}
assert(rows.some(x=>x.recalled>0));assert(rows.every(x=>x.historical>0));
const old=A.state(2);delete old.skillMemory;delete old.skillStats.archived;delete old.skillStats.recallTrials;delete old.skillStats.recallWins;delete old.skillStats.memoryEvictions;
const migrated=A.restore(old);assert.equal(migrated.skillMemory.length,0);assert.equal(migrated.skillStats.recallWins,0);
console.log(JSON.stringify({cycles:18000,rows,legacy:true,deterministic:true}));
