'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),sources=[],motors=[],rows=[];let cycles=0;
for(const seed of [3643,3677,3719,3607,3613]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let t=1;t<=300;t++){L.tick(w);cycles++;if(t%150!==0)continue;if([3643,3677,3719].includes(seed))L.discoverSupportFragments(w,12);else L.discoverFunctional(w,12);}
 if([3643,3677,3719].includes(seed))sources.push(w);else motors.push(w);
}
const pairs=[];for(const s of sources)for(const m of motors){const p=L.selectAutonomousPair([s,m],true);if(p)pairs.push(p);}
const topology=r=>r.nodes.length+':'+r.edges.length+':'+r.nodes.map(p=>r.edges.filter(e=>e.a===p.id||e.b===p.id).length).sort((a,b)=>a-b).join(',');
const shape=r=>{const ys=r.nodes.map(p=>p.y),span=Math.max(.08,Math.max(...ys)-Math.min(...ys));return [r.nodes.length/12,r.edges.length/24,span/7.6,r.nodes.filter(x=>x.pin).length/r.nodes.length];};
const distance=(a,b)=>shape(a).reduce((s,x,i)=>s+Math.abs(x-shape(b)[i]),0);
const seeds=[4111,4127,4129,4133,4139,4153,4157,4159,4177,4201,4211,4217,4219,4229,4231,4241,4243,4253,4259,4261,4271,4273,4283,4289];
for(const seed of seeds){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let t=1;t<=300;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));if(t%150===0)L.discoverSupportFragments(w,12);}
 const choices=[];
 for(const item of w.functional?.library||[])if(item.origin?.method==='native-fragment'&&item.evidence.payload>=2){
  for(const pair of pairs)if(topology(item.rig)!==topology(pair.support.rig)&&topology(item.rig)!==topology(pair.motor.rig))choices.push({item,pair,dist:distance(item.rig,pair.support.rig)});
 }
 choices.sort((a,b)=>a.dist-b.dist||a.pair.support.seed-b.pair.support.seed||a.pair.motor.seed-b.pair.motor.seed||a.item.cycle-b.item.cycle||a.item.origin.candidate-b.item.origin.candidate);
 if(!choices.length){rows.push({seed,eligible:false,reason:'no native robust support with novel topology'});continue;}
 const {item,pair,dist}=choices[0],target=item.rig,before=clone(target),a=L.compareIndependentReceiver(target,pair,false,seed),b=L.compareIndependentReceiver(target,pair,true,seed);
 assert.deepEqual(target,before);assert.deepEqual(a.rows.slice(0,4),b.rows.slice(0,4));for(const {rig} of [...a.rows,...b.rows]){assert.equal(topology(rig),topology(target));assert.deepEqual(rig.nodes.map(p=>[p.id,p.x,p.y,p.z,p.pin]),target.nodes.map(p=>[p.id,p.x,p.y,p.z,p.pin]));}
 const p=b.best,margin=(p?.value??0)-(a.best?.value??0);let extra=null;if(p?.combined&&p.support&&p.transmission&&margin>.005)extra=[.9,1.2].map(factor=>{const q=clone(p.rig);for(const n of q.nodes)if(!n.pin)n.mass=Math.max(.5,Math.min(3,n.mass*factor));return {factor,e:L.functionalAssay(q)};});
 rows.push({seed,eligible:true,source:[pair.support.seed,pair.motor.seed],targetTopology:topology(target),supportTopology:topology(pair.support.rig),motorTopology:topology(pair.motor.rig),dist,a:a.best?.value??0,b:p?.value??0,aPass:!!a.best,bPass:!!p,aDual:!!(a.best?.support&&a.best?.transmission),combinedWinner:!!p?.combined,both:!!(p?.support&&p?.transmission),extra,robust:!!extra?.every(x=>x.e.support&&x.e.transmission&&x.e.payload>=2),aRows:a.rows,bRows:b.rows});
 process.stderr.write('eligible '+seed+' A '+(a.best?.value??0)+' B '+(p?.value??0)+' robust '+rows.at(-1).robust+'\n');
}
const post=[];
for(const row of rows.filter(x=>x.eligible)){
 const result={seed:row.seed};
 for(const arm of ['a','b']){
  const winner=row[arm+'Rows'].filter(x=>x.passed).sort((x,y)=>y.value-x.value||x.index-y.index)[0];
  if(!winner){result[arm]=null;continue;}
  const tests=[1,1.1,.9,1.2].map(factor=>{const rig=clone(winner.rig);for(const p of rig.nodes)if(!p.pin)p.mass=Math.max(.5,Math.min(3,p.mass*factor));return {factor,e:L.functionalAssay(rig)};});
  result[arm]={index:winner.index,combined:winner.combined,score:winner.value,tests,robust:tests.every(x=>x.e.support&&x.e.transmission&&x.e.payload>=2)};
 }
 post.push(result);
}
console.log(JSON.stringify({cycles,seeds,pairs:pairs.length,eligible:rows.filter(r=>r.eligible).length,rows,post,notes:'Independent receiver has previously passed native fragment support, so conditional generalization only. Select geometry closest to support donor by descriptors, not combination outcomes. Four shared and eight distinct candidates per arm; A native motor or single donor, B both donors. Same independently generated native geometry and pin pattern. No claim for excluded worlds.'},null,2));
