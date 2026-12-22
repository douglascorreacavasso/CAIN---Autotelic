const assert=require('node:assert/strict');
const Grafo=require('../programa/motores/grafo_aprendizado.js'),A=require('../programa/motores/core.js');
const mem=new Map(),armazenamento={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
const s=A.state(17);let g=new Grafo('CAIN-Autotelic',{armazenamento}),antes='inicio',n=0;
for(let i=0;i<40;i++){const row=A.tick(s,'free');if(!row.action)continue;const op=row.action.op;g.registrar(antes,op,row.ok?'aceita':'bloqueada',row.ok);antes=op;n++;}
assert(n>10);
g=new Grafo('CAIN-Autotelic',{armazenamento});
assert.equal(g.estatisticas().eventos,n);
assert(g.sugerir('inicio').length>=1);
const e=g.exportarMnemos();assert.equal(e.length,n);
for(const k of ['project','task','schema_id','x','y','event_id','source'])assert(k in e[0]);
console.log(JSON.stringify({ok:true,eventos:n}));
