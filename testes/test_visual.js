const assert=require('node:assert/strict'),A=require('../programa/motores/core');
const rows=[];
for(let k=0;k<A.SCIENCE_COUNT;k++){
 const ref=A.scienceRef(k),seed=101+k;
 const free=A.state(seed),guided=A.state(seed);guided.visualRef=ref;
 let sumFree=0,sumGuided=0,bestFree=0,bestGuided=0;
 for(let i=0;i<500;i++){
  A.tick(free);A.tick(guided);assert(A.check(free)&&A.check(guided));
  const a=A.visualScore(free,ref),b=A.visualScore(guided,ref);bestFree=Math.max(bestFree,a);bestGuided=Math.max(bestGuided,b);
  if(i>=400){sumFree+=a;sumGuided+=b;}
 }
 const restored=A.restore(JSON.parse(JSON.stringify(guided)));assert.deepEqual(restored,guided);assert.deepEqual(A.tick(restored),A.tick(guided));
 rows.push({sample:k,free:sumFree/100,guided:sumGuided/100,bestFree,bestGuided});
}
const mean=k=>rows.reduce((a,b)=>a+b[k],0)/rows.length;
assert(mean('guided')>mean('free'));assert(rows.filter(x=>x.guided>x.free).length>=8);
const pixel=new Uint8Array(1024);for(let i=0;i<256;i++){pixel[i*4+3]=255;if(i%16<8)pixel[i*4]=255;}
assert(A.validVisual(A.visualFromPixels(pixel)));assert(!A.validVisual({mass:[1],hues:[0]}));
console.log(JSON.stringify({cycles:12000,rows,meanFree:mean('free'),meanGuided:mean('guided'),wins:rows.filter(x=>x.guided>x.free).length,restoration:true}));
