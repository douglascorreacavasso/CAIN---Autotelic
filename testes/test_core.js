const assert=require('node:assert/strict'),A=require('../programa/motores/core');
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

 // Independent saturation, boundary and gravity tests.
const full=A.state(1);full.world={x:12,y:12,z:12,gravity:0};
for(let i=0;i<A.MAX;i++){const x=(i%8)*2-7,y=(Math.floor(i/8)%4)*2-3,z=Math.floor(i/32)*2-2;assert(A.apply(full,{op:'new',object:{kind:'sphere',x,y,z,r:.35,hue:40}}).ok);}
const snapshot=JSON.stringify(full);assert(!A.apply(full,{op:'new',object:{kind:'sphere',x:10,y:10,z:10,r:.35,hue:40}}).ok);assert.equal(JSON.stringify(full),snapshot);assert(A.erase(full,1));assert.equal(full.objects.length,A.MAX-1);
const falling=A.state(2);falling.world.gravity=12;
for(const y of [-3,0,2])assert(A.apply(falling,{op:'new',object:{kind:'sphere',x:0,y,z:0,r:.5,hue:60}}).ok);
for(let i=0;i<150;i++){A.physics(falling);assert(A.check(falling));}
assert(falling.objects[0].y< -4.49);assert(falling.objects[1].y>falling.objects[0].y+1);
const wall=A.state(3);assert(A.apply(wall,{op:'new',object:{kind:'cube',x:4,y:0,z:0,r:.7,hue:90}}).ok);
const prior=JSON.stringify(wall);assert(!A.apply(wall,{op:'world',field:'x',delta:-1}).ok);assert.equal(JSON.stringify(wall),prior);
console.log(JSON.stringify({capacity:A.MAX,noAutomaticEviction:true,manualErase:true,gravitySteps:150,wallAtomicity:true}));
