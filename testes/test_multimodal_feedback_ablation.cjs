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

const SEEDS=Array.from({length:32},(_,i)=>107001+i*37);
assert.equal(new Set([...DEV,...HOLD,...SEEDS]).size,DEV.length+HOLD.length+SEEDS.length);
const rows=[],avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
for(let i=0;i<SEEDS.length;i++){
 const seed=SEEDS[i],{task,oracle}=challenge(seed,i),r=F.run(task,oracle,seed,true),row={seed,family:task.brief.family,arms:{}};
 for(const k of ['feedback','openloop']){
  const a=r.arms[k];assert.equal(a.attempts,12);assert.equal(a.placementUnknown,0);
  if(a.best){assert(A.check(a.best.lab.worlds[0].agent));assert.deepEqual(L.restore(clone(a.best.lab)),a.best.lab);}
  row.arms[k]={...a,best:a.best?.metrics||null};
 }
 // Shared exact first four candidates; no different initial search budget.
 assert.deepEqual(row.arms.feedback.trials.slice(0,4),row.arms.openloop.trials.slice(0,4));rows.push(row);
}
const sum=rs=>Object.fromEntries(['feedback','openloop'].map(k=>{
 const a=rs.map(r=>r.arms[k]),b=a.map(r=>r.best).filter(Boolean);
 return [k,{attempts:a.reduce((s,x)=>s+x.attempts,0),nativePlacements:a.reduce((s,x)=>s+x.placementsKnown,0),repairPairChecks:a.reduce((s,x)=>s+x.repairPairChecks,0),feasible:a.reduce((s,x)=>s+x.feasible,0),passing:a.reduce((s,x)=>s+x.passed,0),worldsPassing:b.filter(x=>x.pass).length,meanScore:avg(b.map(x=>x.score)),meanUtility:avg(b.map(x=>x.utility)),meanNovelty:avg(b.map(x=>x.novelty)),meanDiversity:avg(a.map(x=>x.meanPairDiversity))}];
}));
const overall=sum(rows),wins=rows.filter(r=>(r.arms.feedback.best?.score||0)>(r.arms.openloop.best?.score||0)+1e-10).length;
const c=overall.feedback,d=overall.openloop;
const gate=c.worldsPassing>=d.worldsPassing&&c.meanScore>=d.meanScore+.02&&c.meanNovelty>=d.meanNovelty-.02&&c.meanDiversity>=.90*d.meanDiversity&&wins>=.60*SEEDS.length;
const report={schema:'cain-feedback-ablation/1',newSeeds:SEEDS,budget:12,protocol:'New independent seeds, same fixed 4 initial proposals, same generator/repair/mutation. Feedback selects parent based on previous trials; openloop rotates first four deterministically, never reads score. No retuning; gate predeclared +.02 score, noninferior novelty -.02, diversity>=90%, wins>=60%.',overall,byFamily:Object.fromEntries(families.map(f=>[f,sum(rows.filter(r=>r.family===f))])),wins,gate,promotion:false,rows};
if(process.env.CAIN_PROOF){fs.mkdirSync(process.env.CAIN_PROOF,{recursive:true});fs.writeFileSync(path.join(process.env.CAIN_PROOF,'ablation-evidence.json'),JSON.stringify(report));}
console.log(JSON.stringify({overall,wins,gate},null,2));
