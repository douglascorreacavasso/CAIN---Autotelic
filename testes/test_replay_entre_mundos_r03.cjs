'use strict';
const assert=require('node:assert/strict');
const L=require('../programa/motores/laboratory');
const A=require('../programa/motores/core');
const {PortaReplay}=require('../programa/motores/replay-entre-mundos.cjs');
const S=[3643,3677,3719],M=[3607,3613],train=[4111,4127,4129,4133,4139,4153,4157,4159,4177,4201,4211,4217],reserve=[4303,4307,4313,4327,4337,4339,4349,4357,4363,4373,4391,4397,4409,4421,4423,4441,4447,4451,4457,4463,4481,4483,4493,4507];
function mundo(seed,tipo){
 const w=L.create(seed,1).worlds[0]; L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let i=1;i<=300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));if(i%150===0)(tipo==='motor'?L.discoverFunctional:L.discoverSupportFragments)(w,12);}
 return w;
}
const source=S.map(x=>mundo(x,'fragmento')), motor=M.map(x=>mundo(x,'motor'));
const pairs=(ss,mm)=>ss.flatMap(s=>mm.map(m=>L.selectAutonomousPair([s,m],true)).filter(Boolean)), pTrain=pairs(source.slice(0,2),motor.slice(0,1)),pReserve=pairs(source.slice(2),motor.slice(1));
assert(pTrain.length>=2&&pReserve.length>=1);
const topo=r=>r.nodes.length+':'+r.edges.length+':'+r.nodes.map(p=>r.edges.filter(e=>e.a===p.id||e.b===p.id).length).sort((a,b)=>a-b).join(',');
function target(w,ps){
 const choices=[];
 for(const item of w.functional?.library??[])if(item.origin?.method==='native-fragment'&&item.evidence.payload>=2)for(const p of ps)if(topo(item.rig)!==topo(p.support.rig)&&topo(item.rig)!==topo(p.motor.rig))choices.push({r:item.rig,p});
 return choices.slice(0,2);
}
const lab=new PortaReplay({optIn:true,cap:48,porDoador:8,porMundo:2});const rowsT=[],rowsH=[];
assert.deepEqual(new PortaReplay().exportar().evidencias,[]);
for(const [seeds,ps,rows,registrar] of [[train,pTrain,rowsT,true],[reserve,pReserve,rowsH,false]]){
 const antes=JSON.stringify(lab.exportar());
 let elegiveis=0;
 for(const seed of seeds){
  const w=mundo(seed,'fragmento'),ch=target(w,ps);
  if(!ch.length){rows.push({seed,elegivel:false});continue;}
  const q=ch[0];const snapshot=JSON.stringify(w);
  const chosen=lab.sugerir(q.r,q.p,seed);
  const native=lab.executar(q.r,q.p,seed);
  assert.deepEqual(native.politica,chosen);
  const row=lab.avaliarPareado(q.r,q.p,seed,{registrar});
  assert.equal(JSON.stringify(w),snapshot);
  assert.equal(native.resultado.best?.value??0,chosen.estrategia==='combinar'?row.combinada:row.nativa);
  rows.push({elegivel:true,...row,politica:chosen});
  elegiveis++;
 }
 assert(elegiveis>0);
 if(!registrar)assert.equal(JSON.stringify(lab.exportar()),antes);
}
const held=rowsH.filter(r=>r.elegivel);
assert(held.every(r=>!train.includes(r.seed)&&r.s===3719&&r.m===3613));
const sums=k=>held.reduce((a,r)=>a+r[k],0);
const escolha=held.reduce((a,r)=>a+(r.politica.estrategia==='combinar'?r.combinada:r.nativa),0);
console.log(JSON.stringify({schema:'cain-replay-entre-mundos/1',train,reserve,elegiveisTreino:rowsT.filter(r=>r.elegivel).length,elegiveisReserva:held.length,
 totalNativo:sums('nativa'),totalCombinar:sums('combinada'),totalPolitica:escolha,combinadosPolitica:held.filter(r=>r.politica.estrategia==='combinar').length,
 replay:lab.exportar(),rowsT,rowsH},null,2));
