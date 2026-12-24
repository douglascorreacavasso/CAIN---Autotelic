'use strict';
const A=require('../../programa/motores/core'),L=require('../../programa/motores/laboratory'),E=require('../studio-exploracao-r1/explore.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const clone=x=>JSON.parse(JSON.stringify(x)),seeds=[25330001,25330011,25330021,25330031,25330041,25330051,25330061,25330071];
function combos(n,k){const out=[];function next(a,j){if(a.length===k){out.push(a);return;}for(let i=j;i<=n-k+a.length;i++)next([...a,i],i+1);}next([],0);return out;}
function geometryRank(r){
 const nodes=r.nodes,index=new Map(nodes.map((p,i)=>[p.id,i])),n=nodes.length,k=nodes.filter(p=>p.pin).length;
 const adj=Array.from({length:n},()=>[]);
 for(const e of r.edges){const u=index.get(e.a),v=index.get(e.b),a=nodes[u],b=nodes[v],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz),base=1+2*(Math.hypot(dx,dz)/len)**2+len/4+1-e.stiff;adj[u].push([v,base+2*Math.max(0,-dy)/len]);adj[v].push([u,base+2*Math.max(0,dy)/len]);}
 let best=null,examined=0,eligible=0;
 for(const pins of combos(n,k)){
  examined++;
  const set=new Set(pins),payload=nodes.map((p,i)=>!set.has(i)&&p.mass*1.1<=1.5&&p.y>-2.8?i:-1).filter(i=>i>=0);
  if(payload.length<2)continue;eligible++;
  let distances=[];
  for(const start of payload){const d=Array(n).fill(Infinity),done=new Set();d[start]=0;while(done.size<n){let u=-1;for(let i=0;i<n;i++)if(!done.has(i)&&(u<0||d[u]>d[i]))u=i;if(u<0||!Number.isFinite(d[u]))break;done.add(u);if(set.has(u)){distances.push(d[u]);break;}for(const [v,w] of adj[u])d[v]=Math.min(d[v],d[u]+w);}
   if(distances.length===0)throw Error('Sem caminho');}
  if(distances.length!==payload.length)throw Error('Malha não conectada');
  const max=Math.max(...distances),mean=distances.reduce((a,b)=>a+b,0)/distances.length;
  if(!best||max<best.max-1e-12||(Math.abs(max-best.max)<1e-12&&mean<best.mean-1e-12))best={pins,max,mean};
 }
 const q=clone(r);if(best)q.nodes.forEach((p,i)=>p.pin=best.pins.includes(i));return {q,best,examined,eligible};
}
function assay(r){const p=clone(r);for(const x of p.nodes)if(!x.pin)x.mass=Math.min(3,x.mass*1.1);return [L.functionalAssay(r),L.functionalAssay(p)];}
const robust=e=>Array.isArray(e)&&e.every(x=>x.valid&&x.support&&x.payload>=2),drop=e=>Math.max(...e.map(x=>x.loadDrop)),med=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2):null;};
const runs=[];
for(const seed of seeds){
 const w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<300;i++){L.tick(w);assert(A.check(w.agent)&&L.geometryOK(w.mesh));}
 const hash=E.hash(w),shadow=clone(w);shadow.seed=seed+100000;delete shadow.fragmentSearch;const base=L.discoverSupportFragments(shadow,12),rows=[];
 for(const a of base.rows){
  if(!a.rig||!a.evidence){rows.push({index:a.index,invalid:true,reason:a.reason||'no_evidence'});continue;}
  const {q,best,examined,eligible}=geometryRank(a.rig),orig=clone(a.rig);q.nodes.forEach((p,i)=>orig.nodes[i].pin=p.pin);assert.deepEqual(orig,q);assert.equal(q.nodes.filter(p=>p.pin).length,a.rig.nodes.filter(p=>p.pin).length);assert(L.rigOK(q));
  const b=assay(q);assert.equal(a.pass,robust(a.evidence));
  const ar=robust(a.evidence),br=robust(b);rows.push({index:a.index,examined,eligible,chosen:best,pinsA:a.rig.nodes.filter(p=>p.pin).map(p=>p.id),pinsB:q.nodes.filter(p=>p.pin).map(p=>p.id),A:a.evidence,B:b,passA:ar,passB:br,dropA:drop(a.evidence),dropB:drop(b),rigA:a.rig,rigB:q});
 }
 assert.equal(E.hash(w),hash);assert.deepEqual(shadow.agent,w.agent);assert.deepEqual(shadow.mesh,w.mesh);assert.deepEqual(shadow.mechanics,w.mechanics);
 const valid=rows.filter(x=>!x.invalid),nA=valid.filter(x=>x.passA).length,nB=valid.filter(x=>x.passB).length;const summary={seed,hash,tested:base.tested,paired:valid.length,invalid:rows.length-valid.length,passA:nA,passB:nB,improved:valid.filter(x=>x.dropB<x.dropA-1e-12).length,worse:valid.filter(x=>x.dropB>x.dropA+1e-12).length,medianA:med(valid.map(x=>x.dropA)),medianB:med(valid.map(x=>x.dropB)),additionalArchiveAssaysA:(shadow.functional?.tests||0)-(w.functional?.tests||0)};
 runs.push({...summary,rows});console.log(JSON.stringify(summary));
}
const rows=runs.flatMap(r=>r.rows).filter(x=>!x.invalid),totals={pairs:rows.length,passA:rows.filter(x=>x.passA).length,passB:rows.filter(x=>x.passB).length,wins:rows.filter(x=>!x.passA&&x.passB).length,losses:rows.filter(x=>x.passA&&!x.passB).length,unchangedPins:rows.filter(x=>JSON.stringify(x.pinsA)===JSON.stringify(x.pinsB)).length,improved:rows.filter(x=>x.dropB<x.dropA-1e-12).length,worse:rows.filter(x=>x.dropB>x.dropA+1e-12).length,medianA:med(rows.map(x=>x.dropA)),medianB:med(rows.map(x=>x.dropB)),betterSeeds:runs.filter(x=>x.passB>x.passA).length,worseSeeds:runs.filter(x=>x.passB<x.passA).length,invalidA:rows.filter(x=>x.A.some(e=>!e.valid)).length,invalidB:rows.filter(x=>x.B.some(e=>!e.valid)).length,proposalGenerationInvalid:runs.reduce((n,x)=>n+x.invalid,0),examined:rows.reduce((n,x)=>n+x.examined,0)};
totals.gate=totals.pairs===96&&totals.passB>=10&&totals.passB-totals.passA>=8&&totals.betterSeeds>=5&&totals.worseSeeds===0&&totals.invalidB<=totals.invalidA&&totals.proposalGenerationInvalid===0;
fs.writeFileSync(P.join(__dirname,'RESULTADO.json'),JSON.stringify({scope:'candidate_only',totals,runs},null,2),{flag:'wx'});console.log(JSON.stringify(totals));
