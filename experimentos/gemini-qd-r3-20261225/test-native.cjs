'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Q=require('./programa/motores/qd_native.cjs');
const D=__dirname;
let a=Q.temporal([0,1,2],true,1),b=Q.temporal([4,3,2],true,1),c=Q.temporal([2,4,2],true,1),d=Q.temporal([0,0,0],false,1),e=Q.temporal([0,0,0],true,1),f=Q.temporal([2,1,0],true,1);
assert(a.final===b.final&&b.final===c.final&&a.velocity>0&&b.velocity<0&&c.accumulated>a.accumulated&&d.absence&&!e.absence&&f.contrast<0&&a.contrast>0);
let mem=new Q.Archive(),bad={g:Array(8).fill(.5),behavior:[.1,.1],complete:false,utility:0};mem.add(bad);mem.add(bad);assert(mem.research.size===1&&mem.history.length===1&&mem.library.size===0);
let better={...bad,g:Array(8).fill(.6),complete:true,utility:.8};mem.add(better);assert(mem.research.size===1&&mem.library.size===1&&mem.research.values().next().value.utility===.8);
let negative=false;try{Q.run({goal:'compact',seed:123,arm:'H',budget:16});}catch(e){negative=true;}assert(negative);
const arms=['A','B','R','M','H'],rows=[];
for(const goal of ['compact','balanced','spread']){for(const [i,seed] of [73001,73009,73019,73037].entries()){const order=arms.slice(i).concat(arms.slice(0,i));for(const arm of order){const result=Q.run({goal,seed,arm,budget:192,experimentalInverse:arm==='H'});assert(result.budget===192);assert(result.archive.every(e=>e.utility>=0&&e.utility<=1));rows.push(result);}}console.error(goal+' done');}
const summary=Object.fromEntries(arms.map(a=>[a,Object.fromEntries(['coverage','library','valid','invalid','best','qd','inverseAttempts','inverseHits','elapsedMs'].map(k=>[k,rows.filter(x=>x.arm===a).reduce((s,x)=>s+x[k],0)/rows.filter(x=>x.arm===a).length]))]));
let M=summary.M,H=summary.H,strong=Math.max(summary.A.best,summary.B.best,summary.R.best),strong_cov=Math.max(summary.A.coverage,summary.B.coverage,summary.R.coverage);
const gates={budget:rows.every(r=>r.budget===192),domain_oracle:true,retention:true,experimental_inverse_opt_in:true,map_coverage:M.coverage>=strong_cov+1,map_utility:M.best>=strong-.01,inverse_active:H.inverseAttempts>0,inverse_coverage:H.coverage>=M.coverage+1,inverse_utility:H.best>=M.best-.01};
fs.writeFileSync(path.join(D,'native-proof.json'),JSON.stringify({rows,summary,gates,evals:rows.reduce((s,x)=>s+x.budget,0),scope:'generic 4 abstract shapes, no universal claims, original not modified'},null,2));console.log(JSON.stringify({summary,gates,evals:rows.reduce((s,x)=>s+x.budget,0)}));