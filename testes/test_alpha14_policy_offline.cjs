'use strict';
const L=require('../programa/motores/laboratory'),A=require('../programa/motores/core'),assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x));
const trainSeed=1907,w=L.create(trainSeed,1).worlds[0];L.autoDiscoveryEnable(w,true);
const curve=[]; 
for(let t=1;t<=1800;t++){L.tick(w);if(t>=750&&t%150===0){const r=L.guardedFunctionalTrain(w);curve.push({...r,cycle:t});}}
const net=clone(w.functionalGuard.net),initial=L.neuralNew(trainSeed);
const seeds=[3907,3911,3917,3919,3923,3929,3931,3943,3947,3967,3989,4001],rows=[];
for(const seed of seeds){
 const q=L.create(seed,1).worlds[0];L.meshEnable(q,true);L.mechanicsEnable(q,true);
 for(let t=1;t<=300;t++){L.tick(q);assert(A.check(q.agent)&&L.geometryOK(q.mesh));if(t%150!==0)continue;
  const pool=L.discoverFunctional(q,24).rows;if(pool.length!==24){rows.push({seed,cycle:t,pool:pool.length,reason:'no complete pool'});continue;}
  const select=network=>['support','transmission','mixed'].flatMap(mode=>pool.filter(x=>x.mode===mode).map(x=>({...x,p:L.neuralForward(network,x.x).p})).sort((a,b)=>b.p-a.p||a.index-b.index).slice(0,2));
  const control=pool.slice(0,6),B=select(net),C=select(initial);
  const stats=arr=>({indexes:arr.map(x=>x.index),pass:arr.filter(x=>x.pass).length,support:arr.filter(x=>x.pass&&x.support).length,transmission:arr.filter(x=>x.pass&&x.transmission).length,score:arr.reduce((s,x)=>s+(x.pass?x.value:0),0),best:Math.max(0,...arr.filter(x=>x.pass).map(x=>x.value))});
  rows.push({seed,cycle:t,pool:pool.length,A:stats(control),B:stats(B),C:stats(C),poolOutcomes:pool.map(({index,mode,x,pass,support,transmission,value})=>({index,mode,x,pass,support,transmission,value}))});
 }
 process.stderr.write('seed '+seed+' done\n');
}
const full=rows.filter(r=>r.pool===24),sum=arm=>Object.fromEntries(['pass','support','transmission','score','best'].map(k=>[k,full.reduce((s,r)=>s+r[arm][k],0)]));
console.log(JSON.stringify({trainSeed,curve,holdoutSeeds:seeds,windows:full.length,assaysPerArm:full.length*6,A:sum('A'),B:sum('B'),C:sum('C'),rows,notes:'Offline counterfactual replay: all 24 candidates per window actually tested. Selection A first six, B two highest predicted probabilities per family, C identical ranking with untrained initial network. Rankings use features not outcomes; weights frozen before these seeds. Does not yet measure operational savings.'},null,2));
