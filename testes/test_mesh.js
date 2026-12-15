const assert=require('node:assert/strict'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),restore=w=>L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0];
function reject(fn){let b=false;try{fn();}catch{b=true;}assert(b);}
const w=L.create(17,1).worlds[0];L.meshEnable(w,true);const m=w.mesh;
for(const p of [[0,0,0],[1,0,0],[0,1,0],[0,-1,0],[0,0,1]])assert(L.meshApply(m,{op:'node',point:{x:p[0],y:p[1],z:p[2]}}));
assert(L.meshApply(m,{op:'face',ids:[1,2,3]}));assert(L.meshApply(m,{op:'face',ids:[2,1,4]}));
for(const a of [{op:'face',ids:[1,2,5]},{op:'face',ids:[3,2,1]},{op:'link',a:1,b:99},{op:'node',point:{x:0,y:0,z:0}},{op:'move',id:2,axis:'x',delta:-1},{op:'node',point:{x:4,y:0,z:0}}]){const before=clone(m);assert(!L.meshApply(m,a));assert.deepEqual(m,before);}
assert(L.meshApply(m,{op:'unlink',a:1,b:2}));assert.equal(m.faces.length,0);assert(L.meshApply(m,{op:'erase',id:1}));assert(L.geometryOK(m));assert(!m.edges.some(e=>e.includes(1)));
const legacy=L.create(31,1);delete legacy.worlds[0].mesh;assert.equal(L.restore(legacy).worlds[0].mesh,null);
const rows=[];let cycles=0;
for(const seed of [1777,1783,1787,1789,1801,1811]){
 const a=L.create(seed,1).worlds[0],b=restore(a),random=restore(a);L.meshEnable(a,true);L.meshEnable(random,true);random.mode='random';
 const bins=new Set(),rbins=new Set();let faces=0,rfaces=0;
 for(let i=0;i<500;i++){
  const row=L.tick(a);L.tick(b);L.tick(random);cycles+=3;
  assert(A.check(a.agent)&&A.check(b.agent)&&A.check(random.agent));assert(L.geometryOK(a.mesh)&&L.geometryOK(random.mesh));assert.deepEqual(a.agent,b.agent);assert(row.mesh&&row.mesh.cycle===i+1);
  if(i%10===0){bins.add(row.mesh.signature);rbins.add(random.mesh.trace[random.mesh.trace.length-1].signature);}
  faces=Math.max(faces,a.mesh.faces.length);rfaces=Math.max(rfaces,random.mesh.faces.length);
 }
 const cp=restore(a);assert.deepEqual(cp,a);assert.deepEqual(L.tick(cp),L.tick(a));cycles+=2;assert.deepEqual(cp,a);
 const obj=L.meshOBJ(a).trim().split('\n');assert.equal(obj.filter(x=>x.startsWith('v ')).length,a.mesh.nodes.length);assert.equal(obj.filter(x=>x.startsWith('l ')).length,a.mesh.edges.length);assert.equal(obj.filter(x=>x.startsWith('f ')).length,a.mesh.faces.length);
 for(const line of obj.filter(x=>/^[lf] /.test(x)))assert(line.slice(2).split(' ').map(Number).every(v=>v>=1&&v<=a.mesh.nodes.length));
 const corrupted=clone(a);corrupted.mesh.edges.push([999,1000]);reject(()=>restore(corrupted));
 L.meshEnable(a,false);const frozen=clone(a.mesh);L.tick(a);cycles++;assert.deepEqual(a.mesh,frozen);
 L.meshEnable(a,true);L.makeMission(a,'triangle');const missionFrozen=clone(a.mesh);L.tick(a);cycles++;assert.deepEqual(a.mesh,missionFrozen);
 rows.push({seed,learnBins:bins.size,randomBins:rbins.size,peakFaces:faces,randomPeakFaces:rfaces,stats:cp.mesh.stats,nodes:cp.mesh.nodes.length,edges:cp.mesh.edges.length,faces:cp.mesh.faces.length,templates:cp.mesh.templates.length});
}
const lab=L.create(1901,16);for(const world of lab.worlds)L.meshEnable(world,true);
for(let i=0;i<100;i++)for(const world of lab.worlds){L.tick(world);cycles++;assert(A.check(world.agent)&&L.geometryOK(world.mesh));}
assert.deepEqual(L.restore(clone(lab)),lab);
const total=k=>rows.reduce((s,x)=>s+x[k],0);
console.log(JSON.stringify({cycles,rows,learnMeanBins:total('learnBins')/6,randomMeanBins:total('randomBins')/6,reused:rows.reduce((s,x)=>s+x.stats.reused,0),saved:rows.reduce((s,x)=>s+x.stats.saved,0),worlds:16,solidIdentical:true,atomicRejections:true,restore:true,exportOBJ:true,notes:'Non-solid topology; not watertightness, intersection-free mesh, physical dynamics or artistic quality. Random mode uses one proposal vs eight in learned mode; compute not equal.'}));
