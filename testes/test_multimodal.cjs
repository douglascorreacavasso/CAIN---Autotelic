/* Predeclared A/B/C: independent held-out synthetic donor pairs. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),M=require('../programa/motores/multimodal'),A=require('../programa/motores/core'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x));
const DEV=Array.from({length:12},(_,i)=>61001+i*17),HOLD=Array.from({length:32},(_,i)=>72001+i*31);
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function rgb(h){const x=1-Math.abs((h/60)%2-1),q=h<60?[1,x,0]:h<120?[x,1,0]:h<180?[0,1,x]:h<240?[0,x,1]:h<300?[x,0,1]:[1,0,x];return q.map(v=>Math.round(35+v*200));}
function fixture(seed){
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
const sample=fixture(DEV[0]),before=JSON.stringify(sample),first=M.experiment(sample,DEV[0]);
assert.equal(JSON.stringify(sample),before);assert.deepEqual(first,M.experiment(sample,DEV[0]));
for(const bad of [{...sample,code:'eval()'},{...sample,audio:{...sample.audio,samples:[NaN]}},{...sample,brief:{...sample.brief,maxRadius:6}},{...sample,visual:{...sample.visual,rgba:sample.visual.rgba.slice(0,-1)}}])assert.throws(()=>M.experiment(bad,1));
assert.throws(()=>M.experiment(sample,1,13));
const silence=clone(sample);silence.audio.samples.fill(0);assert.throws(()=>M.experiment(silence,1));
function run(seeds){
 let example=null;const rows=[];
 for(const seed of seeds){
  const p=fixture(seed),r=M.experiment(p,seed),row={seed,donors:r.donors,brief:r.brief,arms:{}};
  for(const [k,arm] of Object.entries(r.arms)){
   assert.equal(arm.attempted,12);assert.equal(arm.trials.length,12);assert(arm.unique<=arm.valid);
   if(arm.best){
    const native=arm.best.lab;assert.deepEqual(L.restore(clone(native)),native);assert(A.check(native.worlds[0].agent));assert.equal(native.worlds[0].agent.objects.length,p.brief.count);assert.equal(native.worlds[0].agent.cycle,0);assert.equal(native.worlds[0].agent.stats.attempts,0);
    if(k==='both'&&arm.best.metrics.passed&&!example)example={schema:'cain-composition-example/1',seed,provenance:{donors:r.donors,brief:r.brief,mode:k,metrics:arm.best.metrics},world:native};
   }
   row.arms[k]={attempted:arm.attempted,valid:arm.valid,passed:arm.passed,unique:arm.unique,best:arm.best?.metrics||null,trials:arm.trials.map(({signature,...t})=>t)};
  }
  rows.push(row);
 }
 const average=(a)=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
 const summary={};
 for(const k of ['single','both','random']){
  const a=rows.map(r=>r.arms[k]),b=a.map(r=>r.best).filter(Boolean);
  summary[k]={attempts:a.reduce((s,r)=>s+r.attempted,0),valid:a.reduce((s,r)=>s+r.valid,0),passing:a.reduce((s,r)=>s+r.passed,0),unique:a.reduce((s,r)=>s+r.unique,0),worldsPassing:b.filter(x=>x.passed).length,meanBestScore:average(b.map(x=>x.score)),meanBestNovelty:average(b.map(x=>x.novelty)),meanBestVisual:average(b.map(x=>x.visual)),meanBestAudio:average(b.map(x=>x.audio))};
 }
 const paired=rows.map(r=>({seed:r.seed,a:r.arms.single.best?.score||0,b:r.arms.both.best?.score||0}));
 const wins=paired.filter(r=>r.b>r.a+1e-10).length,ties=paired.filter(r=>Math.abs(r.b-r.a)<=1e-10).length;
 const gate=summary.both.worldsPassing>=summary.single.worldsPassing&&summary.both.meanBestScore>summary.single.meanBestScore+.02&&summary.both.meanBestNovelty>=.12&&wins>=.6*seeds.length;
 return {summary,paired:{wins,ties,losses:seeds.length-wins-ties},gate,rows,example};
}
assert.equal(new Set([...DEV,...HOLD]).size,DEV.length+HOLD.length);
const dev=run(DEV),hold=run(HOLD);const proof={schema:'cain-multimodal-proof/1',base:'1b84238c52f9089889a7aff6361d980cc3fbe39e',design:'synthetic two-donor composition, no external model or training, equal search budgets, no adaptive tuning; native geometry check and restore, descriptor-based novelty only',developmentSeeds:DEV,holdoutSeeds:HOLD,development:{summary:dev.summary,paired:dev.paired,gate:dev.gate},holdout:{summary:hold.summary,paired:hold.paired,gate:hold.gate},unitChecks:['immutable inputs','deterministic','bad contract','nonfinite','bad radius','bad image','budget fixed','silence rejected','native restore','native geometry','cycle/stat not falsely incremented'],cases:[...dev.rows.map(r=>({...r,split:'development'})),...hold.rows.map(r=>({...r,split:'holdout'}))],promotion:false};
if(process.env.CAIN_PROOF){fs.mkdirSync(process.env.CAIN_PROOF,{recursive:true});fs.writeFileSync(path.join(process.env.CAIN_PROOF,'evidence.json'),JSON.stringify(proof));if(hold.example)fs.writeFileSync(path.join(process.env.CAIN_PROOF,'example-native-world.json'),JSON.stringify(hold.example));}
console.log(JSON.stringify({development:proof.development,holdout:proof.holdout,checks:proof.unitChecks},null,2));
