/* Free exploration experiment: structural novelty, no target images or missions. */
const A=require('../programa/motores/core');
const clamp=x=>Math.max(0,Math.min(1,x));
function desc(s){
 const o=s.objects,n=o.length;if(!n)return Array(10).fill(0);
 const center=['x','y','z'].map(k=>o.reduce((a,p)=>a+p[k],0)/n);
 let near=0,links=0,axis=[0,0,0],col=0,rad=0,spread=0;
 for(let i=0;i<n;i++){const p=o[i];rad+=p.r;spread+=Math.hypot(p.x-center[0],p.y-center[1],p.z-center[2]);let min=Infinity;
  for(let j=0;j<n;j++)if(i!==j){const q=o[j],d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);min=Math.min(min,d-p.r-q.r);
   if(j>i&&d<p.r+q.r+.8){links++;const dif=[Math.abs(p.x-q.x),Math.abs(p.y-q.y),Math.abs(p.z-q.z)];axis[dif.indexOf(Math.max(...dif))]++;col+=(1+Math.cos((p.hue-q.hue)*Math.PI/180))/2;}
  }near+=Number.isFinite(min)?Math.min(4,Math.max(0,min)):4;
 }
 const diversity=new Set(o.map(p=>p.kind)).size/4;
 return [n/96,clamp(spread/n/8),near/n/4,clamp(links/n/3),...axis.map(v=>v/Math.max(1,links)),col/Math.max(1,links),rad/n/1.2,diversity];
}
function distance(a,b){return Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);}
function run(){
 const rows=[];for(const seed of [17,29,47,93,113,197])for(const mode of ['baseline','novelty','mixed']){
  const s=A.state(seed),archive=[desc(s)],bins=new Set();let gravity=0,accepted=0,previous=null,travel=0;
  for(let i=0;i<600;i++){
   const directed=mode==='novelty'||mode==='mixed'&&(i%100)<35;
   const policy=directed?{score:q=>{const v=desc(q),ds=archive.map(x=>distance(x,v)).sort((a,b)=>a-b);return (ds.slice(0,Math.min(5,ds.length)).reduce((a,b)=>a+b,0)/Math.min(5,ds.length))+.04*Math.min(1,q.objects.length/8);},propose:(q,r,f)=>f()}:null;
   const row=A.tick(s,'learn',policy);if(!A.check(s))throw Error('physical check');const actions=row.action.op==='skill'?row.action.steps:[row.action];gravity+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;accepted+=row.ok?1:0;
   const d=desc(s);if(previous)travel+=distance(previous,d);previous=d;
   if(i%10===0){archive.push(d);if(archive.length>40)archive.shift();if(s.objects.length>=3)bins.add([d[1],d[2],d[3],d[7],d[8],d[9]].map(v=>Math.min(3,Math.floor(v*4))).join(':'));}
  }
  rows.push({seed,mode,structuralBins:bins.size,descriptorTravel:travel,gravityRate:gravity/s.skillStats.physicalSteps,objects:s.objects.length,accepted,skills:s.skillStats.discovered,physicalSteps:s.skillStats.physicalSteps});
 }
 const summary=Object.fromEntries(['baseline','novelty','mixed'].map(k=>{const a=rows.filter(x=>x.mode===k),mean=p=>a.reduce((s,x)=>s+x[p],0)/a.length;return [k,{bins:mean('structuralBins'),travel:mean('descriptorTravel'),gravityRate:mean('gravityRate'),skills:mean('skills'),objects:mean('objects'),physicalSteps:mean('physicalSteps')}];}));
 return {cycles:10800,rows,summary,notes:'No external target. Structural descriptor ignores room dimensions and gravity directly, measures relative distances, contacts, orientation, color relations and shape diversity. Bins derived from same descriptor used in novelty reward; not independent proof of creativity. Equal ticks, not exactly equal sandbox or primitive compute. Mixed uses novelty for 35 of each 100 ticks; no teacher weights.'};
}
console.log(JSON.stringify(run()));
