'use strict';
// Native 8x8x1 candidate, independent of the official pre-existing network.
// Fit validation is diagnostic; a new formal protocol/holdout comes afterwards.
const fs=require('node:fs'),P=require('node:path'),L=require('../../programa/motores/laboratory'),{hash}=require('./explore.cjs');
function train(receipts,plan){
 if(!Array.isArray(receipts)||!Array.isArray(plan.trainSeeds)||!Array.isArray(plan.validationSeeds)||!plan.trainSeeds.length||!plan.validationSeeds.length||plan.trainSeeds.some(x=>plan.validationSeeds.includes(x))||!Number.isSafeInteger(plan.seed))throw Error('Partições distintas exigidas');
 const ids=new Set(),train=[],validation=[];for(const r of receipts){
  if(r.status!=='exploratory'||r.promotion!=='not_available'||r.scope!=='exploration-only')throw Error('Apenas recibos exploratórios');
  const dest=plan.trainSeeds.includes(r.seed)?train:plan.validationSeeds.includes(r.seed)?validation:null;
  if(!dest)continue;
  for(const x of r.rows){if(x.id!==hash([r.sourceHash,r.batchSeed,x.index,x.rig])||ids.has(x.id))throw Error('Identidade duplicada/inválida');ids.add(x.id);dest.push({x:x.x,y:+x.pass});}
 }
 if(train.length<2||validation.length<2||train.length>5000||validation.length>5000)throw Error('Amostras insuficientes ou lote excedido');
 const base=L.neuralNew(plan.seed),shadow={seed:plan.seed,functionalNet:JSON.parse(JSON.stringify(base))};
 const before=L.functionalBCELoss(base,validation),report=L.neuralTrain(shadow,train,validation),after=L.functionalBCELoss(shadow.functionalNet,validation);
 return {schema:'cain-studio.neural-exploration/1',plan,source:'native-functional-labels-not-user-feedback',train:train.length,validation:validation.length,validationBefore:before,validationAfter:after,diagnosticImprovement:after<before,report,network:shadow.functionalNet,netHash:hash(shadow.functionalNet),promotion:'not_available',status:'experimental-unvalidated'};
}
if(require.main===module){try{const [input,plan,output]=process.argv.slice(2);if(!input||!plan||!output||fs.existsSync(output))throw Error('node train.cjs pasta-recibos plano.json saída-nova.json');const receipts=fs.readdirSync(input).filter(f=>/^receipt-[a-f0-9]{64}\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(P.join(input,f))));const r=train(receipts,JSON.parse(fs.readFileSync(plan)));fs.writeFileSync(output,JSON.stringify(r,null,2),{flag:'wx'});console.log(JSON.stringify({train:r.train,validation:r.validation,netHash:r.netHash,promotion:r.promotion,diagnosticImprovement:r.diagnosticImprovement}));}catch(e){console.error(e.message);process.exitCode=2;}}
module.exports={train};
