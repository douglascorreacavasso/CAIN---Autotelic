'use strict';
const fs=require('node:fs'),P=require('node:path'),assert=require('node:assert/strict');
const L=require('../../programa/motores/laboratory'),A=require('../../programa/motores/core'),G=require('../../programa/motores/grafo_aprendizado'),E=require('./explore.cjs');
const dir=P.join(__dirname,'recibos'),devSeeds=[25070001,25070011,25070021,25070031],holdSeeds=[25080001,25080011,25080021,25080031];
const raw=fs.readdirSync(dir).filter(f=>f.startsWith('receipt-')).map(f=>JSON.parse(fs.readFileSync(P.join(dir,f))));
assert.equal(raw.length,9);
const rows=raw.flatMap(r=>r.rows.map(x=>({...x,seed:r.seed})));
assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
for(const r of raw){assert.equal(r.graph.eventos.length,r.tested);assert.equal(r.promotion,'not_available');assert.equal(r.rows.length,r.tested);assert.equal(r.graph.eventos.filter(x=>x.y).length,r.rows.filter(x=>x.pass&&x.goal).length);for(const a of r.rows){assert(L.rigOK(a.rig));assert.equal(a.pass, a.evidence.every((e,i)=>e.valid&&(!r.baseline[i].transmission||e.transmission)&&(!r.baseline[i].support||e.support)&&((e.transmission?1+Math.min(.5,e.rms):0)+(e.support?1+.2*(1-e.loadDrop/.25):0))-((r.baseline[i].transmission?1+Math.min(.5,r.baseline[i].rms):0)+(r.baseline[i].support?1+.2*(1-r.baseline[i].loadDrop/.25):0))>.005)&&(a.support||a.transmission));}}
const no=raw.find(r=>r.seed===25099991);assert.equal(no.tested,0);
for(const s of devSeeds){const got=raw.filter(r=>r.seed===s);assert.equal(got.length,2);assert.equal(got[0].sourceHash,got[1].sourceHash);assert.notEqual(got[0].batchSeed,got[1].batchSeed);}
const source=L.create(25099001,1).worlds[0],sourceHash=E.hash(source);
assert.throws(()=>L.exploreFunctional(source,{batchSeed:1,budget:25}),/Contrato/);assert.equal(E.hash(source),sourceHash);
const before=G.prototype.registrar,graph=new G('CAIN-Autotelic',{armazenamento:null});const memoryBefore=graph.exportarJson();graph.registrar('a','b','c',true,1,null,'saved');const saved=graph.exportarJson();
assert.notDeepEqual(memoryBefore,saved);
const a0=L.neuralNew(25070001);const train=rows.filter(x=>devSeeds.slice(0,3).includes(x.seed)).map(x=>({x:x.x,y:+x.pass})),val=rows.filter(x=>x.seed===devSeeds[3]).map(x=>({x:x.x,y:+x.pass}));
const twoClasses=a=>a.length>=2&&a.some(x=>x.y===0)&&a.some(x=>x.y===1);
let learning={train:train.length,validation:val.length,trainPositive:train.filter(x=>x.y).length,valPositive:val.filter(x=>x.y).length,status:'insufficient'};
if(twoClasses(train)&&twoClasses(val)){
 const shadow={seed:25070001,functionalNet:JSON.parse(JSON.stringify(a0))},r=L.neuralTrain(shadow,train,val),net=shadow.functionalNet,pin=E.hash(net);
 learning={...learning,status:'exploratory-trained',validationBefore:L.functionalBCELoss(a0,val),validationAfter:L.functionalBCELoss(net,val),generation:net.generation,trainingReport:r,netHash:pin};
 const hold=[];for(const seed of holdSeeds){const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));}const r=E.execute(w,{batchSeed:seed+100000,budget:24,objective:'idle',hypothesis:'replay congelado',protocol:'HOLDOUT-R1'});hold.push({seed,...r});}
 const all=hold.flatMap(r=>r.rows.map(x=>({x:x.x,y:+x.pass})));
 const select=(items,net)=>['support','transmission','mixed'].flatMap(m=>items.filter(x=>x.mode===m).sort((a,b)=>L.neuralForward(net,b.x).p-L.neuralForward(net,a.x).p||a.index-b.index).slice(0,2));
 const stats=a=>({tested:a.length,accepted:a.filter(x=>x.pass).length,value:a.filter(x=>x.pass).reduce((z,x)=>z+x.value,0)});
 const baseline=[],initial=[],learned=[];for(const r of hold){baseline.push(...r.rows.slice(0,6));initial.push(...select(r.rows,a0));learned.push(...select(r.rows,net));}
 assert.equal(E.hash(net),pin);learning={...learning,holdoutSeeds:holdSeeds,holdoutCases:all.length,holdoutPositive:all.filter(x=>x.y).length,holdoutBefore:all.length?L.functionalBCELoss(a0,all):null,holdoutAfter:all.length?L.functionalBCELoss(net,all):null,baseline:stats(baseline),untrained:stats(initial),trained:stats(learned),scope:'replay selection, not operational compute saving'};
 fs.writeFileSync(P.join(__dirname,'HOLDOUT.json'),JSON.stringify(hold,null,2),{flag:'wx'});
}
const goal=[];for(const [seed,type] of [[25090001,'triangle'],[25090011,'idle']])for(const mode of ['learn','random']){const w=L.create(seed,1).worlds[0];w.mode=mode;if(type==='triangle')L.makeMission(w,'triangle');for(let i=0;i<80;i++){L.tick(w);assert(A.check(w.agent));}goal.push({seed,type,mode,cycle:w.agent.cycle,accepted:w.agent.stats.accepted,objects:w.agent.objects.length,goalHits:w.agent.stats.goalHits,coverage:w.mission?.coverage??null,precision:w.mission?.precision??null,best:w.mission?.best??null});}
assert.deepEqual(graph.exportarJson(),saved);assert.equal(sourceHash,E.hash(source));assert.equal(before,G.prototype.registrar);
const result={source:'CAIN---Autotelic 1b84238c',scope:'exploratory no promotion',cases:rows.length,positive:rows.filter(x=>x.pass).length,negative:rows.filter(x=>!x.pass).length,graphReceipts:raw.reduce((n,r)=>n+r.graph.eventos.length,0),zeroComponent:no.tested,sourcePreserved:true,priorGraphPreserved:true,learning,goal};
fs.writeFileSync(P.join(__dirname,'RESULTADO.json'),JSON.stringify(result,null,2),{flag:'wx'});console.log(JSON.stringify(result));
