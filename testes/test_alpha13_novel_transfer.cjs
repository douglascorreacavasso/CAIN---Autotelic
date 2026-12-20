'use strict';
const assert=require('node:assert/strict'),L=require('../programa/motores/laboratory'),A=require('../programa/motores/core');
const clone=x=>JSON.parse(JSON.stringify(x)),sources=[],motors=[],rows=[];let cycles=0;
for(const seed of [3643,3677,3719,3607,3613]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let t=1;t<=300;t++){L.tick(w);cycles++;if(t%150!==0)continue;if([3643,3677,3719].includes(seed))L.discoverSupportFragments(w,12);else L.discoverFunctional(w,12);}
 if([3643,3677,3719].includes(seed))sources.push(w);else motors.push(w);
}
const pairs=[];for(const s of sources)for(const m of motors){const p=L.selectAutonomousPair([s,m]);if(p)pairs.push(p);}
const degrees=r=>r.nodes.map(p=>r.edges.filter(e=>e.a===p.id||e.b===p.id).length).sort((a,b)=>a-b);
const topology=r=>r.nodes.length+':'+r.edges.length+':'+degrees(r).join(',');
const shape=r=>{const ys=r.nodes.map(p=>p.y),span=Math.max(.08,Math.max(...ys)-Math.min(...ys)),edges=r.edges.map(e=>{const a=r.nodes.find(p=>p.id===e.a),b=r.nodes.find(p=>p.id===e.b);return Math.abs(a.y-b.y)/e.rest;});return [r.nodes.length/12,r.edges.length/24,span/7.6,edges.reduce((s,x)=>s+x,0)/edges.length,Math.max(...degrees(r))/11];};
const distance=(a,b)=>shape(a).reduce((s,x,i)=>s+Math.abs(x-shape(b)[i]),0);
for(const seed of [3803,3821,3823,3833,3847,3851,3853,3863,3877,3881,3889,3907,3911,3917,3919,3923]){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);
 for(let t=1;t<=150;t++){L.tick(w);cycles++;assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 // The function search also evaluates its candidates, but those results are
 // ignored here; selection uses only native geometry compatibility.
 const generated=L.discoverSupportFragments(clone(w),12).rows.filter(x=>x.rig),choices=[];
 for(const {rig} of generated){const r=clone(rig);for(const p of r.nodes){p.pin=false;p.mass=1;}for(const e of r.edges){e.stiff=.65;e.motor=0;}
  for(const pair of pairs)if(topology(r)!==topology(pair.support.rig)&&topology(r)!==topology(pair.motor.rig))choices.push({r,pair,dist:distance(r,pair.support.rig)});
 }
 choices.sort((a,b)=>a.dist-b.dist||a.pair.support.seed-b.pair.support.seed||a.pair.motor.seed-b.pair.motor.seed);
 if(!choices.length){rows.push({seed,reason:'no independently generated compatible novel topology'});continue;}
 const {r,pair,dist}=choices[0],before=clone(r),a=L.compareAutonomousPair(r,pair,false,true),b=L.compareAutonomousPair(r,pair,true,true);
 assert.deepEqual(r,before);assert.deepEqual(a.rows.slice(0,4),b.rows.slice(0,4));const p=b.best,margin=(p?.value??0)-(a.best?.value??0);let extra=null;
 if(p?.combined&&p.support&&p.transmission&&margin>.005)extra=[.9,1.2].map(factor=>{const q=clone(p.rig);for(const n of q.nodes)if(!n.pin)n.mass=Math.max(.5,Math.min(3,n.mass*factor));return {factor,e:L.functionalAssay(q)};});
 rows.push({seed,source:[pair.support.seed,pair.motor.seed],targetTopology:topology(r),supportTopology:topology(pair.support.rig),motorTopology:topology(pair.motor.rig),dist,a:a.best?.value??0,b:p?.value??0,aPass:!!a.best,bPass:!!p,combinedWinner:!!p?.combined,both:!!(p?.support&&p?.transmission),extra,robust:!!extra?.every(x=>x.e.support&&x.e.transmission),combinedCandidates:b.rows.slice(4).map(x=>({passed:x.passed,support:x.support,transmission:x.transmission,evidence:x.evidence,value:x.value}))});
}
console.log(JSON.stringify({cycles,pairs:pairs.length,rows,notes:'Independent receiver seeds; topology fingerprint differs from both donors. Selection uses only geometry descriptors, no functional result, with six candidates per A/B arm. Fragment generator uses only actual native mesh vertices/edges. Additional payload tests only after selection. Negative outcomes retained.'},null,2));
