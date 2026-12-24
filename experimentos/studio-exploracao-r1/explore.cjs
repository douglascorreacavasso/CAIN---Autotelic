'use strict';
const fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto');
const L=require('../../programa/motores/laboratory'),A=require('../../programa/motores/core'),G=require('../../programa/motores/grafo_aprendizado');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function execute(w,j){
 const before=hash(w),r=L.exploreFunctional(w,j);
 if(hash(w)!==before)throw Error('Fonte modificada');
 const graph=new G('CAIN-Studio-exploracao',{armazenamento:null,tarefa:'ensaio-funcional-sandbox'});
 for(const row of r.rows){row.id=hash([before,j.batchSeed,row.index,row.rig]);graph.registrar('hipotese:'+j.objective,row.mode,row.reason,row.pass&&row.goal,1,{batchSeed:j.batchSeed,sourceHash:before,objective:j.objective,provenance:'native-functional-assay-not-user-feedback'},row.id,'1970-01-01T00:00:00.000Z');}
 return {...r,sourceHash:before,hypothesis:j.hypothesis,protocol:j.protocol,graph:graph.exportarJson(),promotion:'not_available'};
}
function run(q,dir){
 if(!Array.isArray(q)||q.length<1||q.length>16)throw Error('Fila: 1–16 lotes por execução; use próxima fila para continuar.');
 const ledger=new Set(),batches=new Set();for(const n of fs.readdirSync(dir).filter(f=>/^receipt-[a-f0-9]{64}\.json$/.test(f))){const r=JSON.parse(fs.readFileSync(P.join(dir,n)));ledger.add(r.key);batches.add(r.batchKey);}
 const cache=new Map(),summ=[];
 for(const j of q){
  if(!Number.isSafeInteger(j.seed)||j.seed<25000000||j.seed>0xffffffff||!Number.isSafeInteger(j.batchSeed)||j.batchSeed<25000000||j.batchSeed>0xffffffff||!Number.isInteger(j.cycles)||j.cycles<0||j.cycles>1000||typeof j.hypothesis!=='string'||!j.hypothesis.trim()||typeof j.protocol!=='string'||!j.protocol.trim())throw Error('Contrato inválido');
  const batchKey=hash([j.seed,j.cycles,j.batchSeed]),key=hash(j);
  if(ledger.has(key)||batches.has(batchKey)){summ.push({key,status:'duplicate',tested:0});continue;}
  const wk=hash([j.seed,j.cycles]);let w=cache.get(wk);if(!w){w=L.create(j.seed,1).worlds[0];L.meshEnable(w,true);L.mechanicsEnable(w,true);for(let i=0;i<j.cycles;i++){L.tick(w);if(!A.check(w.agent)||!L.geometryOK(w.mesh))throw Error('Invariante nativa');}cache.set(wk,w);}
  const r=execute(w,j),p={...r,key,batchKey,seed:j.seed,cycles:j.cycles,status:'exploratory'};
  fs.writeFileSync(P.join(dir,'receipt-'+key+'.json'),JSON.stringify(p,null,2),{flag:'wx'});ledger.add(key);batches.add(batchKey);summ.push({key,status:'exploratory',tested:p.tested,accepted:p.accepted||0,reason:p.reason||null});
 }
 return summ;
}
if(require.main===module){try{const [input,dir]=process.argv.slice(2);if(!input||!dir||fs.statSync(input).size>1048576)throw Error('node explore.cjs fila.json pasta-existente');const lock=P.join(dir,'.queue-lock'),fd=fs.openSync(lock,'wx');try{console.log(JSON.stringify(run(JSON.parse(fs.readFileSync(input)),dir)));}finally{fs.closeSync(fd);fs.unlinkSync(lock);}}catch(e){console.error(e.message);process.exitCode=2;}}
module.exports={execute,run,hash};
