const assert=require('node:assert/strict'),A=require('./core');
const s=A.state(23),object={kind:'cube',x:0,y:0,z:0,r:.5,hue:10};
assert(A.apply(s,{op:'new',object}).ok);const old=JSON.stringify(s);
assert(!A.apply(s,{op:'new',object}).ok);assert.equal(JSON.stringify(s),old);
assert(!A.apply(s,{op:'new',object:{...object,x:5}}).ok);
assert(A.apply(s,{op:'copy',id:1,axis:'x',delta:1.1}).ok);assert(A.check(s));
assert(!A.apply(s,{op:'edit',id:2,field:'x',delta:-.5}).ok);
assert(A.erase(s,2));assert(A.check(s));
assert(A.setStimulus(s,{warm:.4,diversity:.3,brightness:.5}));assert(A.feedback(s,1));
let reports=[];
for(const mode of ['learn','random'])for(const seed of [11,22,33]){
 const a=A.state(seed);for(let i=0;i<2000;i++){A.tick(a,mode);assert(A.check(a),'invariant '+mode+' '+i);}
 assert.equal(a.stats.attempts,2000);assert.equal(a.stats.accepted+a.stats.blocked,2000);
 assert(a.stats.roomChanges>0);assert(a.archive.length<=600);assert(a.trace.length<=250);
 const b=A.restore(JSON.parse(JSON.stringify(a)));
 reports.push({mode,seed,accepted:a.stats.accepted,blocked:a.stats.blocked,roomChanges:a.stats.roomChanges,goalHits:a.stats.goalHits,objects:a.objects.length,learned:Object.keys(a.model).length});
 assert.deepEqual(A.tick(a,mode),A.tick(b,mode));assert.deepEqual(a,b);assert(A.check(a));
}
console.log(JSON.stringify({cycles:12000,deterministicRestore:true,collisionInvariant:true,reports}));
