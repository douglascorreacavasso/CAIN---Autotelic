/* CAIN experimental multimodal compositional search. Native sandbox only. */
(function(root){
'use strict';
const A=typeof module!=='undefined'?require('./core'):root.Autotelic,L=typeof module!=='undefined'?require('./laboratory'):root.CainLab;
const K=['sphere','cube','ring','pyramid'],SCHEMA='cain-composition-input/1',clone=x=>JSON.parse(JSON.stringify(x)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=Number.isFinite;
function checkKeys(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');}
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function interpolate(v,n){return Array.from({length:n},(_,i)=>{const t=i*(v.length-1)/Math.max(1,n-1),j=Math.floor(t),f=t-j;return v[j]*(1-f)+v[Math.min(v.length-1,j+1)]*f;});}
function hueDiff(a,b){const d=Math.abs(a-b)%360;return Math.min(d,360-d)/180;}
function validate(packet){
 if(!checkKeys(packet,['schema','visual','audio','brief'])||packet.schema!==SCHEMA)throw Error('Contrato inválido');
 const v=packet.visual,a=packet.audio,b=packet.brief;
 if(!checkKeys(v,['id','rgba'])||!checkKeys(a,['id','samples','rate'])||!checkKeys(b,['id','format','count','maxRadius','minKinds'])||![v.id,a.id,b.id].every(s=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,64}$/.test(s))||new Set([v.id,a.id,b.id]).size!==3)throw Error('Identidade inválida');
 if(!Array.isArray(v.rgba)||v.rgba.length!==1024||!v.rgba.every(x=>Number.isInteger(x)&&x>=0&&x<=255))throw Error('Imagem RGBA 16x16 requerida');
 if(a.rate!==8000||!Array.isArray(a.samples)||a.samples.length!==1024||!a.samples.every(x=>finite(x)&&x>=-1&&x<=1))throw Error('Áudio PCM mono 1024/8000 requerido');
 if(b.format!=='native-lab-world' || !Number.isInteger(b.count)||b.count<6||b.count>8||!finite(b.maxRadius)||b.maxRadius<.32||b.maxRadius>.48||!Number.isInteger(b.minKinds)||b.minKinds<2||b.minKinds>4)throw Error('Brief declarativo incompatível');
 return packet;
}
function observe(packet){
 validate(packet);const ref=A.visualFromPixels(packet.visual.rgba);
 if(!A.validVisual(ref))throw Error('Referência visual inválida');
 const n=packet.brief.count,colors=[],shape=[];
 for(let x=0;x<8;x++){
  const col=Array.from({length:8},(_,y)=>({y,m:ref.mass[y*8+x],h:ref.hues[y*8+x]}));
  const sum=col.reduce((s,p)=>s+p.m,0);shape.push(sum>0?col.reduce((s,p)=>s+p.y*p.m,0)/sum/7:.5);
  const hue=col.filter(p=>p.h>=0&&p.m>.15).sort((p,q)=>q.m-p.m||p.y-q.y)[0];
  colors.push(hue?hue.h:null);
 }
 const valid=colors.filter(x=>x!==null);if(valid.length<2)throw Error('Imagem sem diversidade de cor observável');
 for(let i=0;i<8;i++)if(colors[i]===null)colors[i]=valid[i%valid.length];
 const rms=[],cross=[];
 for(let i=0;i<8;i++){const a=packet.audio.samples.slice(i*128,(i+1)*128);
  rms.push(Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length));cross.push(a.slice(1).filter((v,j)=>(v>=0)!==(a[j]>=0)).length/127);
 }
 const hi=Math.max(...rms),lo=Math.min(...rms);if(hi<.02||hi-lo<.02)throw Error('Áudio sem envelope observável');
 const env=rms.map(x=>(x-lo)/(hi-lo)),pitch=cross.map(x=>clamp(x/.32,0,1));
 // nearest hue samples avoid interpolation over the wrap boundary
 return {reference:ref,hues:Array.from({length:n},(_,i)=>colors[Math.round(i*7/(n-1))]),shape:interpolate(shape,n),env:interpolate(env,n),pitch:interpolate(pitch,n)};
}
function generate(brief,features,seed,mode,index,audit=null){
 const r=rng((seed^Math.imul(index+1,0x9e3779b1))>>>0),n=brief.count,world=L.create(seed,1),w=world.worlds[0];
 const visual=mode==='visual'||mode==='both',audio=mode==='audio'||mode==='both';
 const mirror=r()<.5,angle=(r()-.5)*.7;
 for(let i=0;i<n;i++){
  const hu=visual?features.hues[i]:r()*360;
  const sy=visual?features.shape[i]:r(),rh=audio?features.env[i]:r(),pi=audio?features.pitch[i]:r();
  const rr=.19+(brief.maxRadius-.19)*clamp(rh+(r()-.5)*.22,0,1);
  // Donors contribute independent channels. The candidate changes depth and topology of the drawing.
  const o={kind:K[(Math.floor(pi*4)+index+i)%4],r:rr,hue:(hu+(r()-.5)*50+360)%360,
    x:(i-(n-1)/2)*1.12,y:(sy-.5)*3.7+(r()-.5)*.38,
    z:(mirror?-1:1)*(rh-.5)*2.8+Math.sin(i*angle)*(r()*.6)};
  if(audit)audit.placements++;
  if(!A.apply(w.agent,{op:'new',object:o}).ok)return null;
 }
 if(!A.check(w.agent))return null;
 return L.restore(world);
}
function descriptor(lab){
 const o=lab.worlds[0].agent.objects.slice().sort((a,b)=>a.x-b.x);
 return o.flatMap(p=>[(K.indexOf(p.kind)+.5)/4,(p.r-.18)/1.02,(1+Math.sin(p.hue*Math.PI/180))/2,(1+Math.cos(p.hue*Math.PI/180))/2,(p.y+5)/10,(p.z+5)/10]);
}
const dist=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);
function evaluate(lab,brief,f,prototypes){
 if(!lab)return {valid:false,reason:'native_rejected'};
 const w=lab.worlds[0],o=w.agent.objects.slice().sort((a,b)=>a.x-b.x),n=brief.count;
 if(o.length!==n||o.some(p=>p.r>brief.maxRadius+1e-10)||new Set(o.map(p=>p.kind)).size<brief.minKinds||!A.check(w.agent))return {valid:false,reason:'brief_or_geometry'};
 const color=1-o.reduce((s,p,i)=>s+hueDiff(p.hue,f.hues[i]),0)/n;
 const silhouette=1-o.reduce((s,p,i)=>s+Math.abs(clamp(p.y/3.7+.5,0,1)-f.shape[i]),0)/n;
 const rhythm=1-o.reduce((s,p,i)=>s+Math.abs(clamp((p.r-.19)/(brief.maxRadius-.19),0,1)-f.env[i]),0)/n;
 const pitchFit=Math.max(...[0,1,2,3].map(phase=>o.reduce((sum,p,i)=>sum+Number(K.indexOf(p.kind)===(Math.floor(f.pitch[i]*4)+phase+i)%4),0)/n));
 const visual=(color+silhouette)/2,audio=.7*rhythm+.3*pitchFit,d=descriptor(lab),novelty=Math.min(...prototypes.map(p=>dist(d,p)));
 const score=Math.min(visual,audio)*(.8+.2*Math.min(1,novelty));
 const signature=JSON.stringify(d.map(v=>Math.round(v*20)));
 const passed=visual>=.70&&audio>=.70&&novelty>=.12;
 return {valid:true,visual,audio,color,silhouette,rhythm,pitchFit,novelty,score,passed,signature};
}
function experiment(packet,seed,budget=12){
 if(!Number.isSafeInteger(seed)||seed<=0||seed>0xffffffff||budget!==12)throw Error('Ensaio: seed inteira e orçamento 12 fixo');
 const p=validate(packet),f=observe(p),b=p.brief;
 const proto=['visual','audio'].map(m=>generate(b,f,seed,m,31));
 if(proto.some(x=>!x))throw Error('Projeção doadora rejeitada pelo núcleo');
 const descriptors=proto.map(descriptor);
 const arms={single:[],both:[],random:[]};
 for(let i=0;i<budget;i++)for(const arm of Object.keys(arms)){
  const mode=arm==='single'?(i%2?'audio':'visual'):arm==='both'?'both':'random';
  const lab=generate(b,f,seed,mode,i),ev=evaluate(lab,b,f,descriptors);
  arms[arm].push({index:i,mode,...ev,lab});
 }
 const out={schema:'cain-composition-experiment/1',seed,budget,donors:[p.visual.id,p.audio.id],brief:p.brief.id,prototypes:descriptors,arms:{}};
 for(const [k,rows] of Object.entries(arms)){
  const valid=rows.filter(x=>x.valid),passing=valid.filter(x=>x.passed);
  const ordered=[...(passing.length?passing:valid)].sort((a,b)=>b.score-a.score||a.index-b.index),best=ordered[0]||null;
  out.arms[k]={attempted:rows.length,valid:valid.length,passed:passing.length,unique:new Set(valid.map(x=>x.signature)).size,best:best?{index:best.index,mode:best.mode,lab:clone(best.lab),metrics:Object.fromEntries(Object.entries(best).filter(([x])=>!['lab'].includes(x)))}:null,
    trials:rows.map(({lab,...receipt})=>receipt)};
 }
 return out;
}
// Opt-in exact prior generator; one candidate, no hidden tournament or extra score.
function proposeNative(packet,seed,mode,index){
 if(!Number.isSafeInteger(seed)||seed<=0||seed>0xffffffff||!['visual','audio','both','random'].includes(mode)||!Number.isInteger(index)||index<0||index>127)throw Error('Proposta inválida');
 const p=validate(packet),audit={placements:0};const lab=generate(p.brief,observe(p),seed,mode,index,audit);return {lab,placements:audit.placements};
}
const api={validate,observe,experiment,descriptor,proposeNative};
if(typeof module!=='undefined')module.exports=api;else root.CainMultimodal=api;
})(globalThis);
