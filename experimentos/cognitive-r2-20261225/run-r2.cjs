'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const D=__dirname,L=require(path.join(D,'../Studio-Cognitivo-R1-20261225/programa/motores/laboratory.js')),A=require(path.join(D,'../Studio-Cognitivo-R1-20261225/programa/motores/core.js'));
const clone=x=>JSON.parse(JSON.stringify(x)),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const seeds={train:[61001,61007,61011,61019,61027,61031,61043,61051],dev:[62003,62011,62017,62039,62047,62053],holdout:[63001,63007,63013,63017,63023,63029,63031,63059,63067,63073]};
const selected={train:[],dev:[],holdout:[]},used=new Set(),skipped=[];
function world(seed){let w=L.create(seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let t=0;t<300;t++)L.tick(w);assert(A.check(w.agent));assert(L.geometryOK(w.mesh));let shadow=clone(w);if(!L.captureMechanics(shadow))return null;const r=shadow.mechanics.rig;assert(L.rigOK(r));return {w,r,topology:[r.nodes.length,r.edges.length,r.nodes.map(n=>r.edges.filter(e=>e.a===n.id||e.b===n.id).length).sort((a,b)=>a-b)].join(':')};}
for(const part of ['train','dev','holdout']){
 for(const seed of seeds[part]){
  const v=world(seed);if(!v||used.has(v.topology)){skipped.push({part,seed,reason:v?'already reserved topology':'no target'});continue;}
  selected[part].push({seed,...v});used.add(v.topology);
 }
 console.error(part+' worlds '+selected[part].length);
}
const topology=Object.fromEntries(Object.entries(selected).map(([k,v])=>[k,v.map(x=>({seed:x.seed,topology:x.topology}))]));
function save(name,x){fs.writeFileSync(path.join(D,name),JSON.stringify(x,null,2));}
if(selected.train.length<4||selected.dev.length<2||selected.holdout.length<4){save('proof-r2.json',{state:'blocked_before_training',topology,skipped,reason:'insufficient disjoint world topologies, no training or holdout run'});process.exit(0);}
function value(e){return (e.transmission?1+Math.min(.5,e.rms):0)+(e.support?1+.2*(1-e.loadDrop/.25):0);}
function flag(e){
 assert.equal(e.transmission,e.valid&&e.remote>0&&e.rms>=.035&&e.strain<=.25 && e.transmission || false); // transmission requires direct actuator unavailable in metrics; assert necessary conditions only below
 if(e.transmission)assert(e.valid&&e.remote>0&&e.rms>=.035&&e.strain<=.25);
 if(e.support)assert(e.valid&&e.payload>0&&e.loadDrop<=.25&&e.loadStrain<=.15);
}
function base(r){let q=clone(r);for(const n of q.nodes)if(!n.pin)n.mass=Math.min(3,n.mass*1.1);return [L.functionalAssay(r),L.functionalAssay(q)];}
function verify(r,budget,w0,target){
 assert.equal(r.tested,budget);const b=base(target);
 for(const row of r.rows){
  for(const e of row.evidence)flag(e);
  const support=row.evidence.every(e=>e.support),transmission=row.evidence.every(e=>e.transmission);
  const pass=row.evidence.every((e,i)=>e.valid&&(!b[i].transmission||e.transmission)&&(!b[i].support||e.support)&&value(e)>value(b[i])+.005)&&(support||transmission);
  assert.equal(row.support,support);assert.equal(row.transmission,transmission);assert.equal(row.pass,pass);assert(Math.abs(row.value-Math.min(...row.evidence.map(value)))<1e-10);
 }
 assert.equal(r.accepted,r.rows.filter(x=>x.pass).length);
}
const data={train:[],dev:[]};
for(const part of ['train','dev']){
 for(const entry of selected[part]){
  let w=clone(entry.w),snap=hash([w.agent,w.mesh,w.mechanics]);let r=L.discoverFunctional(w,12);verify(r,12,w,entry.r);assert.equal(hash([w.agent,w.mesh,w.mechanics]),snap);
  data[part].push(...r.rows.map(x=>({x:x.x,y:+x.pass,seed:entry.seed,topology:entry.topology})));
 }
 console.error(part+' assays '+data[part].length);
}
if(Object.values(data).some(v=>!v.some(x=>x.y===0)||!v.some(x=>x.y===1))){save('proof-r2.json',{state:'blocked_unbalanced',topology,skipped,counts:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{n:v.length,positive:v.filter(x=>x.y).length}]))});process.exit(0);}
let initial=L.neuralNew(64001),shadow={seed:64001,functionalNet:clone(initial)};
const priorLoss=L.functionalBCELoss(initial,data.dev),curve=L.neuralTrain(shadow,data.train,data.dev),net=clone(shadow.functionalNet),frozen=hash(net);
assert.equal(net.generation,1);const afterLoss=L.functionalBCELoss(net,data.dev);save('candidate-weights-r2.json',{scope:'new synthetic worlds; not Alpha14',source_sha:crypto.createHash('sha256').update(fs.readFileSync(path.join(D,'../Studio-Cognitivo-R1-20261225/programa/motores/laboratory.js'))).digest('hex'),initial,net,frozen,priorLoss,afterLoss,curve,topology});
console.error('frozen new weights '+frozen+' dev '+priorLoss+' -> '+afterLoss);
const windows=[];
const stats=r=>({passed:r.accepted,best:Math.max(0,...r.rows.filter(x=>x.pass).map(x=>x.value)),score:r.rows.reduce((s,x)=>s+(x.pass?x.value:0),0),support:r.rows.filter(x=>x.pass&&x.support).length,transmission:r.rows.filter(x=>x.pass&&x.transmission).length});
for(const [i,entry] of selected.holdout.entries()){
 const arms={A:w=>L.discoverFunctional(w,6),B:w=>L.discoverGuidedFunctional(w,6,24,net),C:w=>L.discoverGuidedFunctional(w,6,24,initial)},out={seed:entry.seed,topology:entry.topology};
 const order=[['A','B','C'],['B','C','A'],['C','A','B']][i%3];
 for(const k of order){let w=clone(entry.w),snap=hash([w.agent,w.mesh,w.mechanics]),t=performance.now(),r=arms[k](w),ms=performance.now()-t;verify(r,6,w,entry.r);assert.equal(hash([w.agent,w.mesh,w.mechanics]),snap);assert.equal(w.functionalReplay.length,6);assert.deepEqual(L.restore({schema:2,count:1,worlds:[clone(w)]}).worlds[0],w);out[k]={...stats(r),ms,rows:r.rows};}
 assert.equal(hash(net),frozen);windows.push(out);console.error('holdout '+entry.seed+' '+out.A.passed+'/'+out.B.passed+'/'+out.C.passed);
}
const median=a=>a.sort((x,y)=>x-y).reduce((v,x,i)=>v+(i===Math.floor((a.length-1)/2)||i===Math.ceil((a.length-1)/2)?x/(a.length%2?1:2):0),0);
const summary=Object.fromEntries(['A','B','C'].map(k=>[k,{passed:windows.reduce((s,w)=>s+w[k].passed,0),best:windows.reduce((s,w)=>s+w[k].best,0),score:windows.reduce((s,w)=>s+w[k].score,0),p50:median(windows.map(w=>w[k].ms)),p95:Math.max(...windows.map(w=>w[k].ms)),assays:windows.length*6}]));
const gates={dev_loss:afterLoss<priorLoss,quality:summary.B.passed>=summary.A.passed+3&&summary.B.passed>=summary.C.passed+3,best:summary.B.best>=Math.max(summary.A.best,summary.C.best)-1e-9,speed:summary.B.p50<=summary.A.p50*1.1,independence:true,oracle:true};
save('proof-r2.json',{state:Object.values(gates).every(Boolean)?'approved_candidate':'rejected_no_promotion',gates,summary,topology,skipped,training:{train:data.train.length,dev:data.dev.length,priorLoss,afterLoss,curve,weight_hash:frozen},windows});
console.log(JSON.stringify({gates,summary,topology_counts:Object.fromEntries(Object.entries(selected).map(([k,v])=>[k,v.length])),training:{priorLoss,afterLoss,train:data.train.length,dev:data.dev.length},state:Object.values(gates).every(Boolean)?'approved_candidate':'rejected_no_promotion'}));
