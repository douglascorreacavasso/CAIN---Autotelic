/* CAIN 2.0 alpha — independent worlds, teacher and comparative archive.
   Original implementation inspired by IMGEP, POET and MAP-Elites. */
(function(root){
'use strict';
const A=typeof module!=='undefined'?require('./core'):root.Autotelic;
const N=32,LIMIT=16,COUNTS=[1,4,8,16],clone=x=>JSON.parse(JSON.stringify(x));
const kinds=['sphere','cube','ring','pyramid'];
function world(i,seed){return {name:'CAIN '+String.fromCharCode(65+i),seed,agent:A.state(seed),mode:'learn',mission:null,reference:null,referenceReview:null,archive:{},evaluations:[],gravityActions:0,steps:0};}
function create(seed=17,count=4){if(!COUNTS.includes(count))throw Error('Quantidade inválida');return {schema:2,count,worlds:Array.from({length:count},(_,i)=>world(i,(seed+i*2654435761)>>>0||1))};}
function resize(lab,count){if(!COUNTS.includes(count))throw Error('Quantidade inválida');while(lab.worlds.length<count)lab.worlds.push(world(lab.worlds.length,(lab.worlds[0].seed+lab.worlds.length*2654435761)>>>0||1));lab.count=count;return lab;}
function targetAt(kind,x,y){if(kind==='triangle')return y>=-1&&y<=1&&Math.abs(x)<=(1-y)/2;if(kind==='square')return Math.abs(x)<=1&&Math.abs(y)<=1;if(kind==='circle')return x*x+y*y<=1;return false;}
function makeMission(w,kind,repeat=1){
 if(!['triangle','square','circle'].includes(kind)||![1,3,5,10].includes(repeat))throw Error('Missão inválida');
 const scale=Math.min(3,w.agent.world.x*.7,w.agent.world.y*.7);
 w.mission={kind,repeat,scale,start:w.agent.cycle,status:'pending',coverage:0,precision:0,best:0,hold:0,armed:true,lastEvaluated:-1,solutions:[],feedbacks:0};w.agent.episodes=[];w.archive={};return w.mission;
}
function footprint(o,x,y){
 const dx=(x-o.x)/o.r,dy=(y-o.y)/o.r,q=dx*dx+dy*dy;
 if(o.kind==='cube')return Math.abs(dx)<=.707&&Math.abs(dy)<=.707;
 if(o.kind==='pyramid')return dy>=-.65&&dy<=1&&Math.abs(dx)<=(1-dy)*.52;
 if(o.kind==='ring')return q<=1&&q>=.42;
 return q<=1;
}
function measure(s,m){
 const span=m.scale*1.4,area=(2*span/N)**2,occ=[],plane=s.objects.filter(o=>Math.abs(o.z)<=o.r+.35);let hit=0,fill=0,required=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=((i+.5)/N*2-1)*span,y=(1-(j+.5)/N*2)*span;
  const t=targetAt(m.kind,x/m.scale,y/m.scale),b=plane.some(o=>footprint(o,x,y));
  occ.push(b);if(t)required++;if(b)fill++;if(t&&b)hit++;
 }
 let outside=0;for(const o of plane)if(Math.abs(o.x)-o.r>span||Math.abs(o.y)-o.r>span)outside+=Math.PI*o.r*o.r/area;
 const coverage=hit/Math.max(1,required),precision=hit/Math.max(1,fill+outside),score=coverage+precision?2*coverage*precision/(coverage+precision):0;
 const hist=kinds.map(k=>plane.filter(o=>o.kind===k&&Math.abs(o.x)<=span&&Math.abs(o.y)<=span).length),total=hist.reduce((a,b)=>a+b,0)||1;
 return {coverage,precision,score,signature:hist.map(x=>x/total),occ};
}
function missionReference(s,m){
 const mass=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++){let n=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const px=((x+(i+.5)/4)/4-1)*s.world.x,py=(1-(y+(j+.5)/4)/4)*s.world.y;
  if(targetAt(m.kind,px/m.scale,py/m.scale))n++;
 }mass.push(n/16);}
 return {mass,hues:Array(64).fill(-1)};
}
function evaluate(w){
 const m=w.mission;if(!m||m.status==='complete'||m.lastEvaluated===w.agent.cycle)return null;
 if(m.lastEvaluated!==w.agent.cycle-1)m.hold=0;m.lastEvaluated=w.agent.cycle;
 const q=measure(w.agent,m);m.coverage=q.coverage;m.precision=q.precision;m.best=Math.max(m.best,q.score);
 if(q.coverage<.55||q.precision<.55){m.armed=true;m.hold=0;}
 const qualifies=q.coverage>=.75&&q.precision>=.8&&A.check(w.agent);
 m.hold=qualifies?m.hold+1:0;
 if(m.armed&&m.hold>=3){
  const different=m.solutions.every(p=>p.signature.reduce((a,v,i)=>a+Math.abs(v-q.signature[i]),0)>=.5);
  if(different){m.solutions.push({cycle:w.agent.cycle,coverage:q.coverage,precision:q.precision,signature:q.signature,objects:clone(w.agent.objects),room:clone(w.agent.world)});m.armed=false;if(w.mode==='learn'){m.feedbacks++;A.feedback(w.agent,1);}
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
function tick(w){
 const s=w.agent;s.visualPlane=!!(w.mission?.status==='pending');s.visualRef=s.visualPlane?missionReference(s,w.mission):w.reference;
 const row=A.tick(s,w.mode),actions=row.action.op==='skill'?row.action.steps:[row.action];
 w.steps+=actions.length;w.gravityActions+=actions.filter(a=>a.op==='world'&&a.field==='gravity').length;
 evaluate(w);reviewReference(w);
 if(s.cycle%25===0)remember(w);return row;
}
function report(w){return {name:w.name,seed:w.seed,mode:w.mode,cycles:w.agent.cycle,steps:w.steps,gravityActions:w.gravityActions,gravityRate:w.steps?w.gravityActions/w.steps:0,objects:w.agent.objects.length,accepted:w.agent.stats.accepted,blocked:w.agent.stats.blocked,goalHits:w.agent.stats.goalHits,skills:clone(w.agent.skillStats),referenceScore:w.reference&&!w.agent.visualPlane?A.visualScore(w.agent,w.reference):null,referenceReview:clone(w.referenceReview||null),mission:clone(w.mission),evaluations:clone(w.evaluations),archive:clone(w.archive)};}
function restore(lab){
 if(!lab||lab.schema!==2||!COUNTS.includes(lab.count)||!Array.isArray(lab.worlds)||lab.worlds.length<lab.count||lab.worlds.length>LIMIT)throw Error('Laboratório inválido');
 return {schema:2,count:lab.count,worlds:lab.worlds.map(w=>{
  if(typeof w.name!=='string'||!w.name.length||w.name.length>60||!['learn','random'].includes(w.mode)||!Number.isSafeInteger(w.seed)||!Number.isSafeInteger(w.steps)||w.steps<0||!Number.isSafeInteger(w.gravityActions)||w.gravityActions<0||w.gravityActions>w.steps)throw Error('Mundo inválido');
  if(w.reference&&!A.validVisual(w.reference))throw Error('Referência inválida');
  const agent=A.restore(w.agent);
  if(w.mission&&(!['triangle','square','circle'].includes(w.mission.kind)||![1,3,5,10].includes(w.mission.repeat)||!Number.isFinite(w.mission.scale)||w.mission.scale<=0||w.mission.scale>3||!Array.isArray(w.mission.solutions)||w.mission.solutions.length>w.mission.repeat||!['pending','complete'].includes(w.mission.status)))throw Error('Missão inválida');
  if(!w.archive||typeof w.archive!=='object'||Object.keys(w.archive).length>64||!Array.isArray(w.evaluations)||w.evaluations.length>100)throw Error('Histórico inválido');
  return {...clone(w),referenceReview:w.referenceReview||null,agent};
 })};
}
const api={create,resize,makeMission,measure,missionReference,evaluate,tick,setReference,report,restore,targetAt,COUNTS,LIMIT};if(typeof module!=='undefined')module.exports=api;else root.CainLab=api;
})(globalThis);
