/* CAIN 2.0 alpha — independent worlds, teacher and comparative archive.
   Original implementation inspired by IMGEP, POET and MAP-Elites. */
(function(root){
'use strict';
const A=typeof module!=='undefined'?require('./core'):root.Autotelic;
const N=32,LIMIT=16,COUNTS=[1,4,8,16],clone=x=>JSON.parse(JSON.stringify(x));
const kinds=['sphere','cube','ring','pyramid'],MISSIONS=['triangle','square','circle','star','silhouette','sphere3d','cube3d'];
const volume=m=>m.kind.endsWith('3d');
function world(i,seed){return {name:'CAIN '+String.fromCharCode(65+i),seed,agent:A.state(seed),mode:'learn',mission:null,reference:null,referenceReview:null,curriculum:null,archive:{},transferLog:[],material:null,materialStats:{trials:0,accepted:0,changed:0},evaluations:[],gravityActions:0,steps:0};}
function create(seed=17,count=4){if(!COUNTS.includes(count))throw Error('Quantidade inválida');return {schema:2,count,worlds:Array.from({length:count},(_,i)=>world(i,(seed+i*2654435761)>>>0||1))};}
function resize(lab,count){if(!COUNTS.includes(count))throw Error('Quantidade inválida');while(lab.worlds.length<count)lab.worlds.push(world(lab.worlds.length,(lab.worlds[0].seed+lab.worlds.length*2654435761)>>>0||1));lab.count=count;return lab;}
function targetAt(kind,x,y,z=0,mask=null){if(kind==='triangle')return y>=-1&&y<=1&&Math.abs(x)<=(1-y)/2;if(kind==='square')return Math.abs(x)<=1&&Math.abs(y)<=1;if(kind==='circle')return x*x+y*y<=1;if(kind==='star')return Math.hypot(x,y)<=.7+.3*Math.cos(5*(Math.atan2(y,x)-Math.PI/2));if(kind==='sphere3d')return x*x+y*y+z*z<=1;if(kind==='cube3d')return Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<=1;if(kind==='silhouette'&&mask&&Math.abs(x)<1&&Math.abs(y)<1)return mask[Math.min(7,Math.floor((1-y)*4))*8+Math.min(7,Math.floor((x+1)*4))]>=.35;return false;}
function makeMission(w,kind,repeat=1){
 if(!MISSIONS.includes(kind)||![1,3,5,10].includes(repeat))throw Error('Missão inválida');
 if(kind==='silhouette'&&(!w.reference||Math.max(...w.reference.mass)<.35))throw Error('Importe uma referência visual válida primeiro.');
 const scale=Math.min(kind.endsWith('3d')?2:3,w.agent.world.x*.7,w.agent.world.y*.7,w.agent.world.z*.7);
 w.mission={kind,repeat,scale,...(kind==='silhouette'?{mask:w.reference.mass.slice()}:{}),start:w.agent.cycle,status:'pending',coverage:0,precision:0,best:0,hold:0,armed:true,lastEvaluated:-1,solutions:[],feedbacks:0};w.agent.episodes=[];w.archive={};return w.mission;
}
function footprint(o,x,y){
 const dx=(x-o.x)/o.r,dy=(y-o.y)/o.r,q=dx*dx+dy*dy;
 if(o.kind==='cube')return Math.abs(dx)<=.707&&Math.abs(dy)<=.707;
 if(o.kind==='pyramid')return dy>=-.65&&dy<=1&&Math.abs(dx)<=(1-dy)*.52;
 if(o.kind==='ring')return q<=1&&q>=.42;
 return q<=1;
}
// Raster/voxel evaluator. Fixed absolute target; no points for shrinking the room.
function measure(s,m,fast=false){
 const is3=volume(m),n=is3?12:(fast?20:N),nz=is3?n:1,span=m.scale*1.4,unit=2*span/n,occ=new Uint8Array(n*n*nz),target=new Uint8Array(occ.length);
 let hit=0,fill=0,required=0,outside=0;
 const pos=i=>-span+(i+.5)*unit;
 for(let z=0;z<nz;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(z*n+y)*n+x;if(targetAt(m.kind,pos(x)/m.scale,pos(y)/m.scale,is3?pos(z)/m.scale:0,m.mask)){target[i]=1;required++;}}
 const bodies=s.objects.filter(o=>is3||Math.abs(o.z)<=o.r+.35);
 for(const o of bodies){
  const lo=v=>Math.max(0,Math.floor((v-o.r+span)/unit)),hi=v=>Math.min(n-1,Math.floor((v+o.r+span)/unit));
  // Approximate actual primitive volume, not the collision envelope.
  for(let z=is3?lo(o.z):0;z<=(is3?hi(o.z):0);z++)for(let y=lo(o.y);y<=hi(o.y);y++)for(let x=lo(o.x);x<=hi(o.x);x++){
   const px=pos(x),py=pos(y),pz=is3?pos(z):0;
   const dz=(pz-o.z)/o.r,dx=(px-o.x)/o.r,dy=(py-o.y)/o.r;
   let inside=footprint(o,px,py);
   if(is3){if(o.kind==='cube')inside=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<=1/Math.sqrt(3);else if(o.kind==='ring')inside=(Math.hypot(dx,dy)-.65)**2+dz*dz<=.12;else if(o.kind==='pyramid')inside=inside&&Math.abs(dz)<=(1-dy)*.52&&dx*dx+dy*dy+dz*dz<=1;else inside=dx*dx+dy*dy+dz*dz<=1;}
   if(inside)occ[(z*n+y)*n+x]=1;
  }
  // Penalize protrusions; conservative estimate for out-of-window extent.
  const excess=Math.max(0,Math.abs(o.x)+o.r-span,Math.abs(o.y)+o.r-span,is3?Math.abs(o.z)+o.r-span:0);
  if(excess)outside+=Math.min(1,excess/(2*o.r))*(is3?4*Math.PI*o.r**3/(3*unit**3):Math.PI*o.r**2/unit**2);
 }
 for(let i=0;i<occ.length;i++)if(occ[i]){fill++;if(target[i])hit++;}
 const coverage=hit/Math.max(1,required),precision=hit/Math.max(1,fill+outside),score=coverage+precision?2*coverage*precision/(coverage+precision):0;
 const hist=kinds.map(k=>bodies.filter(o=>o.kind===k&&Math.abs(o.x)<=span&&Math.abs(o.y)<=span&&(!is3||Math.abs(o.z)<=span)).length),total=hist.reduce((a,b)=>a+b,0)||1;
 const local=bodies.filter(o=>Math.abs(o.x)<=span&&Math.abs(o.y)<=span&&(!is3||Math.abs(o.z)<=span));
 const signature=[...hist.map(x=>x/total),local.length/96,local.length?local.reduce((a,o)=>a+o.r,0)/local.length/1.2:0];
 return {coverage,precision,score,signature,occ:Array.from(occ),target:Array.from(target),n,nz,span};
}
function distanceSignature(a,b){return a.reduce((sum,v,i)=>sum+Math.abs(v-(b[i]||0)),0);}
function missionPolicy(w){
 const m=w.mission;
 const score=s=>{
  const q=measure(s,m);
  if(!m.armed)return 1-q.score;
  const novelty=m.solutions.length?Math.min(...m.solutions.map(p=>distanceSignature(q.signature,p.signature))):1;
  return q.coverage*.65+q.score*.35-.85*Math.max(0,.8-q.precision)+(m.solutions.length?Math.min(.5,novelty)*.22:0);
 };
 let cacheState=null,cache=null;
 function propose(s,rnd,fallback){
  if(cacheState!==s){cacheState=s;cache=measure(s,m,true);}
  const q=cache,missing=[];for(let i=0;i<q.target.length;i++)if(q.target[i]&&!q.occ[i])missing.push(i);
  if(!m.armed)return fallback();
  const outside=s.objects.filter(o=>Math.abs(o.x)>m.scale*1.05||Math.abs(o.y)>m.scale*1.05||(volume(m)&&Math.abs(o.z)>m.scale*1.05)||(!volume(m)&&Math.abs(o.z)>o.r+.35));
  if(outside.length&&rnd()<.3)return {op:'erase',id:outside[Math.floor(rnd()*outside.length)].id};
  if(rnd()<.16||!missing.length)return fallback();
  const cell=missing[Math.floor(rnd()*missing.length)],x=cell%q.n,y=Math.floor(cell/q.n)%q.n,z=Math.floor(cell/(q.n*q.n)),unit=2*q.span/q.n,pos=i=>-q.span+(i+rnd())*unit;
  const radius=.30+.65*rnd(),o={kind:kinds[Math.floor(rnd()*kinds.length)],r:radius,x:pos(x),y:pos(y),z:volume(m)?pos(z):(rnd()-.5)*Math.min(1.6,radius*2+.65),hue:rnd()*360};
  if(rnd()<.22&&s.objects.length){const a=s.objects[Math.floor(rnd()*s.objects.length)],field=['x','y','z'][Math.floor(rnd()*3)];return {op:'edit',id:a.id,field,delta:Math.max(-1,Math.min(1,o[field]-a[field]))};}
  return {op:'new',object:o};
 }
 return {score,propose};
}
function missionReference(s,m){
 const mass=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const px=((x+(i+.5)/4)/4-1)*s.world.x,py=(1-(y+(j+.5)/4)/4)*s.world.y;
  if(targetAt(m.kind,px/m.scale,py/m.scale,0,m.mask))n++;
 }mass.push(n/16);}
 return {mass,hues:Array(64).fill(-1)};
}
function evaluate(w){
 const m=w.mission;if(!m||m.status==='complete'||m.lastEvaluated===w.agent.cycle)return null;
 if(m.lastEvaluated!==w.agent.cycle-1)m.hold=0;m.lastEvaluated=w.agent.cycle;
 const q=measure(w.agent,m);m.coverage=q.coverage;m.precision=q.precision;m.best=Math.max(m.best,q.score);
 if(!m.armed&&(q.coverage<.55||q.precision<.55)){m.armed=true;m.hold=0;w.agent.episodes=[];}
 const qualifies=q.coverage>=(volume(m)?.45:.75)&&q.precision>=.8&&A.check(w.agent);
 m.hold=qualifies?m.hold+1:0;
 if(m.armed&&m.hold>=3){
  const different=m.solutions.every(p=>distanceSignature(q.signature,p.signature)>=.5);
  if(different){m.solutions.push({cycle:w.agent.cycle,coverage:q.coverage,precision:q.precision,signature:q.signature,objects:clone(w.agent.objects),room:clone(w.agent.world)});m.armed=false;w.agent.episodes=[];if(w.mode==='learn'){m.feedbacks++;A.feedback(w.agent,1);}
   w.evaluations.push({cycle:w.agent.cycle,mission:m.kind,reward:w.mode==='learn'?1:0,coverage:q.coverage,precision:q.precision,solution:m.solutions.length});if(w.evaluations.length>100)w.evaluations.shift();
   if(m.solutions.length>=m.repeat)m.status='complete';
  }
 }
 return q;
}
function remember(w){
 const v=A.observe(w.agent),bin=[Math.min(3,Math.floor(v[0]*4)),Math.min(3,Math.floor(v[2]*4)),Math.min(3,Math.floor(v[3]*4))].join(':');
 const score=w.mission?measure(w.agent,w.mission).score:w.reference?A.visualScore(w.agent,w.reference):null;
 if(score!==null&&w.archive[bin]&&w.archive[bin].score!==null&&w.archive[bin].score>=score)return;
 if(score===null&&w.archive[bin])return;
 w.archive[bin]={cycle:w.agent.cycle,score,context:w.mission?'mission:'+w.mission.kind:w.reference?'reference':'free',objects:clone(w.agent.objects),room:clone(w.agent.world),vector:v};
}
function setReference(w,ref){if(!A.validVisual(ref))throw Error('Referência inválida');w.reference=clone(ref);w.referenceReview={score:0,best:0,hold:0,validated:false,feedbacks:0};w.archive={};w.agent.episodes=[];}
function reviewReference(w){
 if(!w.reference||w.mission?.status==='pending')return;
 const v=w.referenceReview||(w.referenceReview={score:0,best:0,hold:0,validated:false,feedbacks:0});
 v.score=A.visualScore(w.agent,w.reference);v.best=Math.max(v.best,v.score);v.hold=v.score>=.7&&w.agent.objects.length>=5&&A.check(w.agent)?v.hold+1:0;
 if(!v.validated&&v.hold>=3){v.validated=true;if(w.mode==='learn'){A.feedback(w.agent,1);v.feedbacks++;}w.evaluations.push({cycle:w.agent.cycle,reference:true,reward:w.mode==='learn'?1:0,score:v.score});if(w.evaluations.length>100)w.evaluations.shift();}
}
// Image matter: a separate, non-solid collage layer bound to existing bodies.
// Every tile preserves real sampled RGBA pixels from its source. The core
// still owns all solid geometry and collision rules.
function setMaterial(w,rgba){
 if(!rgba||rgba.length!==1024||!Array.from(rgba).every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw Error('Material inválido');
 w.material={pixels:Array.from(rgba),bindings:{},revision:0};w.materialStats={trials:0,accepted:0,changed:0};
}
function materialTrial(w){
 const m=w.material,s=w.agent;if(!m||!s.objects.length||w.mode!=='learn')return;
 const rand=()=>{let x=s.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0||1;return s.seed/4294967296;};
 for(const id of Object.keys(m.bindings))if(!s.objects.some(o=>String(o.id)===id))delete m.bindings[id];
 const o=s.objects[Math.floor(rand()*s.objects.length)],old=m.bindings[o.id],tile=Math.floor(rand()*16),turn=Math.floor(rand()*4);
 const cost=(id,t)=>{let h=0,sat=0;const x=(t%4)*4,y=Math.floor(t/4)*4;for(let j=0;j<4;j++)for(let i=0;i<4;i++){const k=((y+j)*16+x+i)*4,r=m.pixels[k],g=m.pixels[k+1],b=m.pixels[k+2];h+=(r-b)/255;sat+=(Math.max(r,g,b)-Math.min(r,g,b))/255;}
 const body=s.objects.find(q=>q.id===id);const warmth=Math.cos(body.hue*Math.PI/180);const uses=Object.values(m.bindings).filter(b=>b.tile===t).length;return .6*(1-Math.abs(h/16-warmth)/2)+.25*sat/16-.04*uses;};
 w.materialStats.trials++;
 // Stochastic local evaluation. Rotations remain exploratory; do not claim
 // they improve the metric (the metric is invariant to rotation).
 if(!old||cost(o.id,tile)>cost(o.id,old.tile)+.015||rand()<.08){
  m.bindings[o.id]={tile,turn};m.revision++;w.materialStats.accepted++;if(!old||old.tile!==tile||old.turn!==turn)w.materialStats.changed++;
 }
}
function startCurriculum(w){w.curriculum={index:0,completed:[],order:['triangle','square','circle','star','sphere3d','cube3d'],finished:false};makeMission(w,w.curriculum.order[0],1);}
function advanceCurriculum(w){const c=w.curriculum;if(!c||c.finished||w.mission?.status!=='complete')return;c.completed.push({kind:w.mission.kind,cycle:w.agent.cycle,solutions:clone(w.mission.solutions)});c.index++;if(c.index>=c.order.length){c.finished=true;return;}makeMission(w,c.order[c.index],1);}
function tick(w){
 const s=w.agent;s.visualPlane=!!(w.mission?.status==='pending');s.visualRef=s.visualPlane?missionReference(s,w.mission):w.reference;
 const policy=w.mode==='learn'&&w.mission?.status==='pending'?missionPolicy(w):null;
 const row=A.tick(s,w.mode,policy),actions=row.action.op==='skill'?row.action.steps:[row.action];
 w.steps+=actions.length;w.gravityActions+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;
 evaluate(w);reviewReference(w);if(w.material){for(const id of Object.keys(w.material.bindings))if(!s.objects.some(o=>String(o.id)===id))delete w.material.bindings[id];if(s.cycle%3===0)materialTrial(w);}
 if(s.cycle%25===0)remember(w);advanceCurriculum(w);return row;
}
function report(w){return {name:w.name,seed:w.seed,mode:w.mode,cycles:w.agent.cycle,steps:w.steps,gravityActions:w.gravityActions,gravityRate:w.steps?w.gravityActions/w.steps:0,objects:w.agent.objects.length,accepted:w.agent.stats.accepted,blocked:w.agent.stats.blocked,goalHits:w.agent.stats.goalHits,skills:clone(w.agent.skillStats),referenceScore:w.reference&&!w.agent.visualPlane?A.visualScore(w.agent,w.reference):null,referenceReview:clone(w.referenceReview||null),referenceProvenance:clone(w.referenceProvenance||null),mission:clone(w.mission),curriculum:clone(w.curriculum||null),transferLog:clone(w.transferLog||[]),materialStats:clone(w.materialStats||null),materialBindings:w.material?Object.keys(w.material.bindings).length:0,evaluations:clone(w.evaluations),archive:clone(w.archive)};}
function restore(lab){
 if(!lab||lab.schema!==2||!COUNTS.includes(lab.count)||!Array.isArray(lab.worlds)||lab.worlds.length<lab.count||lab.worlds.length>LIMIT)throw Error('Laboratório inválido');
 return {schema:2,count:lab.count,worlds:lab.worlds.map(w=>{
  if(typeof w.name!=='string'||!w.name.length||w.name.length>60||!['learn','random'].includes(w.mode)||!Number.isSafeInteger(w.seed)||!Number.isSafeInteger(w.steps)||w.steps<0||!Number.isSafeInteger(w.gravityActions)||w.gravityActions<0||w.gravityActions>w.steps)throw Error('Mundo inválido');
  if(w.reference&&!A.validVisual(w.reference))throw Error('Referência inválida');
  const agent=A.restore(w.agent);
  if(w.mission&&(!MISSIONS.includes(w.mission.kind)||![1,3,5,10].includes(w.mission.repeat)||!Number.isFinite(w.mission.scale)||w.mission.scale<=0||w.mission.scale>3||!Array.isArray(w.mission.solutions)||w.mission.solutions.length>w.mission.repeat||!['pending','complete'].includes(w.mission.status)))throw Error('Missão inválida');
  if(!w.archive||typeof w.archive!=='object'||Object.keys(w.archive).length>64||!Array.isArray(w.evaluations)||w.evaluations.length>100)throw Error('Histórico inválido');
  if(w.material&&(!Array.isArray(w.material.pixels)||w.material.pixels.length!==1024||!w.material.pixels.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||!w.material.bindings||Object.keys(w.material.bindings).length>A.MAX||!Object.values(w.material.bindings).every(v=>v&&Number.isInteger(v.tile)&&v.tile>=0&&v.tile<16&&Number.isInteger(v.turn)&&v.turn>=0&&v.turn<4)))throw Error('Material inválido');
  return {...clone(w),material:w.material||null,materialStats:w.materialStats||{trials:0,accepted:0,changed:0},referenceReview:w.referenceReview||null,curriculum:w.curriculum||null,transferLog:w.transferLog||[],agent};
 })};
}
const api={create,resize,makeMission,startCurriculum,setMaterial,measure,missionReference,evaluate,tick,setReference,report,restore,targetAt,MISSIONS,COUNTS,LIMIT};if(typeof module!=='undefined')module.exports=api;else root.CainLab=api;
})(globalThis);
