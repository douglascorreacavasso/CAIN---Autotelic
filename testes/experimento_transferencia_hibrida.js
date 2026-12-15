/* CAIN V2: direct reuse + native learned weights + continual adaptation.
   Experimental only. No external creative checkpoints in these trials. */
const A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const priorFile=require('../documentos/experimentos/observacao-ponderada.json');
const K=['sphere','cube','ring','pyramid'],clone=x=>JSON.parse(JSON.stringify(x)),clamp=x=>Math.max(0,Math.min(1,x));
const rng=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
function proposal(s,m,r){return {kind:K[Math.floor(r()*4)],r:.24+.72*r(),x:(r()*2-1)*m.scale,y:(r()*2-1)*m.scale,z:(r()-.5)*1.3,hue:r()*360};}
function feature(s,m,o){
 const x=o.x/m.scale,y=o.y/m.scale;let around=0;
 for(let j=0;j<8;j++){const a=j*Math.PI/4;if(L.targetAt(m.kind,x+Math.cos(a)*o.r/m.scale,y+Math.sin(a)*o.r/m.scale,0,m.mask))around++;}
 const nearest=s.objects.length?Math.min(...s.objects.map(p=>Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)-p.r-o.r)):2;
 return [+L.targetAt(m.kind,x,y,0,m.mask),around/8,clamp(Math.hypot(x,y)/1.5),o.r/1.2,clamp(Math.abs(o.z)/(o.r+.35)),clamp((nearest+1)/3),clamp(s.objects.filter(p=>Math.hypot(p.x-o.x,p.y-o.y)<2*o.r).length/5),s.objects.length/96,...K.map(k=>+(o.kind===k))];
}
function score(s,m){const q=L.measure(s,m);return q.coverage*.65+q.score*.35-.85*Math.max(0,.8-q.precision);}
function makeBank(){
 const teachers=[],skills=new Map(),model={},manifest={};
 for(const [i,t] of ['triangle','square','perception','free'].entries()){
  const w=L.create(701+i*71,1).worlds[0];if(t==='triangle'||t==='square')L.makeMission(w,t,1);
  if(t==='perception')L.setReference(w,A.scienceRef(0));
  for(let j=0;j<350;j++){L.tick(w);if(!A.check(w.agent))throw Error('source invariant');}
  const s=w.agent;
  for(const [k,v] of Object.entries(s.model))if(!model[k]||model[k].n<v.n){model[k]=clone(v);manifest[k]=t;}
  for(const v of [...s.skills,...s.skillMemory])if(v.wins>0&&(!skills.has(v.id)||v.wins>skills.get(v.id).wins))skills.set(v.id,{...clone(v),source:t});
  teachers.push({name:t,cycles:s.cycle,classes:Object.keys(s.model).length,skills:s.skills.length+s.skillMemory.length,proved:[...s.skills,...s.skillMemory].filter(v=>v.wins>0).length});
 }
 const picked=[...skills.values()].sort((a,b)=>b.wins-a.wins||b.mean-a.mean).slice(0,48);
 const bank={model,skills:picked,manifest,teachers};
 return bank;
}
function init(s,bank){s.model=clone(bank.model);s.skills=bank.skills.map(v=>{const q=clone(v);q.sourceOrigin=q.origin;q.origin=[0,0];return q;});const validated=A.restore(clone(s));if(Object.keys(validated.model).length!==Object.keys(bank.model).length||validated.skills.length!==bank.skills.length)throw Error('transfer rejected');if(s.cycle||s.objects.length||s.skillStats.discovered)throw Error('fake experience');return validated;}
function net(weights){const w=clone(weights);const forward=x=>{const h=w.weights.map((row,i)=>Math.tanh(w.bias[i]+row.reduce((a,v,j)=>a+v*x[j],0)));return {h,p:1/(1+Math.exp(-(w.b+w.out.reduce((a,v,i)=>a+v*h[i],0))))};};return {predict:x=>forward(x).p,update(x,y,rate){const {h,p}=forward(x),g=p-y;for(let j=0;j<h.length;j++)w.out[j]-=rate*g*h[j];w.b-=rate*g;},weights:w};}
function probeSet(){const r=rng(7171),out=[];for(const k of ['triangle','square','circle']){const w=L.create(87,1).worlds[0];L.makeMission(w,k,1);for(let i=0;i<40;i++){L.tick(w);for(let j=0;j<3;j++)out.push(feature(w.agent,w.mission,proposal(w.agent,w.mission,r)));}}return out;}
function independent(s){const o=s.objects,n=o.length;if(n<3)return null;let edges=0,components=0;const seen=new Set(),adj=o.map(()=>[]);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.hypot(o[i].x-o[j].x,o[i].y-o[j].y,o[i].z-o[j].z)<=o[i].r+o[j].r+.55){edges++;adj[i].push(j);adj[j].push(i);}for(let i=0;i<n;i++)if(!seen.has(i)){components++;const stack=[i];seen.add(i);while(stack.length)for(const j of adj[stack.pop()])if(!seen.has(j)){seen.add(j);stack.push(j);}}return [Math.min(5,Math.floor(components/n*6)),Math.min(5,Math.floor(edges/n*3)),Math.min(5,Math.floor(new Set(o.map(p=>Math.floor(p.hue/45))).size*6/8))].join(':');}
function run(){
 const bank=makeBank(),probes=probeSet(),frozen=net(priorFile.models.weighted.weights),rows=[];
 const conditions=['cold','direct','hybrid','online','replay'];
 for(const task of ['silhouette1','silhouette5','silhouette9'])for(const seed of [239,401])for(const condition of conditions){
  const w=L.create(seed,1).worlds[0];if(condition!=='cold')w.agent=init(w.agent,bank);
  L.setReference(w,A.scienceRef(Number(task.slice(10))));L.makeMission(w,'silhouette',1);const s=w.agent,m=w.mission,n=condition==='cold'||condition==='direct'?null:net(frozen.weights),r=rng(seed+9000),buffer=[];
  const policy={score:q=>score(q,m),propose:(q,rand,fallback)=>{if(rand()<.26)return fallback();const choices=Array.from({length:4},()=>proposal(q,m,rand));const vals=choices.map(o=>n?n.predict(feature(q,m,o)):0);return {op:'new',object:choices[vals.indexOf(Math.max(...vals))]};}};
  let late=0,best=0,completion=null,updates=0,gravity=0;
  for(let i=0;i<250;i++){
   s.visualPlane=true;s.visualRef=L.missionReference(s,m);
   const before={objects:s.objects.map(o=>({...o})),world:{...s.world}},v=score(s,m);
   const row=A.tick(s,'learn',policy);if(!A.check(s))throw Error('student invariant');
   const after=score(s,m);
   if(n&&['online','replay'].includes(condition)&&row.action.op==='new'){
    const x=feature(before,m,row.action.object),y=row.ok&&after>v+.002?1:0;n.update(x,y,.025);updates++;
    if(condition==='replay'){buffer.push({x,y});if(buffer.length>128)buffer.shift();const e=buffer[Math.floor(r()*buffer.length)];n.update(e.x,e.y,.0125);const p=probes[Math.floor(r()*probes.length)];n.update(p,frozen.predict(p),.025);}
   }
   const q=L.measure(s,m);if(i>=200)late+=q.score;best=Math.max(best,q.score);L.evaluate(w);if(m.status==='complete'&&completion===null)completion=s.cycle;
   const actions=row.action.op==='skill'?row.action.steps:[row.action];gravity+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;
  }
  const steps=s.skillStats.physicalSteps,drift=n?probes.reduce((a,x)=>a+Math.abs(n.predict(x)-frozen.predict(x)),0)/probes.length:null;
  // Remove teacher, mission and external reference. Evaluate retained native memory
  // under the original free engine, not the task-conditioned network.
  s.visualRef=null;s.visualPlane=false;s.goal=null;s.episodes=[];
  const bins=new Set();let extremes=0,freeGravity=0,freeAccepted=0,priorDiscoveries=s.skillStats.discovered;
  for(let i=0;i<200;i++){const row=A.tick(s);if(!A.check(s))throw Error('free invariant');if(s.objects.length<3||s.objects.length>=94)extremes++;if(i%5===0){const d=independent(s);if(d)bins.add(d);}const actions=row.action.op==='skill'?row.action.steps:[row.action];freeGravity+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;freeAccepted+=+row.ok;}
  const restored=A.restore(clone(s));if(JSON.stringify(A.tick(restored))!==JSON.stringify(A.tick(s)))throw Error('restore not deterministic');
  rows.push({task,seed,condition,late:late/50,best,completion,updates,drift,steps,gravityRate:gravity/steps,freeBins:bins.size,freeExtremes:extremes/200,freeGravity,freeAccepted,freeDiscoveries:s.skillStats.discovered-priorDiscoveries,importedSkills:condition==='cold'?0:bank.skills.length});
 }
 const summary=Object.fromEntries(conditions.map(k=>{const a=rows.filter(x=>x.condition===k),mean=p=>a.reduce((s,x)=>s+x[p],0)/a.length;return [k,{late:mean('late'),best:mean('best'),completed:a.filter(x=>x.completion!==null).length,steps:mean('steps'),updates:mean('updates'),drift:a[0].drift===null?null:mean('drift'),freeBins:mean('freeBins'),freeExtremes:mean('freeExtremes'),freeDiscoveries:mean('freeDiscoveries'),gravityRate:mean('gravityRate')}];}));
 return {teacherCycles:1400,probeCycles:120,studentCycles:13500,extraRestoreTicks:60,bank,summary,rows,notes:'Four native CAIN teachers run sequentially for reproducibility. Direct import uses same-schema EMA estimates and proven skills, source provenance kept, source counters not counted as discoveries. Hybrid directly loads existing 12x12x1 weights from prior experiment. Online updates output head with observed actual task outcomes; replay combines recent outcomes and frozen-network soft targets. Drift is prediction change, not direct measurement of retained performance. All conditions use same proposal budget and task score; seeds paired, physical steps and sandbox compute may differ. Free phase uses original motor without the task-conditioned neural head. No external creative model run or market superiority claim.'};
}
console.log(JSON.stringify(run()));
