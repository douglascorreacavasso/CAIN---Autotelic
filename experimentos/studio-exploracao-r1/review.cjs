'use strict';
// CAIN_Lab R12 concept adapted: a review is immutable and separate from causal
// measurements. A subjective mark cannot turn an invalid rig into a valid one.
const fs=require('node:fs'),P=require('node:path'),{hash}=require('./explore.cjs');
function review(receipt,rowId,choice,dir,{expected=null,source='operator-unverified'}={}){
 if(receipt.scope!=='exploration-only'||receipt.promotion!=='not_available'||!['like','dislike','abstain'].includes(choice)||!['operator-unverified','synthetic-test'].includes(source))throw Error('Revisão inválida');
 const row=receipt.rows.find(x=>x.id===rowId);
 if(!row||row.id!==hash([receipt.sourceHash,receipt.batchSeed,row.index,row.rig]))throw Error('Identidade inválida');
 const key=hash([receipt.key,rowId,source]),prefix='review-'+key+'-';
 const old=fs.readdirSync(dir).filter(x=>x.startsWith(prefix)).sort().map(n=>JSON.parse(fs.readFileSync(P.join(dir,n))));
 const prev=old.at(-1);if(prev?.choice===choice)return {status:'duplicate',review:prev};
 if((prev?.choice??null)!==expected)throw Error('Correção exige confirmar escolha anterior');
 const next={schema:'cain-studio.review/1',key,rowId,receipt:receipt.key,choice,previous:prev?.choice??null,revision:old.length+1,source,causalPass:row.pass,goal:row.goal,promotion:'not_available',training:'subjective_feedback_separate'};
 const path=P.join(dir,prefix+String(next.revision).padStart(8,'0')+'.json');fs.writeFileSync(path,JSON.stringify(next,null,2),{flag:'wx'});
 return {status:prev?'corrected':'recorded',review:next};
}
if(require.main===module){try{const [file,id,choice,dir,expected]=process.argv.slice(2);if(!file||!id||!choice||!dir)throw Error('node review.cjs recibo id like|dislike|abstain pasta [escolha-anterior]');console.log(JSON.stringify(review(JSON.parse(fs.readFileSync(file)),id,choice,dir,{expected:expected||null})));}catch(e){console.error(e.message);process.exitCode=2;}}
module.exports={review};
