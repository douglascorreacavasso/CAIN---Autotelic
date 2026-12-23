/* CAIN experimental feedback-driven composition under competing constraints. */
'use strict';
const A=require('./core'),L=require('./laboratory'),M=require('./multimodal');
const K=['sphere','cube','ring','pyramid'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),clone=x=>JSON.parse(JSON.stringify(x)),avg=v=>v.reduce((s,x)=>s+x,0)/Math.max(1,v.length);
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
function obj(lab){return lab.worlds[0].agent.objects.slice().sort((a,b)=>a.id-b.id);}
function packet(task,v,a){return {schema:'cain-composition-input/1',visual:task.visual[v],audio:task.audio[a],brief:{id:task.brief.id,format:'native-lab-world',count:task.brief.count,maxRadius:task.brief.maxRadius,minKinds:task.brief.minKinds}};}
function native(points,seed){
 const lab=L.create(seed,1),w=lab.worlds[0];let placements=0;
 for(const p of points){placements++;if(!A.apply(w.agent,{op:'new',object:p}).ok)return {lab:null,placements};}
 if(!A.check(w.agent))return {lab:null,placements};
 return {lab:L.restore(lab),placements};
}
function validate(task,oracle){
 if(!task||task.schema!=='cain-creative-challenge/1'||!Array.isArray(task.visual)||task.visual.length!==2||!Array.isArray(task.audio)||task.audio.length!==2||!task.layout||!task.brief)throw Error('Contrato experimental inválido');
 if(!['compact','weave','balance','coupled'].includes(task.brief.family)||!Number.isInteger(task.brief.count)||task.brief.count<6||task.brief.count>8||
    !Number.isFinite(task.brief.maxSpan)||task.brief.maxSpan<4||task.brief.maxSpan>8||!Number.isFinite(task.brief.gapMax)||task.brief.gapMax<1.5||task.brief.gapMax>3.2)throw Error('Brief inválido');
 for(let v=0;v<2;v++)for(let a=0;a<2;a++)M.validate(packet(task,v,a));
 const p=task.layout.points;if(!Array.isArray(p)||p.length!==task.brief.count||p.some(q=>!q||Object.keys(q).sort().join()!=='x,y,z'||![q.x,q.y,q.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=4)))throw Error('Doador topológico inválido');
 if(!oracle||![0,1].includes(oracle.v)||![0,1].includes(oracle.a))throw Error('Oracle sintético inválido');
}
function topoOnly(task,seed,index){
 const r=rng(seed^Math.imul(index+1,0x71577a5b)),b=task.brief;
 return native(task.layout.points.map((p,i)=>({...p,kind:K[(i+index)%4],r:.20+r()*(b.maxRadius-.20),hue:r()*360})),seed);
}
function donorReferences(task,seed,oracle){
 const p=packet(task,oracle.v,oracle.a),refs=[M.proposeNative(p,seed,'visual',31).lab,M.proposeNative(p,seed,'audio',31).lab,topoOnly(task,seed,31).lab];
 if(refs.some(r=>!r))throw Error('Projeção doadora rejeitada');
 return refs.map(descriptor);
}
function descriptor(lab){
 const o=obj(lab),out=[];
 for(const p of o)out.push((K.indexOf(p.kind)+.5)/4,(p.r-.18)/1.02,(1+Math.sin(p.hue*Math.PI/180))/2,(1+Math.cos(p.hue*Math.PI/180))/2);
 for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++)out.push(clamp(dist(o[i],o[j])/10,0,1));
 return out;
}
const metric=(a,b)=>Math.sqrt(avg(a.map((v,i)=>(v-b[i])**2)));
function evaluate(lab,task,target,refs){
 if(!lab)return {valid:false,feasible:false,pass:false,utility:0,novelty:0,score:0,reason:'native_rejected'};
 const p=obj(lab),b=task.brief,n=b.count;
 if(p.length!==n||p.some(q=>q.r>b.maxRadius+1e-10)||new Set(p.map(q=>q.kind)).size<b.minKinds||!A.check(lab.worlds[0].agent))return {valid:false,feasible:false,pass:false,utility:0,novelty:0,score:0,reason:'brief_or_geometry'};
 const hue=(a,b)=>Math.min(Math.abs(a-b)%360,360-Math.abs(a-b)%360)/180;
 const color=1-avg(p.map((q,i)=>hue(q.hue,target.hues[i]))),shape=1-avg(p.map((q,i)=>Math.abs(clamp(q.y/3.7+.5,0,1)-target.shape[i]))),visual=(color+shape)/2;
 const rhythm=1-avg(p.map((q,i)=>Math.abs(clamp((q.r-.19)/(b.maxRadius-.19),0,1)-target.env[i])));
 const pitchFit=Math.max(...[0,1,2,3].map(phase=>avg(p.map((q,i)=>Number(K.indexOf(q.kind)===(Math.floor(target.pitch[i]*4)+phase+i)%4))))),audio=.7*rhythm+.3*pitchFit;
 const gaps=p.slice(1).map((q,i)=>dist(q,p[i])),targetGaps=task.layout.points.slice(1).map((q,i)=>dist(q,task.layout.points[i]));
 const rel=1-clamp(avg(gaps.map((v,i)=>Math.abs(v-targetGaps[i])/2.8)),0,1);
 const depth=avg(p.map((q,i)=>Number(Math.sign(q.z)===Math.sign(task.layout.points[i].z)))),topology=.65*rel+.35*depth;
 const span=Math.max(...p.map(q=>q.x+q.r))-Math.min(...p.map(q=>q.x-q.r)),cy=avg(p.map(q=>q.y)),cz=avg(p.map(q=>q.z)),altern=p.slice(1).filter((q,i)=>q.z*p[i].z<0).length;
 const constraints={span:span<=b.maxSpan,gap:Math.max(...gaps)<=b.gapMax,depth:p.every(q=>Math.abs(q.z)<=2.6),family:b.family==='weave'?altern>=n-2:b.family==='balance'?Math.abs(cy)<=.48&&Math.abs(cz)<=.48:b.family==='coupled'?p.filter((q,i)=>i>0&&q.r+p[i-1].r>.65).every(q=>{const i=p.indexOf(q);return gaps[i-1]>=q.r+p[i-1].r+.09;}):true};
 const feasible=Object.values(constraints).every(Boolean),hard=avg(Object.values(constraints).map(Number));
 const d=descriptor(lab),novelty=Math.min(...refs.map(x=>metric(d,x))),utility=Math.min(visual,audio,topology),pass=feasible&&utility>=.65&&novelty>=.10;
 // Hard constraints matter but scoring remains diagnostic for infeasible geometry.
 const score=utility*(.5+.5*hard)*(.8+.2*Math.min(1,novelty));
 return {valid:true,feasible,pass,visual,audio,topology,color,shape,rhythm,pitchFit,novelty,utility,score,constraints,span,maxGap:Math.max(...gaps),altern,center:[cy,cz],signature:JSON.stringify(d.map(v=>Math.round(v*24))),descriptor:d};
}
function ideal(task,features,seed,parm){
 const r=rng(seed^Math.imul(parm.index+1,0x51d7348d)),b=task.brief,n=b.count,p=task.layout.points;
 const radius=features.env.map(v=>.19+(b.maxRadius-.19)*clamp(v*parm.radius+(1-parm.radius)*.5,0,1));
 const span0=Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x)),targetSpan=b.maxSpan-2*b.maxRadius-.08;
 let coords=p.map((q,i)=>({x:q.x*Math.min(parm.xScale,targetSpan/Math.max(.1,span0)),y:parm.mix*(features.shape[i]-.5)*3.7+(1-parm.mix)*q.y,z:q.z*parm.depth+(features.env[i]-.5)*parm.wave,
  r:radius[i],kind:K[(Math.floor(features.pitch[i]*4)+parm.phase+i)%4],hue:(features.hues[i]+(r()-.5)*parm.hueNoise+360)%360}));
 // Explicit geometric repair BEFORE native evaluation: bounded, no calls to oracle.
 // Preserve x footprint, spread overlapping objects vertically/depth and center where needed.
 const maxX=(b.maxSpan-2*b.maxRadius)/2;
 for(let step=0;step<6;step++){
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const a=coords[i],c=coords[j],need=a.r+c.r+.055,d=dist(a,c);
   if(d<need){const move=(need-d)*.65,sign=c.z>=a.z?1:-1;c.z=clamp(c.z+sign*move,-2.35,2.35);a.z=clamp(a.z-sign*move,-2.35,2.35);if(dist(a,c)<need){const sy=c.y>=a.y?1:-1;c.y+=sy*move;a.y-=sy*move;}}
  }
  for(const q of coords){q.x=clamp(q.x,-maxX,maxX);q.y=clamp(q.y,-3.8,3.8);q.z=clamp(q.z,-2.35,2.35);}
 }
 if(b.family==='balance'){const cy=avg(coords.map(q=>q.y)),cz=avg(coords.map(q=>q.z));for(const q of coords){q.y-=cy;q.z-=cz;}}
 if(b.family==='weave'){for(let i=0;i<n;i++)coords[i].z=Math.sign(p[i].z)*Math.max(.30,Math.abs(coords[i].z));}
 return native(coords,seed);
}
function mutate(parent,index,seed){
 const r=rng(seed^Math.imul(index,0x9e3779b1)),q={...parent,index,phase:(parent.phase+(r()<.33?1:0))%4};
 // Feedback uses only already evaluated proposal metrics, not concealed donor identity.
 for(const [k,lo,hi,span] of [['mix',.12,.88,.25],['depth',.45,1.3,.35],['wave',-.3,.60,.35],['radius',.55,1,.25],['xScale',.65,1.2,.2],['hueNoise',0,35,15]])q[k]=clamp(q[k]+(r()-.5)*span,lo,hi);
 if(r()<.16)q.v=1-q.v;if(r()<.16)q.a=1-q.a;return q;
}
function run(task,oracle,seed,includeOpenLoop=false){
 validate(task,oracle);const target=M.observe(packet(task,oracle.v,oracle.a)),refs=donorReferences(task,seed,oracle),features=Array.from({length:2},(_,v)=>Array.from({length:2},(_,a)=>M.observe(packet(task,v,a))));
 const arms={single:[],prior:[],feedback:[]};if(includeOpenLoop)arms.openloop=[];
 const keep=(arm,index,proposal,nativeResult)=>{const ev=evaluate(nativeResult.lab,task,target,refs);arms[arm].push({index,proposal,placements:nativeResult.placements,...ev,lab:nativeResult.lab});};
 for(let i=0;i<12;i++){
  const v=Math.floor(i/2)%2,a=i%2,mode=['visual','audio','topology'][i%3];
  if(mode==='topology')keep('single',i,{mode},topoOnly(task,seed,i));
  else {const result=M.proposeNative(packet(task,v,a),seed,mode,i);keep('single',i,{mode,v,a},result);}
  const result=M.proposeNative(packet(task,v,a),seed,'both',i);keep('prior',i,{v,a,mode:'alpha15-both'},result);
  let q;
  if(i<4)q={index:i,v:Math.floor(i/2),a:i%2,mix:.52,depth:.85,wave:.13,radius:.85,xScale:1,hueNoise:12,phase:i%4,parent:null};
  else{
   const past=arms.feedback.filter(x=>x.valid);
   // Alternate exploitation and Pareto-inspired exploration of novel previous candidates.
   const pool=past.slice().sort((a,b)=>i%3===2?(b.score+.20*b.novelty)-(a.score+.20*a.novelty)||a.index-b.index:b.score-a.score||a.index-b.index);
   const parent=pool[(i%3===2&&pool.length>1)?1:0]||arms.feedback[0];q={...mutate(parent.proposal,i,seed),parent:parent.index};
  }
  keep('feedback',i,q,ideal(task,features[q.v][q.a],seed,q));
  if(includeOpenLoop){const q0=i<4?{...q}:{...mutate(arms.openloop[i%4].proposal,i,seed),parent:i%4};keep('openloop',i,q0,ideal(task,features[q0.v][q0.a],seed,q0));}
 }
 const output={};for(const [k,rows] of Object.entries(arms)){
  const valid=rows.filter(r=>r.valid),passed=valid.filter(r=>r.pass),best=(passed.length?passed:valid).slice().sort((a,b)=>b.score-a.score||a.index-b.index)[0]||null;
  const diversity=[];for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++)diversity.push(metric(valid[i].descriptor,valid[j].descriptor));
  output[k]={attempts:rows.length,repairPairChecks:(k==="feedback"||k==="openloop")?rows.length*6*task.brief.count*(task.brief.count-1)/2:0,valid:valid.length,feasible:valid.filter(x=>x.feasible).length,passed:passed.length,unique:new Set(valid.map(r=>r.signature)).size,meanPairDiversity:avg(diversity),placementsKnown:rows.filter(r=>r.placements!==null).reduce((s,r)=>s+r.placements,0),placementUnknown:rows.filter(r=>r.placements===null).length,
    best:best?{lab:best.lab,metrics:Object.fromEntries(Object.entries(best).filter(([x])=>!['lab','descriptor','signature'].includes(x)))}:null,
    trials:rows.map(({lab,descriptor,signature,...r})=>r)};
 }
 return {schema:'cain-creative-challenge-result/1',seed,arms:output,sharedReferenceProjections:3};
}
module.exports={run,descriptor,validate};
