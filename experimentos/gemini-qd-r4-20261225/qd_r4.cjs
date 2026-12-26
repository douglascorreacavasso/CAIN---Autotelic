'use strict';
const A=require('./core.js'),L=require('./laboratory.js'),assert=require('node:assert/strict');
const clamp=x=>Math.max(0,Math.min(1,x));
const FAMILIES={triad:{k:['sphere','cube','ring'],r:.4,goal:'compact',target:2.7},pentad:{k:['cube','ring','pyramid','sphere','cube'],r:.35,goal:'balanced',target:4.2},six:{k:['pyramid','sphere','ring','cube','ring','sphere'],r:.3,goal:'spread',target:6.5}};
function rng(seed){let x=seed>>>0||1;const u=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};return {u,n:()=>Math.sqrt(-2*Math.log(Math.max(1e-12,u())))*Math.cos(2*Math.PI*u()),int:n=>Math.floor(u()*n)};}
function oracle(o,f){
 const n=o.length,ok=n===f.k.length&&o.every((x,i)=>x.kind===f.k[i]&&Math.abs(x.r-f.r)<1e-10&&['x','y','z'].every(k=>Number.isFinite(x[k])&&Math.abs(x[k])+f.r<=5+1e-10))&&new Set(o.map(x=>x.id)).size===n;
 const distances=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)distances.push(Math.hypot(o[i].x-o[j].x,o[i].y-o[j].y,o[i].z-o[j].z));
 const complete=ok&&Math.min(...distances)>=2*f.r+.035-1e-8;
 const spans=['x','y','z'].map(k=>n?Math.max(...o.map(x=>x[k]))-Math.min(...o.map(x=>x[k])):0),behavior=spans.map(s=>clamp(s/8.4));
 const center=n?Math.hypot(...['x','y','z'].map(k=>o.reduce((s,x)=>s+x[k],0)/n)):0,mean=distances.length?distances.reduce((s,x)=>s+x,0)/distances.length:0;
 let utility=0;if(complete){const imbalance=Math.max(...spans)-Math.min(...spans);if(f.goal==='compact')utility=Math.exp(-Math.abs(mean-f.target)/2-center/3);else if(f.goal==='spread')utility=Math.exp(-Math.abs(mean-f.target)/2-center/3);else utility=Math.exp(-Math.abs(mean-f.target)/3-center/3-imbalance/4);}
 return {complete,utility,behavior};
}
function temporal(seq,present){const d=seq.slice(1).map((x,i)=>x-seq[i]);return {final:seq.at(-1),velocity:d.at(-1)||0,trend:d.length?(seq.at(-1)-seq[0])/d.length:0,accumulated:d.reduce((s,x)=>s+Math.abs(x),0),absence:!present,contrast:seq.at(-1)-.3};}
function evaluate(g,family,seed){
 const f=FAMILIES[family];assert(f&&g.length===3*f.k.length&&g.every(x=>x>=0&&x<=1&&Number.isFinite(x)));
 const w=L.create(seed,1).worlds[0],s=w.agent;let trace=[],seq=[A.observe(s)[3]];
 for(let i=0;i<f.k.length;i++){const a=A.apply(s,{op:'new',object:{kind:f.k[i],r:f.r,hue:(i*47)%360,x:(g[i*3]-.5)*8.4,y:(g[i*3+1]-.5)*8.4,z:(g[i*3+2]-.5)*8.4}});trace.push(a.ok);assert(A.check(s));seq.push(A.observe(s)[3]);}
 const o=oracle(s.objects,f);assert.equal(o.complete,trace.every(Boolean)&&s.objects.length===f.k.length&&A.check(s));
 return {g:g.slice(),...o,temporal:temporal(seq,o.complete),trace};
}
function cell(b){return b.map(x=>Math.min(5,Math.floor(x*6))).join(',');}
function run(family,seed,arm){
 const BUDGET=192,INIT=16,n=FAMILIES[family].k.length*3,r0=rng(seed),r=rng(seed+210000),all=[],archive=new Map(),library=new Map(),history=[],keys=new Set(),lanes={initial:0,utility:0,frontier:0},t=performance.now();
 const init=Array.from({length:INIT},()=>Array.from({length:n},r0.u));
 function add(g,lane){const e=evaluate(g,family,seed);all.push(e);lanes[lane]++;let k=cell(e.behavior),ds=history.map(x=>Math.hypot(...x.behavior.map((v,i)=>v-e.behavior[i]))).sort((a,b)=>a-b).slice(0,5),novelty=ds.length?ds.reduce((s,x)=>s+x,0)/ds.length:1,hash=JSON.stringify(g);if(!keys.has(hash)){keys.add(hash);history.push({...e,novelty});}if(!archive.has(k)||e.utility>archive.get(k).utility)archive.set(k,e);if(e.complete&&e.utility>=.7&&(!library.has(k)||e.utility>library.get(k).utility))library.set(k,e);}
 function elite(){return all.slice().sort((a,b)=>b.utility-a.utility).slice(0,8);}
 function utility(){return elite()[0].g.map(x=>clamp(x+.12*r.n()));}
 function frontier(){const u=r.u();if(u<.12)return Array.from({length:n},r.u);let pool=u<.5?history.slice().sort((a,b)=>b.novelty-a.novelty).slice(0,12):[...archive.values()];return pool[r.int(pool.length)].g.map(x=>clamp(x+.13*r.n()));}
 init.forEach(g=>add(g,'initial'));
 for(let i=INIT;i<BUDGET;i++){
  let g,lane='utility';
  if(arm==='A')g=utility();
  else if(arm==='B'){let top=elite(),a=top[r.int(top.length)],b=top[r.int(top.length)];g=r.u()<.15?Array.from({length:n},r.u):a.g.map((x,j)=>clamp((r.u()<.5?x:b.g[j])+.1*r.n()));}
  else if(arm==='R')g=Array.from({length:n},r.u);
  else if(arm==='M'||(arm==='T'&&(i-INIT)%4===3)){g=frontier();lane='frontier';}
  else if(arm==='T')g=utility();else throw Error('arm');
  add(g,lane);
 }
 assert(all.length===BUDGET);if(arm==='T')assert.deepEqual(lanes,{initial:16,utility:132,frontier:44});assert([...library.values()].every(x=>x.complete&&x.utility>=.7));
 return {family,seed,arm,evals:all.length,lanes,best:Math.max(...all.map(x=>x.utility)),coverage:archive.size,useful_niches:library.size,useful_cells:[...library.keys()],qd:[...archive.values()].reduce((s,e)=>s+e.utility,0),timeMs:performance.now()-t};
}
module.exports={run,evaluate,oracle,temporal};
