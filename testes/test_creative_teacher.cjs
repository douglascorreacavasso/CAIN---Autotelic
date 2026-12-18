const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {run}=require('../scripts/creative_teacher.cjs'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cain-sketch-'));try{
 const missing=await run(path.join(dir,'absent.json'),path.join(dir,'must-not-exist.json'));assert.equal(missing.status,'offline');assert(!fs.existsSync(path.join(dir,'must-not-exist.json')));
 const fixture=L.create(17,1).worlds[0];L.creativeObservation(fixture,{schema:'cain-stroke5-1',model:'Sketch-RNN',checkpoint:'fixture-not-model',strokes:[[1,0,1,0,0],[0,1,0,1,0],[0,0,0,0,1]]});
 const ref=L.creativeReference(fixture);assert(A.validVisual(ref));assert.deepEqual(fixture.reference,ref);assert.deepEqual(L.restore({schema:2,count:1,worlds:[fixture]}).worlds[0],fixture);
 const model=process.argv[2];if(!model){console.log(JSON.stringify({offline:true,realInference:false,referenceFixture:true,occupiedCells:ref.mass.filter(Boolean).length}));return;}
 const output=process.argv[3]||path.join(dir,'generated.json'),r=await run(model,output);assert.equal(r.status,'inferred');assert(r.strokes>=2&&r.segments>0);
 const packet=JSON.parse(fs.readFileSync(output,'utf8'));assert.equal(packet.strokes.at(-1)[4],1);const w=L.create(17,1).worlds[0];assert(L.creativeObservation(w,packet).segments.length===r.segments);assert.deepEqual(L.restore({schema:2,count:1,worlds:[w]}).worlds[0],w);
 const outcomes=[];for(const seed of [8627,8629,8641]){const a=L.create(seed,1).worlds[0],b=L.create(seed,1).worlds[0];L.creativeObservation(b,packet);const ref=L.creativeReference(b);const initial=A.visualScore(b.agent,ref);for(let i=0;i<200;i++){L.tick(a);L.tick(b);assert(A.check(a.agent)&&A.check(b.agent));}outcomes.push({seed,initial,control:A.visualScore(a.agent,ref),student:A.visualScore(b.agent,ref),occupiedCells:ref.mass.filter(Boolean).length});}
 console.log(JSON.stringify({...r,offline:true,realInference:true,imitationAB:outcomes,notes:'Three paired seeds, 200 ticks each. Visual score on actual teacher drawing, not generalized creativity or weights.'}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
