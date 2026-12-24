'use strict';
const {combos}=require('./r3-control.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
const isLoad=p=>p.mass*1.1<=1.5&&p.y>-2.8;
function solve(a,b){
 const n=b.length;a=a.map((r,i)=>[...r,b[i]]);
 for(let j=0;j<n;j++){let p=j;for(let i=j+1;i<n;i++)if(Math.abs(a[i][j])>Math.abs(a[p][j]))p=i;[a[p],a[j]]=[a[j],a[p]];if(Math.abs(a[j][j])<1e-12)throw Error('Sistema singular');for(let i=j+1;i<n;i++){const m=a[i][j]/a[j][j];for(let k=j;k<=n;k++)a[i][k]-=m*a[j][k];}}
 const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let r=a[i][n];for(let j=i+1;j<n;j++)r-=a[i][j]*x[j];x[i]=r/a[i][i];}if(!x.every(Number.isFinite))throw Error('Deslocamento inválido');return x;
}
function rank(r){
 const nodes=r.nodes,n=nodes.length,k=nodes.filter(p=>p.pin).length,nativeLoad=nodes.filter(p=>!p.pin&&isLoad(p)).length,index=new Map(nodes.map((p,i)=>[p.id,i])),K=Array.from({length:3*n},()=>Array(3*n).fill(0));for(let i=0;i<K.length;i++)K[i][i]=.005;
 for(const e of r.edges){const u=index.get(e.a),v=index.get(e.b),p=nodes[u],q=nodes[v],delta=['x','y','z'].map(k=>q[k]-p[k]),len=Math.hypot(...delta),d=delta.map(x=>x/len),s=e.stiff/e.rest;for(let i=0;i<3;i++)for(let j=0;j<3;j++){const z=s*d[i]*d[j];K[3*u+i][3*u+j]+=z;K[3*v+i][3*v+j]+=z;K[3*u+i][3*v+j]-=z;K[3*v+i][3*u+j]-=z;}}
 let best=null,examined=0,eligible=0;
 for(const pins of combos(n,k)){
  examined++;const set=new Set(pins),free=nodes.map((_,i)=>i).filter(i=>!set.has(i)),payload=free.filter(i=>isLoad(nodes[i]));if(payload.length<Math.max(2,nativeLoad))continue;eligible++;
  const axes=free.flatMap(i=>[3*i,3*i+1,3*i+2]),M=axes.map(i=>axes.map(j=>K[i][j])),F=axes.map(i=>i%3===1?-nodes[(i-1)/3].mass*1.1*(isLoad(nodes[(i-1)/3])?2:1):0),x=solve(M,F),vertical=payload.map(i=>Math.abs(x[axes.indexOf(3*i+1)])),max=Math.max(...vertical),mean=vertical.reduce((a,b)=>a+b,0)/vertical.length;
  if(!best||max<best.max-1e-12||(Math.abs(max-best.max)<1e-12&&mean<best.mean-1e-12))best={pins,max,mean,loads:payload.length,vertical};
 }
 const q=clone(r);if(best)q.nodes.forEach((p,i)=>p.pin=best.pins.includes(i));return {q,best,examined,eligible,nativeLoad};
}
module.exports={rank,solve,isLoad};
