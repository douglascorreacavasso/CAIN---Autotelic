'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{Worker}=require('node:worker_threads'),{performance}=require('node:perf_hooks'),L=require('../programa/motores/laboratory');
const clone=x=>JSON.parse(JSON.stringify(x)),root=path.resolve(__dirname,'..');
const workerCode=`const {workerData,parentPort}=require('node:worker_threads'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const context=vm.createContext({console});context.self=context;context.postMessage=x=>parentPort.postMessage(x);context.importScripts=(...files)=>{for(const f of files)vm.runInContext(fs.readFileSync(path.join(workerData.root,'programa/motores',f),'utf8'),context,{filename:f});};
vm.runInContext(fs.readFileSync(path.join(workerData.root,'programa/interface/multiverse-worker.js'),'utf8'),context,{filename:'multiverse-worker.js'});
parentPort.on('message',data=>context.onmessage({data}));`;
async function batch(world,index){
 const worker=new Worker(workerCode,{eval:true,workerData:{root}});try{return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Worker timeout')),120000);worker.once('error',e=>{clearTimeout(timer);reject(e);});worker.once('message',r=>{clearTimeout(timer);resolve(r);});worker.postMessage({index,world,cycles:100});});}finally{await worker.terminate();}
}
(async()=>{const worlds=[1907,1913,1931,1933].map(seed=>L.create(seed,1).worlds[0]);for(const w of worlds){L.bootstrapFunctional(w);for(let i=0;i<100;i++)L.tick(w);L.discoverFunctional(w,4);L.autoDiscoveryEnable(w,true);L.autoFragmentEnable(w,true);}
 const originals=clone(worlds),t0=performance.now(),serial=worlds.map(w=>{const x=clone(w);for(let i=0;i<100;i++)L.tick(x);return x;}),serialMs=performance.now()-t0;
 const t1=performance.now(),results=await Promise.all(worlds.map(batch)),workerMs=performance.now()-t1;
 for(let i=0;i<4;i++){const r=results[i];assert(r.ok,r.error);assert.equal(r.index,i);assert.equal(r.events.length,100);assert.equal(r.events.filter(e=>e.discovery).length,1);assert.equal(r.events.filter(e=>e.fragment).length,1);assert.deepEqual(clone(r.world),serial[i]);}
 assert.deepEqual(worlds,originals);console.log(JSON.stringify({workerThreads:4,cyclesPerMode:400,totalCycles:800,exactWorlds:4,automaticDiscoveryEvents:4,fragmentEvents:4,serialMs,workerMs,speedup:serialMs/workerMs,notes:'Actual Node worker threads executing unmodified browser worker handler. Browser Worker/IndexedDB additionally checked on Windows CI.'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
