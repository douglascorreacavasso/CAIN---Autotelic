/* Free creation: synchronized teacher worlds and selective skill transfer.
   No external objective in student worlds. Native simulated teachers only. */
const A=require('../programa/motores/core'),L=require('../programa/motores/laboratory'),bank=require('../documentos/experimentos/transferencia-hibrida.json').bank;
const copy=x=>JSON.parse(JSON.stringify(x)),clamp=x=>Math.max(0,Math.min(1,x));
function desc(s){
 const o=s.objects,n=o.length;if(!n)return Array(10).fill(0);
 const center=['x','y','z'].map(k=>o.reduce((a,p)=>a+p[k],0)/n);let near=0,links=0,axis=[0,0,0],col=0,rad=0,spread=0;
 for(let i=0;i<n;i++){const p=o[i];rad+=p.r;spread+=Math.hypot(p.x-center[0],p.y-center[1],p.z-center[2]);let min=Infinity;
  for(let j=0;j<n;j++)if(i!==j){const q=o[j],d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);min=Math.min(min,d-p.r-q.r);
   if(j>i&&d<p.r+q.r+.8){links++;const dif=[Math.abs(p.x-q.x),Math.abs(p.y-q.y),Math.abs(p.z-q.z)];axis[dif.indexOf(Math.max(...dif))]++;col+=(1+Math.cos((p.hue-q.hue)*Math.PI/180))/2;}
  }near+=Number.isFinite(min)?Math.min(4,Math.max(0,min)):4;
 }
 return [n/96,clamp(spread/n/8),near/n/4,clamp(links/n/3),...axis.map(v=>v/Math.max(1,links)),col/Math.max(1,links),rad/n/1.2,new Set(o.map(p=>p.kind)).size/4];
}
function dist(a,b){return Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);}
function score(s,archive,balanced){
 const v=desc(s),ds=archive.map(x=>dist(x,v)).sort((a,b)=>a-b),k=Math.min(5,ds.length),nov=ds.slice(0,k).reduce((a,b)=>a+b,0)/k;
 const n=s.objects.length;
 return nov+.04*Math.min(1,n/8)-(balanced?.26*Math.max(0,(6-n)/6)+.26*Math.max(0,(n-84)/12):0);
}
function independent(s){
 const o=s.objects,n=o.length;if(n<3)return null;
 const adj=o.map(()=>[]);let edges=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.hypot(o[i].x-o[j].x,o[i].y-o[j].y,o[i].z-o[j].z)<=o[i].r+o[j].r+.55){edges++;adj[i].push(j);adj[j].push(i);}
 const seen=new Set();let comps=0,largest=0;
 for(let i=0;i<n;i++)if(!seen.has(i)){comps++;let size=0;const stack=[i];seen.add(i);while(stack.length){size++;for(const j of adj[stack.pop()])if(!seen.has(j)){seen.add(j);stack.push(j);}}largest=Math.max(largest,size);}
 const colors=new Set(o.map(p=>Math.floor(p.hue/45))).size;
 return {bin:[Math.min(5,Math.floor(comps/n*6)),Math.min(5,Math.floor(edges/n*3)),Math.min(5,Math.floor(largest/n*6)),Math.min(5,Math.floor(colors*6/8))].join(':'),largest:largest/n,edges};
}
function warm(s){s.model=copy(bank.model);s.skills=bank.skills.map(v=>({...copy(v),sourceOrigin:copy(v.origin),origin:[0,0]}));return A.restore(s);}
function makeTeachers(seed){
 return ['triangle','square','perception','free'].map((name,i)=>{const w=L.create((seed+i*113+1000)>>>0,1).worlds[0];if(i<2)L.makeMission(w,name,1);else if(i===2)L.setReference(w,A.scienceRef(6));return {name,w};});
}
function transfer(s,teachers,archive,log){
 // At most one skill each exchange. Source proof is not enough: validate in
 // student's present world against own same-horizon deterministic alternative.
 const known=new Set([...s.skills,...s.skillMemory].map(x=>x.id));
 const pool=teachers.flatMap(t=>[...t.w.agent.skills,...t.w.agent.skillMemory].filter(x=>x.wins>0&&!known.has(x.id)).map(x=>({x,source:t.name}))).sort((a,b)=>b.x.wins-a.x.wins||b.x.mean-a.x.mean).slice(0,8);
 let best=null;
 for(const {x,source} of pool){
  const trial=A.skillTrial(s,x.steps);log.trials++;
  if(!trial.ok||!A.check(trial))continue;
  const control=A.restore(copy(s));for(let j=0;j<x.steps.length;j++)A.tick(control,'random');
  const gain=score(trial,archive,true)-score(control,archive,true),own=score(trial,archive,true)-score(s,archive,true);
  if(gain>.015&&own>.005&&(!best||gain>best.gain))best={x,source,gain};
 }
 if(best&&s.skills.length<A.SKILL_LIMIT){const v={...copy(best.x),source:best.source,sourceOrigin:copy(best.x.origin),origin:[s.cycle,s.cycle],tests:0,wins:0,mean:0};s.skills.push(v);log.adopted++;log.sources[best.source]=(log.sources[best.source]||0)+1;}
}
function run(){
 const rows=[],conditions=['baseline','novelty','balanced','warmBalanced','live'];
 for(const seed of [211,313,419,521,631,733]){
  const teachers=makeTeachers(seed),students=conditions.map(mode=>({mode,s:mode==='warmBalanced'||mode==='live'?warm(A.state(seed)):A.state(seed),archive:[desc(A.state(seed))],bins:new Set(),extremes:0,gravity:0,accepted:0,log:{trials:0,adopted:0,sources:{}},ownBins:new Set(),connected:0,samples:0,novelSnapshots:[]}));
  for(let i=0;i<500;i++){
   // Round-robin updates: same observation time, not actual parallel threads.
   for(const t of teachers){L.tick(t.w);if(!A.check(t.w.agent))throw Error('teacher geometry');}
   for(const x of students){
    const {s,mode,archive}=x,policy=mode==='baseline'?null:{score:q=>score(q,archive,mode!=='novelty'),propose:(q,r,f)=>f()};
    if(mode==='live'&&i>0&&i%50===0)transfer(s,teachers,archive,x.log);
    const row=A.tick(s,'learn',policy);if(!A.check(s))throw Error('student geometry');
    const actions=row.action.op==='skill'?row.action.steps:[row.action];x.gravity+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;x.accepted+=+row.ok;
    if(s.objects.length<3||s.objects.length>=94)x.extremes++;
    if(i%10===0){const d=desc(s);archive.push(d);if(archive.length>40)archive.shift();if(s.objects.length>=3)x.ownBins.add([d[1],d[2],d[3],d[7],d[8],d[9]].map(v=>Math.min(3,Math.floor(v*4))).join(':'));const e=independent(s);if(e){if(!x.bins.has(e.bin)&&x.novelSnapshots.length<3)x.novelSnapshots.push({cycle:s.cycle,bin:e.bin,objects:copy(s.objects),room:copy(s.world)});x.bins.add(e.bin);x.connected+=e.largest;x.samples++;}}
   }
  }
  for(const x of students){const {s}=x;const restored=A.restore(copy(s));if(JSON.stringify(A.tick(restored))!==JSON.stringify(A.tick(s)))throw Error('restore');rows.push({seed,mode:x.mode,independentBins:x.bins.size,optimizedBins:x.ownBins.size,extremes:x.extremes/500,largestComponent:x.connected/Math.max(1,x.samples),gravityRate:x.gravity/(s.skillStats.physicalSteps-1),discoveries:s.skillStats.discovered,transfer:x.log,finalObjects:s.objects.length,physicalSteps:s.skillStats.physicalSteps,examples:x.novelSnapshots});}
 }
 const summary=Object.fromEntries(conditions.map(k=>{const a=rows.filter(x=>x.mode===k),mean=p=>a.reduce((s,x)=>s+x[p],0)/a.length;return [k,{independentBins:mean('independentBins'),optimizedBins:mean('optimizedBins'),extremes:mean('extremes'),largestComponent:mean('largestComponent'),gravityRate:mean('gravityRate'),discoveries:mean('discoveries'),transferTrials:a.reduce((s,x)=>s+x.transfer.trials,0),transfers:a.reduce((s,x)=>s+x.transfer.adopted,0)}];}));
 return {teacherCycles:12000,studentCycles:15000,extraRestoreTicks:60,summary,rows,notes:'Four teachers and five students advance in interleaved time; no external pretrained creative models. Free agents never receive teacher targets. A compatible skill must pass geometry and same-horizon random alternative in current student context; no automatic execution. Imported bank is exact saved knowledge from prior experiment. Soft penalties discourage empty/saturated scenes, not forbid them. Independent metric uses proximity graph topology, dominant component and hue bins, distinct from optimized continuous descriptor but related spatial features; no claim of subjective or functional creativity. Equal live ticks; exchange and novelty incur extra sandbox compute.'};
}
console.log(JSON.stringify(run()));
