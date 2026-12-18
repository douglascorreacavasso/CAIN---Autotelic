'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory');
const restore=w=>L.restore({schema:2,count:1,worlds:[JSON.parse(JSON.stringify(w))]}).worlds[0];
const groups=[];let cycles=0;
for(const seed of [2917,2927,2939,2953,2957,2963]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let i=0;i<300;i++){L.tick(w);cycles++;if((i+1)%150===0){const q=L.discoverFunctional(w,12);groups.push({seed,cycle:i+1,rows:q.rows.map(r=>({x:r.x,y:+r.pass,mode:r.mode}))});}}
}
const held=new Set([2957,2963]),train=groups.filter(g=>!held.has(g.seed)).flatMap(g=>g.rows),test=groups.filter(g=>held.has(g.seed)).flatMap(g=>g.rows);
const oldTrain=train.filter(x=>x.mode==='support'),newTrain=train.filter(x=>x.mode!=='support'),oldTest=test.filter(x=>x.mode==='support'),newTest=test.filter(x=>x.mode!=='support');assert(oldTrain.length>=4&&newTrain.length>=4&&oldTest.length>=2&&newTest.length>=2);
function bce(w,rows){return rows.reduce((s,r)=>{const p=L.neuralForward(w.functionalNet,r.x).p;return s-r.y*Math.log(p)-(1-r.y)*Math.log(1-p);},0)/rows.length;}
const curve=[];let a=L.create(8971,1).worlds[0],b=L.create(8971,1).worlds[0];const snap=(phase)=>curve.push({phase,generation:a.functionalNet.generation,noReplay:{old:bce(a,oldTest),new:bce(a,newTest)},replay:{old:bce(b,oldTest),new:bce(b,newTest)}});
L.neuralTrain(a,oldTrain,oldTest);L.neuralTrain(b,oldTrain,oldTest);assert.deepEqual(a.functionalNet,b.functionalNet);snap('old');
for(let g=0;g<6;g++){const n= Math.min(16,newTrain.length),batch=Array.from({length:n},(_,i)=>newTrain[(g*n+i)%newTrain.length]);const mixed=batch.map((r,i)=>i%2?r:oldTrain[(g*n+i)%oldTrain.length]);assert.equal(batch.length,mixed.length);
 L.neuralTrain(a,batch,newTest);L.neuralTrain(b,mixed,newTest);const aw=a.functionalNet,bw=b.functionalNet;a=restore(a);b=restore(b);assert.deepEqual(a.functionalNet,aw);assert.deepEqual(b.functionalNet,bw);snap('new-'+(g+1));}
console.log(JSON.stringify({cycles,train:train.length,test:test.length,oldTrain:oldTrain.length,newTrain:newTrain.length,oldTest:oldTest.length,newTest:newTest.length,positive:{oldTrain:oldTrain.filter(x=>x.y).length,newTrain:newTrain.filter(x=>x.y).length,oldTest:oldTest.filter(x=>x.y).length,newTest:newTest.filter(x=>x.y).length},curve,weightsRoundtrip:true,notes:'Equal gradient update counts; old support-family vs new transmission/mixed-family candidates, from actual mechanical trials. Replacement replay trades new examples for old. Two held-out seeds; no proof of creativity or policy improvement.'},null,2));
