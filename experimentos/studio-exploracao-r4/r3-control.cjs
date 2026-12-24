'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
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
module.exports={combos,geometryRank};
