'use strict';
const crypto=require('node:crypto'), assert=require('node:assert/strict');
const clone=x=>JSON.parse(JSON.stringify(x)), key=(a,b)=>a<b?a+':'+b:b+':'+a, edgeKey=e=>key(e.a,e.b);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const ordered=x=>[...x].sort();
const opKey=o=>ordered(o.rm).join(',')+'>'+ordered(o.add).join(',');
function connected(ids,edges){const got=new Set([ids[0]]),q=[ids[0]],adj=new Map(ids.map(i=>[i,[]]));for(const e of edges){const [a,b]=e.split(':').map(Number);adj.get(a).push(b);adj.get(b).push(a);}for(let i=0;i<q.length;i++)for(const b of adj.get(q[i]))if(!got.has(b)){got.add(b);q.push(b);}return got.size===ids.length;}
function pool(r){const ids=r.nodes.map(n=>n.id),old=ordered(r.edges.map(edgeKey)),missing=[];
 for(const a of r.nodes)for(const b of r.nodes)if(a.id<b.id&&!old.includes(key(a.id,b.id))&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>=.08)missing.push(key(a.id,b.id));
 const unique=new Map(),admissible=o=>connected(ids,old.filter(x=>!o.rm.includes(x)).concat(o.add));
 const put=o=>{if(admissible(o))unique.set(opKey(o),o);};
 for(const e of old)for(const a of missing)put({rm:[e],add:[a]});
 const singles=[...unique.values()]; // Compose admissible single edits, each distinct edge.
 for(let i=0;i<singles.length;i++)for(let j=i+1;j<singles.length;j++){const a=singles[i],b=singles[j];if(a.rm[0]===b.rm[0]||a.add[0]===b.add[0])continue;put({rm:ordered([a.rm[0],b.rm[0]]),add:ordered([a.add[0],b.add[0]])});}
 return {all:[...unique.values()],singles,admissible};
}
function apply(r,o){const q=clone(r),byId=new Map(q.nodes.map(x=>[x.id,x])),removed=ordered(o.rm).map(k=>q.edges.find(e=>edgeKey(e)===k));assert(removed.every(Boolean));q.edges=q.edges.filter(e=>!o.rm.includes(edgeKey(e)));
 ordered(o.add).forEach((k,i)=>{const [a,b]=k.split(':').map(Number),p=byId.get(a),t=byId.get(b);q.edges.push({a,b,rest:Math.hypot(p.x-t.x,p.y-t.y,p.z-t.z),stiff:removed[i].stiff,motor:removed[i].motor});});
 assert.equal(q.edges.length,r.edges.length);return q;}
function fingerprint(r){const ids=r.nodes.map(n=>n.id);return ids.map(id=>r.edges.filter(e=>e.a===id||e.b===id).length).sort((a,b)=>a-b).join(',');}
function exactGraph(r){return ordered(r.edges.map(edgeKey)).join(',');}
function guard(r,q){assert.deepEqual(q.nodes,r.nodes);assert.equal(q.time,r.time);assert.equal(q.sourceCycle,r.sourceCycle);assert.equal(q.edges.length,r.edges.length);assert.deepEqual(r.edges.map(e=>[e.stiff,e.motor]).sort(),q.edges.map(e=>[e.stiff,e.motor]).sort());assert(connected(q.nodes.map(n=>n.id),q.edges.map(edgeKey)));}
function score(e){const d=Math.max(0,e.loadDrop)/.25,s=Math.max(0,e.loadStrain)/.15;return [+e.valid,+(e.support&&e.payload>=2),+(e.payload>=2),-Math.max(d,s),-(d+s)];}
function cmp(a,b){const x=score(a),y=score(b);for(let i=0;i<x.length;i++)if(Math.abs(x[i]-y[i])>1e-12)return y[i]-x[i];return 0;}
function search({r,seed,index,base,evaluate}){const {all,singles}=pool(r),order=o=>hash(seed+':'+index+':'+opKey(o)),sort=(a,b)=>order(a).localeCompare(order(b));all.sort(sort);singles.sort(sort);const budget=Math.min(7,1+all.length),shared=[{op:null,k:'native',evidence:base,origin:'shared'}];
 for(const o of singles.slice(0,Math.min(3,budget-1)))shared.push({op:o,k:opKey(o),evidence:evaluate(apply(r,o)),origin:'shared'});
 const arms={};
 for(const arm of ['B','C']){const trace=shared.map(x=>clone(x)),visited=new Set(trace.map(x=>x.k));
 while(trace.length<budget){
   let choices=all.filter(o=>!visited.has(opKey(o)));assert(choices.length>0);let choice=choices[0], origin='random-order',parents=null;
   if(arm==='C'){const ranked=trace.filter(x=>x.op?.rm.length===1).sort((a,b)=>cmp(a.evidence,b.evidence)||a.k.localeCompare(b.k)), options=[];
     for(let i=0;i<ranked.length;i++)for(let j=i+1;j<ranked.length;j++){const a=ranked[i],b=ranked[j];if(a.op.rm[0]===b.op.rm[0]||a.op.add[0]===b.op.add[0])continue;
       const o={rm:ordered([a.op.rm[0],b.op.rm[0]]),add:ordered([a.op.add[0],b.op.add[0]])};const k=opKey(o);if(visited.has(k)||!choices.some(x=>opKey(x)===k))continue;
       options.push({o,k,rank:i+j,parents:[a.k,b.k]});}
     if(options.length){options.sort((a,b)=>a.rank-b.rank||order(a.o).localeCompare(order(b.o)));choice=options[0].o;parents=options[0].parents;origin='feedback-composition';}}
   const k=opKey(choice),evidence=evaluate(apply(r,choice));assert(!visited.has(k));visited.add(k);trace.push({op:choice,k,evidence,origin,parents});
 }
 const winner=trace.map((v,i)=>({...v,i})).sort((a,b)=>cmp(a.evidence,b.evidence)||a.i-b.i)[0];arms[arm]={trace,winner,budget};}
 return {...arms,pool:all.length,singles:singles.length,shared:shared.length,actualNominal:shared.length-1+2*(budget-shared.length),budget};
}
module.exports={pool,apply,guard,score,cmp,search,opKey,fingerprint,exactGraph,connected};
