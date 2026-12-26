/* CAIN Studio: domain-adapter creativity with hard feasibility and useful alternatives.
   The original autonomous world, model weights and experimental QD modules are untouched. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CAIN_CREATIVE=api})(globalThis,function(){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),round=n=>Math.round(n*1e6)/1e6;
const DOMAIN=['layout','level','workflow'];const PALETTES=[['#101828','#EAF2F8','#58D8C5'],['#F2F4F7','#172B42','#2857A6'],['#251C38','#F2EAF8','#DA8FF5'],['#E9E2D5','#312D26','#A14930'],['#091D2C','#E7F6FC','#7BB6F1'],['#F5F5EF','#1B2A26','#187A5D']];
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function integer(x,min,max,label){if(!Number.isInteger(x)||x<min||x>max)throw Error(label+' inválido');return x}
function normalize(b){if(!b||!DOMAIN.includes(b.domain)||typeof b.title!=='string'||!b.title.trim()||b.title.length>100)throw Error('Resumo inválido');
 const x={domain:b.domain,title:b.title.trim()};
 if(x.domain==='layout'){x.w=12;x.h=integer(b.h??10,8,14,'altura');x.minPrimary=integer(b.minPrimary??22,12,50,'área principal');x.preferred=integer(b.preferred??40,25,65,'proporção');}
 if(x.domain==='level'){x.w=integer(b.w??14,10,20,'largura');x.h=integer(b.h??10,10,18,'altura');x.walls=integer(b.walls??24,6,Math.floor((x.w-2)*(x.h-2)*.45),'obstáculos');x.minDistance=integer(b.minDistance??x.w+x.h-6,4,(x.w-2)*(x.h-2)-2,'caminho');}
 if(x.domain==='workflow'){if(!Array.isArray(b.nodes)||b.nodes.length<4||b.nodes.length>12||!Array.isArray(b.edges)||b.edges.length>36)throw Error('Grafo limitado a 4–12 nós e 36 arestas');
  const ids=new Set();x.nodes=b.nodes.map(n=>{if(!n||typeof n.id!=='string'||!/^[a-z0-9_-]{1,30}$/.test(n.id)||ids.has(n.id)||typeof n.label!=='string'||n.label.length>45)throw Error('Nó inválido');ids.add(n.id);return {id:n.id,label:n.label}});
  x.edges=b.edges.map(e=>{if(!Array.isArray(e)||e.length!==2||!ids.has(e[0])||!ids.has(e[1])||e[0]===e[1])throw Error('Dependência inválida');return [...e]});
  if(new Set(x.edges.map(e=>e.join(':'))).size!==x.edges.length)throw Error('Dependência duplicada');rank(x);
 }
 return x}
function rect(id,x,y,w,h){return{id,x,y,w,h}}
function split(total,k){return Array.from({length:k},(_,i)=>Math.floor(total/k)+(i<total%k?1:0))}
function layout(b,r,strategy){const H=b.h,W=12,side=strategy%2===1,form=Math.floor(strategy/2),nav=side?2+Math.floor(r()*2):1,header=1,footer=1;
 let x=side?nav:0,y=side?1:2,w=W-x,h=H-y-footer;
 let a=[rect('header',0,0,W,1),rect('footer',0,H-1,W,1),side?rect('nav',0,1,nav,H-2):rect('nav',0,1,W,1)];
 const ratio=.42+r()*.23;let pw,ph;
 if(form===0){pw=clamp(Math.round(w*ratio),3,w-3);a.push(rect('primary',x,y,pw,h));let yy=y;split(h,3).forEach((z,i)=>{a.push(rect(['detail','insight','action'][i],x+pw,yy,w-pw,z));yy+=z})}
 else if(form===1){ph=clamp(Math.round(h*ratio),2,h-2);a.push(rect('primary',x,y,w,ph));let xx=x;split(w,3).forEach((z,i)=>{a.push(rect(['detail','insight','action'][i],xx,y+ph,z,h-ph));xx+=z})}
 else{pw=clamp(Math.round(w*ratio),3,w-4);ph=clamp(Math.round(h*(.35+r()*.25)),2,h-1);a.push(rect('primary',x,y,pw,h),rect('detail',x+pw,y,w-pw,ph));let rr=split(w-pw,2);a.push(rect('insight',x+pw,y+ph,rr[0],h-ph),rect('action',x+pw+rr[0],y+ph,rr[1],h-ph))}
 return{domain:'layout',strategy,palette:Math.floor(r()*PALETTES.length),w:W,h:H,rects:a}}
function range(n){return Array.from({length:n},(_,i)=>i)}
function pathStats(grid,start,goal){let H=grid.length,W=grid[0].length,at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&grid[y][x]!==1,seen=new Map([[start.join(','),0]]),q=[start];let branches=0,edges=0;for(let i=0;i<q.length;i++){const [x,y]=q[i],ds=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>at(a,b));if(ds.length>=3)branches++;edges+=ds.length;for(const p of ds){const k=p.join(',');if(!seen.has(k)){seen.set(k,seen.get([x,y].join(','))+1);q.push(p)}}}return{distance:seen.get(goal.join(','))??-1,reachable:seen.size,branches,loops:Math.max(0,edges/2-seen.size+1)}}
function level(b,r,strategy){let W=b.w,H=b.h,g=range(H).map(y=>range(W).map(x=>x===0||y===0||x===W-1||y===H-1?1:0));let start=[1,1],goal=[W-2,H-2],cand=[];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if((x===1&&y===1)||(x===W-2&&y===H-2))continue;let p=r();if(strategy===1)p+=.45*(x%3===0);if(strategy===2)p+=.45*(y%3===0);if(strategy===3)p+=.35*(x>W/2&&y<H/2);if(strategy===4)p+=.3*((x+y)%4===0);if(strategy===5)p+=.4*(Math.abs(x-y)<2);cand.push({x,y,p})}
 cand.sort((a,b)=>b.p-a.p);let count=0;
 for(const v of cand){if(count>=b.walls)break;g[v.y][v.x]=1;if(pathStats(g,start,goal).distance<0)g[v.y][v.x]=0;else count++}
 return{domain:'level',strategy,w:W,h:H,start,goal,grid:g}}
function rank(b){let remain=new Set(b.nodes.map(n=>n.id)),ranks={},i=0;while(remain.size){let done=[...remain].filter(n=>b.edges.filter(e=>e[1]===n).every(e=>Object.hasOwn(ranks,e[0])));if(!done.length)throw Error('Dependências cíclicas');for(const n of done){ranks[n]=i;remain.delete(n)}i++}return ranks}
function workflow(b,r,strategy){let ranks=rank(b),max=Math.max(...Object.values(ranks)),vertical=strategy%2===1,pos=[];
 for(let k=0;k<=max;k++){let arr=b.nodes.filter(n=>ranks[n.id]===k).map(n=>({...n,rand:r()}));arr.sort((a,b)=>a.rand-b.rand);for(let i=0;i<arr.length;i++){const along=(k+1)/(max+2),across=(i+1)/(arr.length+1);pos.push({id:arr[i].id,label:arr[i].label,x:round(vertical?across:along),y:round(vertical?along:across),rank:k})}}
 return{domain:'workflow',strategy,vertical,positions:pos,edges:clone(b.edges)}}
function intersect(a,b,c,d){const cross=(p,q,t)=>(q.x-p.x)*(t.y-p.y)-(q.y-p.y)*(t.x-p.x);return cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10}
function assess(b,c){let violations=[],score=0,descriptor=[],metrics={};
 if(c.domain!==b.domain)return{valid:false,score:0,violations:['domain'],descriptor:[0,0,0,0],metrics};
 if(b.domain==='layout'){
  if(c.w!==12||c.h!==b.h||!Array.isArray(c.rects))violations.push('dimensões');let by=new Map(),need=['header','nav','primary','detail','insight','action','footer'];let overlaps=0;
  for(const q of c.rects){if(by.has(q.id)||!need.includes(q.id)||[q.x,q.y,q.w,q.h].some(v=>!Number.isInteger(v))||q.w<2||q.h<1||q.x<0||q.y<0||q.x+q.w>c.w||q.y+q.h>c.h)violations.push('retângulo '+q.id);by.set(q.id,q)}
  if(need.some(n=>!by.has(n)))violations.push('elementos ausentes');
  for(let i=0;i<c.rects.length;i++)for(let j=i+1;j<c.rects.length;j++){let a=c.rects[i],b=c.rects[j];if(Math.max(a.x,b.x)<Math.min(a.x+a.w,b.x+b.w)&&Math.max(a.y,b.y)<Math.min(a.y+a.h,b.y+b.h))overlaps++}if(overlaps)violations.push('sobreposição');
  if(!by.has('primary')||!by.has('action')||!by.has('nav'))return{valid:false,score:0,violations,descriptor:[0,0,0,0],metrics:{}};
  let p=by.get('primary'),a=by.get('action'),nav=by.get('nav');let area=p.w*p.h,ratio=area/(c.w*(c.h-2)),distance=(Math.abs(p.x+p.w/2-a.x-a.w/2)+Math.abs(p.y+p.h/2-a.y-a.h/2))/(c.w+c.h);
  if(area<b.minPrimary)violations.push('área principal mínima');
  score=.5*(1-clamp(Math.abs(ratio-b.preferred/100),0,1))+.3*(1-clamp(distance,0,1))+.2*clamp(a.w*a.h/8,0,1);
  descriptor=[ratio,nav.h/c.h,a.x/c.w,a.y/c.h];metrics={area,ratio:round(ratio),distance:round(distance),overlaps};
 }else if(b.domain==='level'){
  if(c.w!==b.w||c.h!==b.h||c.grid.length!==b.h||c.grid.some(row=>row.length!==b.w||row.some(v=>v!==0&&v!==1)))violations.push('grid');
  let s=pathStats(c.grid,c.start,c.goal),walls=c.grid.flat().filter(v=>v===1).length-(b.w*2+b.h*2-4);
  if(c.start.join(',')!=='1,1'||c.goal.join(',')!==[b.w-2,b.h-2].join(',')||c.grid[1][1]!==0||c.grid[b.h-2][b.w-2]!==0)violations.push('posição');
  if(s.distance<b.minDistance)violations.push('rota curta/inalcançável');if(walls!==b.walls)violations.push('obstáculos');
  let cells=(b.w-2)*(b.h-2);score=.45*clamp(s.distance/(b.minDistance*1.45),0,1)+.3*clamp(s.reachable/(cells-walls),0,1)+.25*clamp(s.loops/(cells/4),0,1);
  descriptor=[clamp(s.distance/cells,0,1),s.reachable/cells,clamp(s.loops/cells,0,1),clamp(s.branches/cells,0,1)];metrics={...s,walls};
 }else{
  let by=new Map(c.positions.map(n=>[n.id,n])),cross=0,len=0,ranks=rank(b);
  if(by.size!==b.nodes.length||b.nodes.some(n=>!by.has(n.id))||JSON.stringify(c.edges)!==JSON.stringify(b.edges))violations.push('dependências');
  for(const n of c.positions)if(!Number.isFinite(n.x)||!Number.isFinite(n.y)||n.x<=0||n.x>=1||n.y<=0||n.y>=1||n.rank!==ranks[n.id])violations.push('posição');
  for(const [a,d] of c.edges){let p=by.get(a),q=by.get(d);if(!p||!q||p.rank>=q.rank)violations.push('ordem');else len+=Math.hypot(p.x-q.x,p.y-q.y)}
  for(let i=0;i<c.edges.length;i++)for(let j=i+1;j<c.edges.length;j++){let a=c.edges[i],b=c.edges[j];if(new Set([...a,...b]).size===4&&a.concat(b).every(x=>by.has(x))&&intersect(by.get(a[0]),by.get(a[1]),by.get(b[0]),by.get(b[1])))cross++}
  score=.65/(1+cross)+.35*(1-clamp(len/Math.max(1,c.edges.length),0,1));descriptor=[c.vertical?1:0,clamp(cross/10,0,1),clamp(len/Math.max(1,c.edges.length),0,1),c.positions.map(n=>n.y).reduce((a,v,i)=>a+v*(i+1),0)/(c.positions.length*(c.positions.length+1)/2)];metrics={crossings:cross,edge_length:round(len)};
 }
 return{valid:violations.length===0,score:round(clamp(score,0,1)),violations,descriptor:descriptor.map(round),metrics}
}
function candidate(b,r,strategy){return b.domain==='layout'?layout(b,r,strategy):b.domain==='level'?level(b,r,strategy):workflow(b,r,strategy)}
function dist(a,b){return a.reduce((v,x,i)=>v+Math.abs(x-b[i]),0)/a.length}
function distinct(p,domain){if(domain==='layout')return JSON.stringify(p.rects);if(domain==='level')return JSON.stringify(p.grid);return JSON.stringify(p.positions.map(x=>[x.id,x.x,x.y]))}
function diversity(rows){let n=0,sum=0;for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){sum+=dist(rows[i].assessment.descriptor,rows[j].assessment.descriptor);n++}return n?round(sum/n):0}
function solve(brief,seed=1,budget=60,memory=null,guided=false){
 let b=normalize(brief);integer(seed,0,4294967295,'seed');integer(budget,12,240,'orçamento');let r=rng(seed),pool=[],seen=new Set(),stats=Array.from({length:6},(_,strategy)=>({strategy,tried:0,valid:0,total:0,best:0}));let route=rankMemory(memory,b.domain),used=guided&&route.every(x=>x.tried>=6);
 for(let i=0;i<budget;i++){const strategy=used&&i>=12? (i%5<3?route[0].strategy:i%5===3?route[1].strategy:i%6):i%6;const item=candidate(b,r,strategy),assessment=assess(b,item),st=stats[strategy];st.tried++;if(!assessment.valid)continue;st.valid++;st.total+=assessment.score;st.best=Math.max(st.best,assessment.score);let key=distinct(item,b.domain);if(seen.has(key))continue;seen.add(key);pool.push({candidate:item,assessment,trial:i})}
 pool.sort((a,b)=>b.assessment.score-a.assessment.score||a.trial-b.trial);const best=pool[0],baseline=pool.slice(0,4),useful=best?pool.filter(x=>x.assessment.score>=best.assessment.score-.08&&x.assessment.score>=.55):[],portfolio=best?[best]:[];
 if(best&&best.assessment.score>=.55){while(portfolio.length<4){const avail=useful.filter(x=>!portfolio.includes(x));if(!avail.length)break;avail.sort((a,b)=>Math.min(...portfolio.map(y=>dist(b.assessment.descriptor,y.assessment.descriptor)))-Math.min(...portfolio.map(y=>dist(a.assessment.descriptor,y.assessment.descriptor)))||b.assessment.score-a.assessment.score||a.trial-b.trial);portfolio.push(avail[0])}}
 // If no useful candidate, expose abstention and retain no "creative success".
 if(!best||best.assessment.score<.55)portfolio.length=0;
 const mean=xs=>xs.length?round(xs.reduce((s,x)=>s+x.assessment.score,0)/xs.length):0;
 return{schema:'cain-useful-brief/1',brief:b,seed,budget,strategyStats:stats.map(x=>({...x,total:round(x.total)})),guidance:used?'memory_experimental':'uniform',unique_feasible:pool.length,useful_options:useful.length,baseline:baseline.map(clone),portfolio:portfolio.map(clone),metrics:{best:best?.assessment.score??0,baselineMean:mean(baseline),portfolioMean:mean(portfolio),baselineDiversity:diversity(baseline),portfolioDiversity:diversity(portfolio),oracleCalls:budget},abstained:portfolio.length===0,scope:'Constraint-checked prototype; utility is a transparent domain proxy, not human taste.'}
}
function freshMemory(){return{schema:'cain-useful-memory/1',runs:[],domains:{}}}
function rankMemory(m,domain){let d=m?.domains?.[domain];return Array.from({length:6},(_,i)=>{const x=d?.[i]||{tried:0,valid:0,total:0,best:0};return{strategy:i,...x,quality:(x.total+1)/(x.tried+2)}}).sort((a,b)=>b.quality-a.quality||a.strategy-b.strategy)}
function learn(memory,run){const m=memory&&memory.schema==='cain-useful-memory/1'?clone(memory):freshMemory();if(!run||run.schema!=='cain-useful-brief/1'||!Array.isArray(run.strategyStats)||run.strategyStats.length!==6)throw Error('Recibo inválido');
 const id=JSON.stringify([run.brief,run.seed,run.budget,run.guidance]);if(m.runs.includes(id))return{memory:m,added:false};if(m.runs.length>=512)return{memory:m,added:false,limit:true};
 const d=m.domains[run.brief.domain]||Array.from({length:6},()=>({tried:0,valid:0,total:0,best:0}));
 for(const x of run.strategyStats){if(!Number.isInteger(x.strategy)||x.strategy<0||x.strategy>5||!Number.isInteger(x.tried)||x.tried<0||!Number.isInteger(x.valid)||x.valid<0||x.valid>x.tried||!Number.isFinite(x.total)||x.total<0||x.total>x.valid+1e-5)throw Error('Métricas inválidas');const v=d[x.strategy];v.tried+=x.tried;v.valid+=x.valid;v.total=round(v.total+x.total);v.best=Math.max(v.best,x.best)}
 m.domains[run.brief.domain]=d;m.runs.push(id);return{memory:m,added:true}
}
function presets(){return [
{domain:'layout',title:'Painel de criação de jogos',h:10,minPrimary:23,preferred:43},
{domain:'layout',title:'Estúdio de design de sites',h:11,minPrimary:28,preferred:48},
{domain:'layout',title:'Painel editorial',h:12,minPrimary:30,preferred:55},
{domain:'level',title:'Cenário de exploração com rota',w:14,h:10,walls:25,minDistance:18},
{domain:'level',title:'Labirinto intermediário',w:16,h:12,walls:32,minDistance:22},
{domain:'level',title:'Mapa aberto com alternativas',w:18,h:12,walls:30,minDistance:24},
{domain:'workflow',title:'Revisão de interface',nodes:['Importar','Analisar','Paleta','Geometria','Compor','Validar','Exportar'].map((label,i)=>({id:'n'+i,label})),edges:[['n0','n1'],['n1','n2'],['n1','n3'],['n2','n4'],['n3','n4'],['n4','n5'],['n5','n6']]},
{domain:'workflow',title:'Pipeline de recursos de jogo',nodes:['Base','Textura','Malha','Luz','Colisão','Cena','Teste','Entrega'].map((label,i)=>({id:'n'+i,label})),edges:[['n0','n1'],['n0','n2'],['n1','n3'],['n2','n4'],['n3','n5'],['n4','n5'],['n5','n6'],['n6','n7']]}
]}
return{normalize,assess,solve,presets,PALETTES,distinct,diversity,freshMemory,rankMemory,learn}
});
