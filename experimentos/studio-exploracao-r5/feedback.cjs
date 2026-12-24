'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {combos}=require('../studio-exploracao-r4/r3-control.cjs'),R4=require('../studio-exploracao-r4/stiffness.cjs');
const clone=x=>JSON.parse(JSON.stringify(x)),key=a=>a.join(','),native=r=>r.nodes.map((p,i)=>p.pin?i:-1).filter(i=>i>=0),
 orderHash=(seed,index,pins)=>crypto.createHash('sha256').update([seed,index,key(pins)].join(':')).digest('hex');
function eligible(r){
 const a=native(r),isLoad=p=>p.mass*1.2<=1.5&&p.y>-2.8,nativePayload=r.nodes.filter((p,i)=>!a.includes(i)&&isLoad(p)).length;
 const e=combos(r.nodes.length,a.length).filter(p=>r.nodes.filter((x,i)=>!p.includes(i)&&isLoad(x)).length>=Math.max(2,nativePayload));
 if(!e.some(p=>key(p)===key(a)))return [a]; // retain native-only if already infeasible
 return e;
}
function rigWith(r,pins){const q=clone(r);q.nodes.forEach((p,i)=>{p.pin=pins.includes(i)});return q;}
function score(e){const d=Math.max(0,e.loadDrop)/.25,s=Math.max(0,e.loadStrain)/.15;return [Number(!!e.valid),Number(!!e.support&&e.payload>=2),Number(e.payload>=2),-Math.max(d,s),-(d+s)];}
function better(a,b){const x=score(a),y=score(b);for(let i=0;i<x.length;i++){if(x[i]>y[i]+1e-12)return true;if(x[i]<y[i]-1e-12)return false;}return false;}
function distance(a,b){return a.filter(x=>!b.includes(x)).length;}
function search({r,seed,index,arm,initial,evaluate}){
 const all=eligible(r),budget=Math.min(5,all.length),sorted=[...all].sort((a,b)=>orderHash(seed,index,a).localeCompare(orderHash(seed,index,b))),visited=new Set(),trace=[];
 let best=null;
 const add=(pins,evidence,origin)=>{assert(!visited.has(key(pins)));assert(all.some(p=>key(p)===key(pins)));const v={pins,evidence,origin};visited.add(key(pins));trace.push(v);if(!best||better(v.evidence,best.evidence))best=v;};
 for(const v of initial){if(trace.length>=budget)break;if(!visited.has(key(v.pins))&&all.some(p=>key(p)===key(v.pins)))add(v.pins,v.evidence,'shared');}
 while(trace.length<budget){
   let options=sorted.filter(p=>!visited.has(key(p)));
   if(arm==='D'&&best){const d=Math.min(...options.map(p=>distance(p,best.pins)));options=options.filter(p=>distance(p,best.pins)===d);}
   const pins=options[0],evidence=evaluate(rigWith(r,pins));
   add(pins,evidence,arm==='D'?'feedback-neighbor':'deterministic-shuffle');
 }
 assert.equal(trace.length,budget);return {budget,eligible:all.length,trace,chosen:best};
}
module.exports={eligible,rigWith,native,key,better,score,search,R4};
