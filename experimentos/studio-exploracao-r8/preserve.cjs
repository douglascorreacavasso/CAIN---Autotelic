'use strict';
const L=require('../../programa/motores/laboratory'),M=require('../studio-exploracao-r7/interfragment.cjs'),assert=require('node:assert/strict'),clone=x=>JSON.parse(JSON.stringify(x));
const med=a=>{const q=[...a].sort((a,b)=>a-b);return (q[Math.floor((q.length-1)/2)]+q[Math.ceil((q.length-1)/2)])/2;},gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const supported=e=>e.valid&&e.support&&e.payload>=2;
function passivePerturb(r,f){const q=clone(r);for(const p of q.nodes)if(!p.pin)p.mass=Math.max(.5,Math.min(3,p.mass*f));return q;}
function prequal(rows){const seen=new Set(),decisions=[],selected=[];let extra=0;for(const row of rows){if(!row?.rig||!row.evidence){decisions.push({index:row.index,reason:'no-rig',row});continue;}
 const evidence=[...row.evidence],r=row.rig;let reason='rejected-nominal-or-plus10';
 if(evidence.every(supported)){evidence.push(L.functionalAssay(passivePerturb(r,1.2)));extra++;reason='rejected-plus20';if(evidence.every(supported)){const k=JSON.stringify([r.nodes.map(n=>n.id).sort((a,b)=>a-b),r.edges.map(e=>[e.a,e.b].join(':')).sort()]);if(seen.has(k))reason='qualified-duplicate-graph';else if(selected.length>=2)reason='qualified-over-budget';else{seen.add(k);reason='selected';selected.push({index:row.index,rig:r,evidence,k});}}}
 decisions.push({index:row.index,reason,rig:r,evidence});}return {extra,decisions,selected};}
function cutMotor(r,max){const e=r.edges.filter(e=>e.motor>0).sort((a,b)=>b.motor-a.motor||a.a-b.a||a.b-b.b)[0];if(!e||max<3||!r.nodes.some(n=>n.pin))return null;
 const byId=new Map(r.nodes.map(n=>[n.id,n])),start=[e.a,e.b],queue=start.map(id=>[id,[id]]),seen=new Set(start),neighbors=id=>r.edges.filter(e=>e.a===id||e.b===id).map(e=>e.a===id?e.b:e.a).sort((a,b)=>a-b);let path;
 for(let i=0;i<queue.length;i++){const [id,p]=queue[i];if(byId.get(id).pin){path=p;break;}for(const n of neighbors(id))if(!seen.has(n)){seen.add(n);queue.push([n,p.concat(n)]);}}
 if(!path)return null;const ids=[...new Set(start.concat(path))];if(ids.length>max)return null;
 while(ids.length<max){const front=[...new Set(ids.flatMap(neighbors))].filter(id=>!ids.includes(id)).sort((a,b)=>a-b);if(!front.length)break;ids.push(front[0]);}
 const q={...clone(r),nodes:r.nodes.filter(n=>ids.includes(n.id)).map(clone),edges:r.edges.filter(e=>ids.includes(e.a)&&ids.includes(e.b)).map(clone)};return L.rigOK(q)&&q.nodes.length>=3&&q.nodes.some(n=>n.pin)&&q.edges.some(e=>e.motor>0)?q:null;}
const bbox=(nodes,k)=>[Math.min(...nodes.map(n=>n[k])),Math.max(...nodes.map(n=>n[k]))],ctr=b=>(b[0]+b[1])/2;
function rotate(n,yaw){const x=n.x,z=n.z;return {...n,x:[x,-z,-x,z][yaw],z:[z,x,-z,-x][yaw],v:[0,0,0]};}
function placement(p,m,yaw,axis,side,sep,yoff){const ns=m.nodes.map(n=>rotate(n,yaw)),other=axis==='x'?'z':'x',pb=bbox(p.nodes,axis),mb=bbox(ns,axis),da=side===1?pb[1]+sep-mb[0]:pb[0]-sep-mb[1],db=ctr(bbox(p.nodes,other))-ctr(bbox(ns,other)),dy=ctr(bbox(p.nodes,'y'))-ctr(bbox(ns,'y'))+yoff,offset=Math.max(...p.nodes.map(n=>n.id)),ids=new Map(ns.map((n,i)=>[n.id,offset+i+1]));
 const nodes=ns.map(n=>({...n,id:ids.get(n.id),[axis]:n[axis]+da,[other]:n[other]+db,y:n.y+dy}));
 if(nodes.some(n=>['x','y','z'].some(k=>n[k]<-3.8||n[k]>3.8)||p.nodes.some(v=>gap(n,v)<.18)))return null;
 const edges=m.edges.map(e=>({...e,a:ids.get(e.a),b:ids.get(e.b)})).map(e=>e.a<e.b?e:{...e,a:e.b,b:e.a});
 const q={nodes:[...clone(p.nodes),...nodes],edges:[...clone(p.edges),...edges],time:p.time,sourceCycle:p.sourceCycle};if(!L.rigOK(q)||q.edges.length>22)return null;
 const motors=new Set(edges.filter(e=>e.motor>0).flatMap(e=>[e.a,e.b])),hop=id=>{const d=new Map([[id,0]]),v=[id];for(let i=0;i<v.length;i++){const n=v[i];if(motors.has(n))return d.get(n);for(const e of edges){const x=e.a===n?e.b:e.b===n?e.a:null;if(x!==null&&!d.has(x)){d.set(x,d.get(n)+1);v.push(x);}}}return 99;};
 const cross=[];for(const a of p.nodes)for(const b of nodes)cross.push({a:a.id,b:b.id,d:gap(a,b),free:!a.pin});const length=med(cross.map(e=>e.d)),pool=cross.filter(e=>e.d>=.8*length&&e.d<=1.2*length),options=[];
 for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){const x=pool[i],y=pool[j];if(x.a===y.a||x.b===y.b)continue;const bridges=[[x.a,x.b],[y.a,y.b]].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),k=bridges.map(a=>a.join(':')).sort().join('|'),rank=.6*(Math.abs(x.d-length)+Math.abs(y.d-length))/length+.1*(hop(x.b)+hop(y.b))-.15*(+x.free+ +y.free);options.push({k,bridges,rank});}
 if(!options.length||length<.08||length>13.2)return null;
 assert.deepEqual(q.nodes.slice(0,p.nodes.length),p.nodes);assert.deepEqual(q.edges.slice(0,p.edges.length),p.edges);
 const motMap=new Map(nodes.map(n=>[n.id,n]));for(const e of m.edges){const ne=edges.find(z=>z.a===Math.min(ids.get(e.a),ids.get(e.b))&&z.b===Math.max(ids.get(e.a),ids.get(e.b)));assert(ne&&ne.rest===e.rest&&ne.stiff===e.stiff&&ne.motor===e.motor);assert(Math.abs(gap(motMap.get(ne.a),motMap.get(ne.b))-gap(m.nodes.find(n=>n.id===e.a),m.nodes.find(n=>n.id===e.b)))<1e-8);}
 return {q,passive:p.nodes.map(n=>n.id),receiver:p.nodes.filter(n=>!n.pin).map(n=>n.id),motor:nodes.map(n=>n.id),options,length,pose:{yaw,axis,side,sep,yoff,translation:[axis==='x'?da:db,dy,axis==='z'?da:db],motorIds:[...ids]}};}
function compose(p,m0){const m=cutMotor(m0,12-p.nodes.length);if(!m)return {reason:'native-pinned-motor-subset-unavailable'};
 const poses=[];for(let yaw=0;yaw<4;yaw++)for(const axis of ['x','z'])for(const side of [-1,1])for(const sep of [.25,.5])for(const yoff of [-.4,0,.4]){const c=placement(p,m,yaw,axis,side,sep,yoff);if(c)poses.push(c);}
 if(!poses.length)return {reason:'no-preserving-placement'};poses.sort((a,b)=>b.options.length-a.options.length||a.length-b.length);return {...poses[0],poses:poses.length,motorOriginal:m};}
function retention(r,c){const q=clone(r);q.time=0;for(const n of q.nodes)n.v=[0,0,0];for(const e of q.edges)e.motor=0;const payload=q.nodes.filter(n=>!n.pin&&n.mass<=1.5&&n.y>-2.8),pinIds=new Set(c.passive),passive=payload.filter(n=>pinIds.has(n.id));for(const p of payload)p.mass*=2;const initial=new Map(q.nodes.map(n=>[n.id,n.y])),map=new Map(q.nodes.map(n=>[n.id,n])),edges=q.edges.filter(e=>pinIds.has(e.a)&&pinIds.has(e.b));let drop=0,strain=0,above=true;
 for(let i=0;i<120;i++){L.mechStep(q);for(const e of edges)strain=Math.max(strain,Math.abs(gap(map.get(e.a),map.get(e.b))-e.rest)/e.rest);if(i>=60)for(const n of passive){drop=Math.max(drop,initial.get(n.id)-n.y);above=above&&n.y>-3.7;}}
 const valid=L.rigOK(q);return {valid,payload:passive.length,drop,strain,above,retained:valid&&passive.length>=2&&above&&drop<=.25&&strain<=.15};}
module.exports={prequal,compose,retention,supported,passivePerturb};
