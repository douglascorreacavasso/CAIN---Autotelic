'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),F=require('../programa/motores/multimodal_feedback'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory'),M=require('../programa/motores/multimodal');
const DEV=Array.from({length:12},(_,i)=>83001+i*19),HOLD=Array.from({length:40},(_,i)=>94001+i*23);
const families=['compact','weave','balance','coupled'];
const clone=x=>JSON.parse(JSON.stringify(x));
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function rgb(h){const x=1-Math.abs((h/60)%2-1),q=h<60?[1,x,0]:h<120?[x,1,0]:h<180?[0,1,x]:h<240?[0,x,1]:h<300?[x,0,1]:[1,0,x];return q.map(v=>Math.round(35+v*200));}
function baseFixture(seed){
 const r=rng(seed),rgba=Array.from({length:1024},(_,i)=>i%4===3?255:15),phase=r()*Math.PI*2,base=r()*360,kind=seed%4;
 for(let x=0;x<8;x++){
  const y=Math.round(3.5+2.15*(kind===0?Math.sin(x*.72+phase):kind===1?Math.cos(x*1.02+phase):kind===2?((x<4?x:7-x)/2-1):Math.sin(x*1.43+phase)));
  const color=rgb((base+x*(35+r()*22))%360);
  for(const yy of [Math.max(1,Math.min(6,y)),Math.max(1,Math.min(6,y+1))])for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=((yy*2+dy)*16+x*2+dx)*4;for(let c=0;c<3;c++)rgba[k+c]=color[c];}
 }
 const audio=[];let ph=r()*Math.PI*2;
 for(let b=0;b<8;b++){
  const amp=.12+.73*r(),freq=170+1050*r();
  for(let i=0;i<128;i++){ph+=2*Math.PI*freq/8000;audio.push(amp*Math.sin(ph)*(.72+.28*Math.sin(Math.PI*i/127)));}
 }
 return {schema:'cain-composition-input/1',visual:{id:'visual-'+seed,rgba},audio:{id:'audio-'+seed,samples:audio,rate:8000},brief:{id:'brief-'+seed,format:'native-lab-world',count:6+seed%3,maxRadius:.42+.02*(seed%4),minKinds:3}};
}

function challenge(seed,index){
 const r=rng(seed^0xcafe929),family=families[index%4],n=6+seed%3,limit=family==='compact'?5.7:family==='weave'?7.4:family==='balance'?7.7:6.5;
 const width=(limit-.95)*(.90+.08*r()),points=[];
 for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*width/(n-1),sign=i%2?1:-1;
   const z=sign*(family==='weave'?.85:family==='compact'?.65:.48)+(.12*Math.sin(i+seed));
   const y=family==='balance'?Math.cos(i*.8)*.45:(i%3-1)*.35;
   points.push({x,y,z});
 }
 const f1=baseFixture(seed*11+123),f2=baseFixture(seed*13+321);
 const task={schema:'cain-creative-challenge/1',id:'task-'+seed,visual:[f1.visual,f2.visual],audio:[f1.audio,f2.audio],layout:{id:'layout-'+seed,points},
 brief:{id:'constraint-'+seed,family,count:n,maxRadius:.46,minKinds:3,maxSpan:limit,gapMax:family==='compact'?2.0:family==='weave'?2.65:family==='balance'?2.55:2.3}};
 const oracle={v:Math.floor(r()*2),a:Math.floor(r()*2)};
 return {task,oracle};
}
function execute(seeds,label){
 const rows=[],avg=x=>x.length?x.reduce((s,v)=>s+v,0)/x.length:null;
 let example=null;
 for(let i=0;i<seeds.length;i++){
  const seed=seeds[i],{task,oracle}=challenge(seed,i),before=JSON.stringify(task);
  const start=process.hrtime.bigint(),r=F.run(task,oracle,seed),ms=Number(process.hrtime.bigint()-start)/1e6;
  assert.equal(JSON.stringify(task),before);const row={seed,split:label,family:task.brief.family,hiddenTargets:oracle,elapsedMs:ms,arms:{}};
  for(const [k,b] of Object.entries(r.arms)){assert.equal(b.attempts,12);assert.equal(b.trials.length,12);assert.equal(b.placementUnknown,0);
   if(b.best){const lab=b.best.lab;assert(A.check(lab.worlds[0].agent));assert.deepEqual(L.restore(clone(lab)),lab);assert.equal(lab.worlds[0].agent.cycle,0);}
   if(k==='feedback'&&b.best?.metrics.pass&&!example)example={seed,family:task.brief.family,world:b.best.lab,metrics:b.best.metrics};
   row.arms[k]={...b,best:b.best?.metrics||null};
  }
  rows.push(row);
 }
 function summarize(rs){const out={};
  for(const k of ['single','prior','feedback']){
   const arms=rs.map(r=>r.arms[k]),best=arms.map(r=>r.best).filter(Boolean);
   out[k]={attempts:arms.reduce((s,r)=>s+r.attempts,0),placements:arms.reduce((s,r)=>s+r.placementsKnown,0),valid:arms.reduce((s,r)=>s+r.valid,0),feasible:arms.reduce((s,r)=>s+r.feasible,0),passing:arms.reduce((s,r)=>s+r.passed,0),unique:arms.reduce((s,r)=>s+r.unique,0),worldsPassing:best.filter(x=>x.pass).length,
    meanScore:avg(best.map(r=>r.score)),meanUtility:avg(best.map(r=>r.utility)),meanNovelty:avg(best.map(r=>r.novelty)),meanDiversity:avg(arms.map(r=>r.meanPairDiversity)),meanVisual:avg(best.map(r=>r.visual)),meanAudio:avg(best.map(r=>r.audio)),meanTopology:avg(best.map(r=>r.topology))};
  }return out;}
 const overall=summarize(rows),byFamily=Object.fromEntries(families.map(f=>[f,summarize(rows.filter(r=>r.family===f))]));
 const C=overall.feedback,A0=overall.single,B=overall.prior,win=rows.filter(r=>(r.arms.feedback.best?.score||0)>Math.max(r.arms.single.best?.score||0,r.arms.prior.best?.score||0)+1e-10).length;
 const gate={
  quality:C.worldsPassing>=Math.max(A0.worldsPassing,B.worldsPassing)&&C.meanScore>=Math.max(A0.meanScore,B.meanScore)+.03&&win>=.60*seeds.length,
  novelty:C.meanNovelty>=.10&&C.meanNovelty>=Math.max(A0.meanNovelty,B.meanNovelty)-.03,
  diversity:C.meanDiversity>=.8*Math.max(A0.meanDiversity,B.meanDiversity)&&C.unique>=.85*Math.max(A0.unique,B.unique),
  family:Object.values(byFamily).every(x=>x.feedback.worldsPassing>=Math.max(x.single.worldsPassing,x.prior.worldsPassing)-1)
 };
 return {overall,byFamily,win,gate,passed:Object.values(gate).every(Boolean),rows,example};
}
const sanity=challenge(DEV[0],0);assert.throws(()=>F.run({...sanity.task,layout:{points:[]}},sanity.oracle,DEV[0]));
assert.throws(()=>F.run(sanity.task,{v:2,a:0},DEV[0]));
const x=F.run(sanity.task,sanity.oracle,DEV[0]);assert.deepEqual(x,F.run(sanity.task,sanity.oracle,DEV[0]));
assert.equal(new Set([...DEV,...HOLD]).size,DEV.length+HOLD.length);
const dev=execute(DEV,'development'),hold=execute(HOLD,'holdout');
const report={schema:'cain-creative-challenge-proof/1',base:'be656cd54ad7f0f2cfcbf164460cce0945cdfebe',developmentSeeds:DEV,holdoutSeeds:HOLD,budget:12,referenceProjectionsPerCase:3,
 protocol:'4 task families; 2 visual and 2 audio candidates with concealed target pair, native layout donor, conflicting brief. Single vs exact Alpha15 two-donor vs feedback adaptation. No external model or tuning. Shared reference projections excluded from equal proposal budget; native placements counted.',
 development:{overall:dev.overall,byFamily:dev.byFamily,win:dev.win,gate:dev.gate,passed:dev.passed},
 holdout:{overall:hold.overall,byFamily:hold.byFamily,win:hold.win,gate:hold.gate,passed:hold.passed},
 rows:[...dev.rows,...hold.rows],promotion:false,unitChecks:['invalid layout','invalid oracle','determinism','immutable inputs','equal budgets','native placement accounting','native geometry','restore','no false cycles','disjoint seeds']};
if(process.env.CAIN_PROOF){fs.mkdirSync(process.env.CAIN_PROOF,{recursive:true});fs.writeFileSync(path.join(process.env.CAIN_PROOF,'feedback-evidence.json'),JSON.stringify(report));if(hold.example)fs.writeFileSync(path.join(process.env.CAIN_PROOF,'feedback-world.json'),JSON.stringify(hold.example));}
console.log(JSON.stringify({development:report.development,holdout:report.holdout,unitChecks:report.unitChecks},null,2));
