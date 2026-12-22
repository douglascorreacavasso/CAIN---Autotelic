'use strict';
const L=require('./laboratory');
const bounded=x=>Math.max(-.25,Math.min(.25,x));
function context(target,pair){
 const s=pair?.support?.seed,m=pair?.motor?.seed;
 if(!Number.isSafeInteger(s)||s<0||!Number.isSafeInteger(m)||m<0||s===m||!L.rigOK(target)||!L.rigOK(pair.support.rig)||!L.rigOK(pair.motor.rig))throw Error('Receptor e doadores válidos exigidos');
 const shape=r=>{const y=r.nodes.map(p=>p.y);return [r.nodes.length/12,r.edges.length/24,(Math.max(...y)-Math.min(...y))/7.6,r.nodes.filter(p=>p.pin).length/r.nodes.length];};
 const t=shape(target),d=shape(pair.support.rig),dist=t.reduce((a,x,i)=>a+Math.abs(x-d[i]),0);
 return Object.freeze({s,m,bucket:dist<.35?'próximo':dist<.75?'intermediário':'distante'});
}
function medida(v){return v?.best?.value??0;}
class PortaReplay {
 #rows=[];
 constructor({optIn=false,cap=48,porDoador=8,porMundo=2}={}){
  if(!Number.isInteger(cap)||cap<4||cap>96||!Number.isInteger(porDoador)||porDoador<1||porDoador>16||!Number.isInteger(porMundo)||porMundo<1||porMundo>4)throw Error('Limites inválidos.');
  this.optIn=optIn===true;this.cap=cap;this.porDoador=porDoador;this.porMundo=porMundo;
 }
 sugerir(target,pair,seed){
  if(!this.optIn)return {estrategia:'nativa',motivo:'opt-in desativado'};
  if(!Number.isSafeInteger(seed)||seed<0)throw Error('Seed inválida');
  const c=context(target,pair);
  const matches=this.#rows.filter(r=>r.seed!==seed&&r.bucket===c.bucket);
  const seen=new Set(matches.map(r=>r.seed));
  const ds=new Set(matches.map(r=>r.s+':'+r.m));
  const matching=matches.filter(r=>r.s===c.s&&r.m===c.m);
  // Reforço por recorrência, sem deixar um mesmo mundo ou doador dominar.
  const grouped=new Map();
  for(const r of matches){const k=r.s+':'+r.m;const rows=grouped.get(k)||[];rows.push(r.ganho);grouped.set(k,rows);}
  const mu=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
  const global=mu([...grouped.values()].map(mu)), local=mu(matching.map(r=>r.ganho));
  const peso=matching.length/(matching.length+4),score=(local*peso+global*(1-peso));
  const qualified=seen.size>=3&&ds.size>=2&&score>.02&&matches.every(r=>r.ganho>=-.08);
  return {estrategia:qualified?'combinar':'nativa',score,peso,mundos:seen.size,grupos:ds.size,motivo:qualified?'replay favorável em grupos distintos':'evidência insuficiente ou desfavorável'};
 }
 avaliarPareado(target,pair,seed,{registrar=false}={}){
  const c=context(target,pair);
  if(!this.optIn)throw Error('Ative opt-in para executar replays');
  if(!Number.isSafeInteger(seed)||seed<0||seed===c.s||seed===c.m)throw Error('Use seed receptora independente');
  const nativa=L.compareIndependentReceiver(target,pair,false,seed),combinada=L.compareIndependentReceiver(target,pair,true,seed);
  const row={...c,seed,nativa:medida(nativa),combinada:medida(combinada)};
  row.ganho=bounded(row.combinada-row.nativa);
  if(registrar&&!this.#rows.some(r=>r.seed===seed&&r.s===c.s&&r.m===c.m)){
   this.#rows.push({...row});
   for(const [fn,lim] of [[r=>r.seed===seed,this.porMundo],[r=>r.s===c.s||r.m===c.s,this.porDoador],[r=>r.s===c.m||r.m===c.m,this.porDoador]])while(this.#rows.filter(fn).length>lim)this.#rows.splice(this.#rows.findIndex(fn),1);
   while(this.#rows.length>this.cap)this.#rows.shift();
  }
  return {...row,ensaiosPorBraco:nativa.rows.length,ganhadorCombinado:!!combinada.best?.combined};
 }
 executar(target,pair,seed){
  if(!this.optIn)throw Error('Ative opt-in para executar replays');
  const p=this.sugerir(target,pair,seed);
  return {politica:p,resultado:L.compareIndependentReceiver(target,pair,p.estrategia==='combinar',seed)};
 }
 exportar(){return {schema:'cain-replay-entre-mundos/1',evidencias:this.#rows.map(r=>({...r})),limites:{cap:this.cap,porDoador:this.porDoador,porMundo:this.porMundo}};}
}
module.exports={PortaReplay,context};
