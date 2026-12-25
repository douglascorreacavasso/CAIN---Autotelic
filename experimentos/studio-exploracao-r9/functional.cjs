'use strict';
const L=require('../../programa/motores/laboratory'),R=require('../studio-exploracao-r8/preserve.cjs'),M=require('../studio-exploracao-r7/interfragment.cjs'),assert=require('node:assert/strict'),crypto=require('crypto'),fs=require('fs'),P=require('path');
const path=n=>P.join(__dirname,n),sha=x=>crypto.createHash('sha256').update(String(x)).digest('hex'),read=n=>JSON.parse(fs.readFileSync(path(n))),conditions=[1,1.1,1.2,'asym'];
const summary=read('SUMARIO-dev.json');assert(summary.gate,'Static viability gate failed; functional comparison forbidden');
const rows=[];
for(const seed of Array.from({length:12},(_,i)=>25390001+i*10)){
 const r=read('SEED-dev-'+seed+'.json'),name='FUNCTION-dev-'+seed+'.json';let out;
 if(fs.existsSync(path(name)))out=read(name);else{
  const pairs=[];
  for(let i=0;i<Math.min(r.arms.C.selected.length,r.arms.J.selected.length);i++){const pair={slot:i};for(const a of ['C','J']){
   const c=r.arms[a].selected[i].base,o=[...c.options].sort((x,y)=>sha(seed+':'+i+':'+x.k).localeCompare(sha(seed+':'+i+':'+y.k)))[0];
   const base=conditions.map(f=>M.assay(M.condition(M.built(c,null),c,f),c)),end=conditions.map(f=>M.assay(M.condition(M.built(c,o),c,f),c)),retention=conditions.map(f=>R.retention(M.condition(M.built(c,o),c,f),c));
   pair[a]={option:o,base,end,retention,dual:end.every((e,j)=>M.score(e,base[j])[1]===1),retained:retention.every(e=>e.retained)};
  }pairs.push(pair);}
  out={seed,pairs};const tmp=path(name+'.tmp');fs.writeFileSync(tmp,JSON.stringify(out),{flag:'wx'});fs.linkSync(tmp,path(name));fs.unlinkSync(tmp);
 }
 rows.push(...out.pairs);
}
const result={scope:'DEV-only',pairs:rows.length,nativeCalls:rows.length*16,retentionCalls:rows.length*8,arms:{}};for(const a of ['C','J'])result.arms[a]={dual:rows.filter(r=>r[a].dual).length,retained:rows.filter(r=>r[a].retained).length,both:rows.filter(r=>r[a].dual&&r[a].retained).length,invalid:rows.filter(r=>r[a].end.some(x=>!x.valid)||r[a].retention.some(x=>!x.valid)).length};
fs.writeFileSync(path('SUMARIO-functional.json'),JSON.stringify(result),{flag:'wx'});console.log(JSON.stringify(result));
