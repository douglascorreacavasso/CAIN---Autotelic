"use strict";
const fs=require('fs'),path=require('path'),assert=require('assert');const C=require('../programa/motores/creative_briefs.js');
const out=process.argv[2];if(!out)throw Error('output path required');const brief=C.presets(),memory=C.freshMemory();let M=memory,dev=0;
for(const b of brief)for(const seed of [60101,60102,60103]){let r=C.solve(b,seed,48);M=C.learn(M,r).memory;dev+=r.budget}
const layouts=[{h:9,minPrimary:17,preferred:34},{h:13,minPrimary:38,preferred:57},{h:11,minPrimary:24,preferred:37},{h:12,minPrimary:44,preferred:60}].map((x,i)=>({domain:'layout',title:'Novo brief layout '+i,...x}));
const levels=[{w:12,h:12,walls:28,minDistance:19},{w:15,h:11,walls:32,minDistance:22},{w:17,h:13,walls:39,minDistance:25},{w:20,h:14,walls:49,minDistance:28}].map((x,i)=>({domain:'level',title:'Novo brief mapa '+i,...x}));
const graphs=[
[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[5,6]],
[[0,1],[0,2],[0,3],[1,4],[2,4],[3,5],[4,6],[5,6]],
[[0,2],[1,2],[1,3],[2,4],[3,4],[4,5],[3,6],[5,6]],
[[0,1],[0,2],[1,3],[1,4],[2,5],[3,6],[4,6],[5,6]]
].map((g,i)=>({domain:'workflow',title:'Novo brief fluxo '+i,nodes:Array.from({length:7},(_,j)=>({id:'x'+j,label:'Etapa '+(j+1)})),edges:g.map(([a,b])=>['x'+a,'x'+b])}));
const hold=[...layouts,...levels,...graphs];let results=[],checks=0;
const dig=x=>require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');const frozen=dig(M);
for(const b of hold)for(const seed of [60221,60222,60223,60224]){
 const a=C.solve(b,seed,48),m=C.solve(b,seed,48,M,true);assert(a.budget===m.budget&&a.metrics.oracleCalls===48&&m.metrics.oracleCalls===48);assert(dig(M)===frozen);
 for(const x of [a,m])for(const v of x.portfolio){assert(v.assessment.valid&&v.assessment.score>=.55&&v.assessment.score>=x.metrics.best-.080001);assert.deepEqual(C.assess(x.brief,v.candidate),v.assessment);checks++}
 assert(a.portfolio.length<=4&&m.portfolio.length<=4);results.push({domain:b.domain,brief:b,seed,baseline:a,guided:m});
}
const avg=(r,v)=>r.reduce((s,x)=>s+v(x),0)/r.length;let summaries={};
for(const d of ['layout','level','workflow','all']){const g=d==='all'?results:results.filter(x=>x.domain===d);const a=avg(g,x=>x.baseline.metrics.best),m=avg(g,x=>x.guided.metrics.best),aFeas=avg(g,x=>x.baseline.unique_feasible),mFeas=avg(g,x=>x.guided.unique_feasible),aDiv=avg(g,x=>x.baseline.metrics.baselineDiversity),portDiv=avg(g,x=>x.baseline.metrics.portfolioDiversity),baseOptions=avg(g,x=>x.baseline.baseline.length),portOptions=avg(g,x=>x.baseline.portfolio.length);
summaries[d]={runs:g.length,baseline_best:a,guided_best:m,baseline_unique_feasible:aFeas,guided_unique_feasible:mFeas,paired_noninferior:g.filter(x=>x.guided.metrics.best>=x.baseline.metrics.best-.05).length,baseline_top4_diversity:aDiv,portfolio_diversity:portDiv,baseline_top4_count:baseOptions,portfolio_count:portOptions,portfolio_mean:avg(g,x=>x.baseline.metrics.portfolioMean),top4_mean:avg(g,x=>x.baseline.metrics.baselineMean)}}
let all=summaries.all;const gate={best_noninferior:all.guided_best>=all.baseline_best-.02,paired:all.paired_noninferior>=Math.ceil(results.length*.75),useful_gain:all.guided_best>=all.baseline_best+.01||all.guided_unique_feasible>=all.baseline_unique_feasible+2.4,coverage_domain: ['layout','level','workflow'].every(d=>summaries[d].guided_best>=summaries[d].baseline_best-.05)};
const proof={scope:'Synthetic structured briefs; no user images, no neural weight training, no original engine modification. Utility proxies not human taste.',dev_calls:dev,heldout_calls:results.length*96,verified_portfolio_options:checks,dev_memory_sha:frozen,memory_runs:M.runs.length,summaries,gate,guidance_pass:Object.values(gate).every(Boolean),promoted:false,results};
fs.writeFileSync(out,JSON.stringify(proof,null,2));console.log(JSON.stringify({...proof,results:undefined},null,2));
