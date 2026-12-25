'use strict';
const A=require('./core.js'),L=require('./laboratory.js');
const fs=require('node:fs'), q=JSON.parse(fs.readFileSync(0,'utf8'));
const n=q.shapes.length,r=q.radius,g=q.gap,step=2*r+g+0.05;
const patterns=['row-x','row-y','grid','zigzag'];
function loc(kind,i){
 if(kind==='row-x')return [(i-(n-1)/2)*step,0,0];
 if(kind==='row-y')return [0,(i-(n-1)/2)*step,0];
 if(kind==='grid') {let cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols);return [(i%cols-(cols-1)/2)*step,(Math.floor(i/cols)-(rows-1)/2)*step,0];}
 return [(i-(n-1)/2)*step*.9,((i%2)*2-1)*step*.4,0];
}
function score(arr){let sum=0,k=0;for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){let a=arr[i],b=arr[j];sum+=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);k++;}return sum/k;}
let variants=[];
for(let kind of patterns){
 let w=L.create(q.seed,1).worlds[0], s=w.agent, trace=[];
 for(let i=0;i<n;i++){
  let [x,y,z]=loc(kind,i),out=A.apply(s,{op:'new',object:{kind:q.shapes[i],r,hue:(i*47+q.seed%360)%360,x,y,z}});
  trace.push({action:'new',ok:out.ok,check:A.check(s)});
 }
 let clear=s.objects.every((a,i)=>s.objects.slice(i+1).every(b=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)-a.r-b.r>=g-1e-9));
 let valid=s.objects.length===n&&trace.every(t=>t.ok&&t.check)&&clear&&A.check(s);
 let objects=s.objects.map(o=>({kind:o.kind,r:o.r,x:o.x,y:o.y,z:o.z,hue:o.hue,id:o.id}));
 variants.push({pattern:kind,valid,objects,trace,score:valid?score(objects):null,descriptors:A.observe(s)});
}
let pass=variants.filter(v=>v.valid).sort((a,b)=>(q.goal==='compact'?a.score-b.score:b.score-a.score)||a.pattern.localeCompare(b.pattern));
console.log(JSON.stringify({variants,selected:pass[0]||null,neural:{architecture:'8-8-1',available:typeof L.neuralForward==='function',trained_checkpoint:false,consultive:false}}));
