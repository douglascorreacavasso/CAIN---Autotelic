/* Observation-only transfer pilot, not production policy.
   Both demonstrators are CAIN variants, NOT external pretrained networks.
   No teacher actions, weights or recipes are copied. */
const A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const K=['sphere','cube','ring','pyramid'];
const rng=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
const clamp=x=>Math.max(0,Math.min(1,x));
const copy=x=>JSON.parse(JSON.stringify(x));
function proposals(s,m,r){
 const x=(r()*2-1)*m.scale,y=(r()*2-1)*m.scale;
 return {kind:K[Math.floor(r()*4)],r:.24+.72*r(),x,y,z:(r()-.5)*1.3,hue:r()*360};
}
function features(s,m,o){
 const x=o.x/m.scale,y=o.y/m.scale,dist=Math.hypot(x,y);
 const hit=L.targetAt(m.kind,x,y,0,m.mask)?1:0;
 let around=0;for(let j=0;j<8;j++){const a=j*Math.PI/4;if(L.targetAt(m.kind,x+Math.cos(a)*o.r/m.scale,y+Math.sin(a)*o.r/m.scale,0,m.mask))around++;}
 const nearest=s.objects.length?Math.min(...s.objects.map(p=>Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)-p.r-o.r)):2;
 const crowd=s.objects.filter(p=>Math.hypot(p.x-o.x,p.y-o.y)<2*o.r).length;
 return [hit,around/8,clamp(dist/1.5),o.r/1.2,clamp(Math.abs(o.z)/(o.r+.35)),clamp((nearest+1)/3),clamp(crowd/5),s.objects.length/96,...K.map(k=>+(o.kind===k))];
}
function examples(before,after,m,r,out){
 // Match identities across observed snapshots. No direct action stream.
 const ids=new Set(before.objects.map(o=>o.id));
 for(const o of after.objects)if(!ids.has(o.id)){
  out.push({x:features(before,m,o),y:1});
  for(let j=0;j<3;j++)out.push({x:features(before,m,proposals(before,m,r)),y:0});
 }
}
function teachers(){
 const data={final:[],trajectory:[],other:[],observations:[]},r=rng(997);
 for(const kind of ['triangle','circle','square'])for(const teacher of ['coverage','perceptual']){
  const w=L.create(131+kind.length,1).worlds[0];L.makeMission(w,kind,1);let prev=copy(w.agent),trans=0;
  for(let i=0;i<240;i++){
   if(teacher==='coverage')L.tick(w);else{w.agent.visualPlane=true;w.agent.visualRef=L.missionReference(w.agent,w.mission);A.tick(w.agent);}
   if(!A.check(w.agent))throw Error('teacher geometry');
   const arr=teacher==='coverage'?data.trajectory:data.other,old=arr.length;examples(prev,w.agent,w.mission,r,arr);trans+=(arr.length-old)/4;prev=copy(w.agent);
  }
  if(teacher==='coverage')examples({...w.agent,objects:[]},w.agent,w.mission,r,data.final);
  data.observations.push({kind,teacher,cycles:240,births:trans,finalBodies:w.agent.objects.length,score:L.measure(w.agent,w.mission).score});
 }return data;
}
// A trainable 12 -> 12 -> 1 MLP, trained from observed positives and sampled negatives.
function train(data,seed=123){
 const r=rng(seed),D=12,H=12,weights=Array.from({length:H},()=>Array.from({length:D},()=> (r()-.5)*.3)),bias=Array(H).fill(0),out=Array.from({length:H},()=> (r()-.5)*.3);let b=0;
 const forward=x=>{const a=weights.map((w,i)=>Math.tanh(bias[i]+w.reduce((s,v,j)=>s+v*x[j],0)));const p=1/(1+Math.exp(-(b+out.reduce((s,v,i)=>s+v*a[i],0))));return {a,p};};
 let loss=0;for(let i=0;i<6000;i++){const e=data[Math.floor(r()*data.length)],{a,p}=forward(e.x),g=(p-e.y)*(e.y?2:1),rate=.035;
  loss+=-(e.y*Math.log(Math.max(p,1e-8))+(1-e.y)*Math.log(Math.max(1-p,1e-8)));
  for(let j=0;j<H;j++){const h=g*out[j]*(1-a[j]*a[j]);out[j]-=rate*g*a[j];bias[j]-=rate*h;for(let k=0;k<D;k++)weights[j][k]-=rate*h*e.x[k];}b-=rate*g;
 }
 return {predict:x=>forward(x).p,weights:{weights,bias,out,b},trainingLoss:loss/6000,examples:data.length};
}
function run(){
 const d=teachers();
 // Train on teacher strata with weights based only on training demonstrations.
 const quality=Object.fromEntries(['coverage','perceptual'].map(t=>[t,d.observations.filter(x=>x.teacher===t).reduce((a,x)=>a+x.score,0)/3]));
 const pick=rng(551),weighted=Array.from({length:d.trajectory.length+d.other.length},()=>{const p=quality.coverage**3/(quality.coverage**3+quality.perceptual**3),pool=pick()<p?d.trajectory:d.other;return pool[Math.floor(pick()*pool.length)];});
 const models={cold:null,trajectory:train(d.trajectory),multi:train([...d.trajectory,...d.other]),weighted:train(weighted)};
 const results=[];
 for(const task of ['star','silhouette4','silhouette10'])for(const seed of [113,197])for(const [condition,model] of Object.entries(models)){
  const w=L.create(seed,1).worlds[0],s=w.agent;if(task.startsWith('silhouette'))L.setReference(w,A.scienceRef(Number(task.slice(10))));
  L.makeMission(w,task==='star'?'star':'silhouette',1);const m=w.mission;
  const policy={score:q=>{const v=L.measure(q,m);return v.coverage*.65+v.score*.35-.85*Math.max(0,.8-v.precision);},
   propose:(q,r,fallback)=>{if(r()<.26)return fallback();const options=Array.from({length:4},()=>proposals(q,m,r));const ranked=options.map(o=>({o,value:model?model.predict(features(q,m,o)):0}));ranked.sort((a,b)=>b.value-a.value);return {op:'new',object:ranked[0].o};}};
  let sum=0,peak=0,completed=null,gravity=0;
  for(let i=0;i<300;i++){s.visualPlane=true;s.visualRef=L.missionReference(s,m);const a=A.tick(s,'learn',policy);if(!A.check(s))throw Error('student geometry');const q=L.measure(s,m);peak=Math.max(peak,q.score);if(i>=250)sum+=q.score;if(a.action.op==='world'&&a.action.field==='gravity')gravity++;
   L.evaluate(w);if(completed===null&&m.status==='complete')completed=s.cycle;
  }
  const guided=L.measure(s,m),skills=s.skillStats.discovered,prior=copy(s);s.visualRef=null;s.visualPlane=false;s.episodes=[];s.goal=null;
  const bins=new Set();let freeGravity=0;
  for(let i=0;i<150;i++){const a=A.tick(s);if(!A.check(s))throw Error('free geometry');const v=A.observe(s);bins.add([v[0],v[2],v[3]].map(x=>Math.min(4,Math.floor(x*5))).join(':'));if(a.action.op==='world'&&a.action.field==='gravity')freeGravity++;}
  results.push({task,seed,condition,lateScore:sum/50,peak,coverage:guided.coverage,precision:guided.precision,completed,skills,guidedSteps:prior.skillStats.physicalSteps,gravity,freeBins:bins.size,freeGravity,freeSkills:s.skillStats.discovered-skills});
 }
 const summary=Object.fromEntries(Object.keys(models).map(k=>{const a=results.filter(x=>x.condition===k),mean=p=>a.reduce((s,x)=>s+x[p],0)/a.length;return [k,{lateScore:mean('lateScore'),peak:mean('peak'),completed:a.filter(x=>x.completed!==null).length,freeBins:mean('freeBins'),freeSkills:mean('freeSkills'),guidedSteps:mean('guidedSteps')}];}));
 return {quality,teacherCycles:1440,studentCycles:10800,teacherExamples:Object.fromEntries(['final','trajectory','other'].map(k=>[k,d[k].length])),teacherObservations:d.observations,models:Object.fromEntries(Object.entries(models).filter(([k,v])=>v).map(([k,v])=>[k,{examples:v.examples,trainingLoss:v.trainingLoss,weights:v.weights}])),summary,results,notes:'Second validation split, new seeds and new silhouettes; star shape reused only with new seeds. Weighted training data resampled using cube of mean observed training teacher score; weight choice motivated by pilot, not universal. Six paired task/seed conditions; same 300 directed + 150 free ticks, same 4 proposals per slot, unequal physical steps possible; teacher trajectories are simulated CAIN variants; no external weights. Final-frame model receives a hypothetical empty scene, an inherent information difference. No teacher policy is available to students at test time.'};
}
console.log(JSON.stringify(run()));
