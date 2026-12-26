'use strict';
// CAIN Studio generic geometry domain adapter. No external action.
// Native core/laboratory provided separately. Inverse research is disabled by default.
const A=require('./core.js'),L=require('./laboratory.js');
const assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=x=>Math.max(0,Math.min(1,x));
function rng(seed){let x=seed>>>0||1;const u=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};return {u,n:()=>Math.sqrt(-2*Math.log(Math.max(1e-12,u())))*Math.cos(2*Math.PI*u()),int:n=>Math.floor(u()*n)};}
const kinds=['sphere','cube','ring','pyramid'],R=.4,BINS=10;
function temporal(v,present,reference=0){
 const d=v.slice(1).map((x,i)=>x-v[i]);return {final:v.at(-1),velocity:d.at(-1)||0,trend:d.length?(v.at(-1)-v[0])/d.length:0,accumulated:d.reduce((s,x)=>s+Math.abs(x),0),absence:!present,contrast:v.at(-1)-reference};
}
function geomOracle(objects,goal){
 // Independent numeric oracle, not A.check: complete geometry and spacing.
 const n=objects.length,valid=n===4&&objects.every((o,i)=>o.kind===kinds[i]&&Math.abs(o.r-R)<1e-12&&['x','y','z'].every(k=>Number.isFinite(o[k])&&Math.abs(o[k])+R<=5+1e-10))&&new Set(objects.map(o=>o.id)).size===4;
 const ds=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)ds.push(Math.hypot(objects[i].x-objects[j].x,objects[i].y-objects[j].y,objects[i].z-objects[j].z));
 const complete=valid&&Math.min(...ds)>=2*R+.035-1e-8;
 const sx=n?Math.max(...objects.map(o=>o.x))-Math.min(...objects.map(o=>o.x)):0,sy=n?Math.max(...objects.map(o=>o.y))-Math.min(...objects.map(o=>o.y)):0;
 const center=n?Math.hypot(objects.reduce((s,o)=>s+o.x,0)/n,objects.reduce((s,o)=>s+o.y,0)/n):0,mean=ds.length?ds.reduce((s,x)=>s+x,0)/ds.length:0;
 let util=0;
 if(complete){
  if(goal==='compact')util=Math.exp(-Math.abs(mean-2.1)/1.5-center/3);
  else if(goal==='spread')util=Math.exp(-Math.abs(mean-6)/2-center/3);
  else if(goal==='balanced')util=Math.exp(-Math.abs(sx-sy)/2-center/1.5-Math.abs(mean-4)/4);
  else throw Error('goal');
 }
 return {complete,utility:util,behavior:[clamp(sx/8.4),clamp(sy/8.4)],mean,center};
}
function evaluate(g,goal,seed){
 assert(Array.isArray(g)&&g.length===8&&g.every(x=>Number.isFinite(x)&&x>=0&&x<=1));assert(['compact','spread','balanced'].includes(goal));
 const w=L.create(seed,1).worlds[0],s=w.agent;const trajectory=[A.observe(s)[3]],nativeTrace=[];
 for(let i=0;i<4;i++){const r=A.apply(s,{op:'new',object:{kind:kinds[i],r:R,hue:i*90,x:(g[2*i]-.5)*8.4,y:(g[2*i+1]-.5)*8.4,z:0}});const check=A.check(s);assert(check);nativeTrace.push(r.ok);trajectory.push(A.observe(s)[3]);}
 const o=geomOracle(s.objects,goal);assert.equal(o.complete,s.objects.length===4&&nativeTrace.every(Boolean)&&A.check(s));
 const features=temporal(trajectory,o.complete,.3);
 return {g:g.slice(),goal,utility:o.utility,behavior:o.behavior,complete:o.complete,trajectory:features,trace:nativeTrace,objects:clone(s.objects)};
}
const cell=b=>b.map(x=>Math.min(BINS-1,Math.floor(x*BINS))).join(',');
const poly=b=>[1,b[0],b[1],b[0]*b[0],b[0]*b[1],b[1]*b[1]];
function ridge(rows){
 const n=6,m=8,a=Array.from({length:n},()=>Array(n+m).fill(0));
 for(const row of rows){let p=poly(row.behavior);for(let i=0;i<n;i++){for(let j=0;j<n;j++)a[i][j]+=p[i]*p[j];for(let k=0;k<m;k++)a[i][n+k]+=p[i]*row.g[k];}}
 for(let i=1;i<n;i++)a[i][i]+=.1;
 for(let i=0;i<n;i++){let j=i;for(let k=i+1;k<n;k++)if(Math.abs(a[k][i])>Math.abs(a[j][i]))j=k;[a[i],a[j]]=[a[j],a[i]];if(Math.abs(a[i][i])<1e-12)return null;let d=a[i][i];for(let k=i;k<n+m;k++)a[i][k]/=d;for(let j=0;j<n;j++)if(j!==i){let f=a[j][i];for(let k=i;k<n+m;k++)a[j][k]-=f*a[i][k];}}
 return a.map(r=>r.slice(n));
}
class Archive{
 constructor(){this.research=new Map();this.library=new Map();this.history=[];this.keys=new Set();}
 add(e){
  const id=JSON.stringify(e.g);const k=cell(e.behavior);
  const ds=this.history.map(x=>Math.hypot(x.behavior[0]-e.behavior[0],x.behavior[1]-e.behavior[1])).sort((a,b)=>a-b).slice(0,5);const novelty=ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:1;
  if(!this.keys.has(id)){this.keys.add(id);this.history.push({...e,novelty});}
  const old=this.research.get(k);if(!old||e.utility>old.utility)this.research.set(k,e);
  if(e.complete&&e.utility>=.7){const prev=this.library.get(k);if(!prev||e.utility>prev.utility)this.library.set(k,e);}
  return k;
 }
}
function run({goal,seed,arm='M',budget=192,experimentalInverse=false}){
 assert(['A','B','R','M','H'].includes(arm));assert(Number.isInteger(budget)&&budget>=16&&budget<=192);assert(arm!=='H'||experimentalInverse===true,'inverse opt-in required');
 const t=performance.now(),r0=rng(seed),r=rng(seed+180000),archive=new Archive(),all=[];let inv=0,hits=0,model=null,fits=0,lastFit=-999;
 const init=Array.from({length:16},()=>Array.from({length:8},r0.u));
 function apply(g){let e=evaluate(g,goal,seed);all.push(e);return archive.add(e);}
 init.forEach(apply);
 for(let i=16;i<budget;i++){
  let g,target=null,used=false;const elite=()=>all.slice().sort((a,b)=>b.utility-a.utility).slice(0,8);
  if(arm==='R')g=Array.from({length:8},r.u);
  else if(arm==='A'){let p=elite()[0];g=p.g.map(x=>clamp(x+.12*r.n()));}
  else if(arm==='B'){let top=elite(),p=top[r.int(top.length)],q=top[r.int(top.length)];g=r.u()<.15?Array.from({length:8},r.u):p.g.map((x,i)=>clamp((r.u()<.5?x:q.g[i])+.1*r.n()));}
  else{
   const empty=[];for(let a=0;a<BINS;a++)for(let b=0;b<BINS;b++)if(!archive.research.has(a+','+b))empty.push([a,b]);
   if(arm==='H'&&all.length>=128&&archive.research.size>=32&&empty.length&&r.u()<.35){
    if(!model||i-lastFit>=16){model=ridge([...archive.research.values()]);lastFit=i;fits++;}
    if(model){target=empty[r.int(empty.length)];let p=poly(target.map(x=>(x+.5)/BINS));g=Array.from({length:8},(_,j)=>clamp(p.reduce((s,v,k)=>s+v*model[k][j],0)+.05*r.n()));used=true;inv++;}
   }
   if(!g){const u=r.u();
    if(u<.12)g=Array.from({length:8},r.u);
    else{let pool=u<.5?archive.history.slice().sort((a,b)=>b.novelty-a.novelty).slice(0,12):[...archive.research.values()];g=pool[r.int(pool.length)].g.map(x=>clamp(x+.13*r.n()));}
   }
  }
  const k=apply(g);if(used&&k===target.join(','))hits++;
 }
 assert.equal(all.length,budget);
 const best=Math.max(...all.map(e=>e.utility));return {arm,goal,seed,budget,coverage:archive.research.size,library:archive.library.size,valid:all.filter(e=>e.complete&&e.utility>=.7).length,invalid:all.filter(e=>!e.complete).length,best,qd:[...archive.research.values()].reduce((s,e)=>s+e.utility,0),inverseAttempts:inv,inverseHits:hits,inverseFits:fits,elapsedMs:performance.now()-t,archive:[...archive.research.entries()].map(([k,e])=>({cell:k,utility:e.utility,complete:e.complete,behavior:e.behavior,trajectory:e.trajectory,genotype:e.g,objects:e.objects,trace:e.trace})),libraryCandidates:[...archive.library.entries()].map(([k,e])=>({cell:k,utility:e.utility,complete:e.complete,behavior:e.behavior,trajectory:e.trajectory,genotype:e.g,objects:e.objects,trace:e.trace})),bestResult:all.find(e=>e.utility===best)};
}
module.exports={evaluate,temporal,geomOracle,Archive,run};
