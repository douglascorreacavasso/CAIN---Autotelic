'use strict';
// Optional local-only Sketch-RNN inference exporter. No downloads or remote calls.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const L=require('../programa/motores/laboratory');
async function run(checkpoint,output){
 if(!checkpoint||!fs.existsSync(checkpoint))return {status:'offline',reason:'Checkpoint local ausente; CAIN nativo permanece disponível.'};
 const stat=fs.statSync(checkpoint);if(!stat.isFile()||stat.size<100||stat.size>50*1024*1024)throw Error('Checkpoint inválido (100 bytes a 50 MB)');
 if(!output)throw Error('Informe o arquivo JSON de saída');
 let playwright,pkg;
 try{playwright=require('playwright');pkg=path.dirname(require.resolve('@magenta/sketch/package.json'));}catch(e){if(e.code==='MODULE_NOT_FOUND')return {status:'offline',reason:'Dependências opcionais não instaladas: playwright e @magenta/sketch.'};throw e;}
 const bundles=['dist/magentasketch.js','dist/magentasketch.min.js','dist/sketch.js'];
 const bundle=bundles.map(x=>path.join(pkg,x)).find(x=>fs.existsSync(x));
 if(!bundle)throw Error('Bundle de navegador @magenta/sketch não encontrado: '+pkg);
 const weights=fs.readFileSync(checkpoint),hash=crypto.createHash('sha256').update(weights).digest('hex');
 // Read-only mapping of exactly three resources, bound exclusively to loopback.
 const server=http.createServer((req,res)=>{if(req.method!=='GET'){res.writeHead(405);return res.end();}
  const files={'/':[Buffer.from('<!doctype html><meta charset=utf-8><script src="/magenta.js"></script>'),'text/html'],'/magenta.js':[null,'text/javascript'],'/model.json':[weights,'application/json']};
  const f=Object.hasOwn(files,req.url)?files[req.url]:null;if(!f){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':f[1],'Cache-Control':'no-store'});return req.url==='/magenta.js'?fs.createReadStream(bundle).pipe(res):res.end(f[0]);
 });
 let browser;try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port;browser=await playwright.chromium.launch({headless:true,args:['--disable-gpu']});
  const page=await browser.newPage();await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());await page.goto(base+'/');
  const strokes=await page.evaluate(async url=>{
   if(!globalThis.ms?.SketchRNN)throw Error('SketchRNN não carregado');
   const model=new globalThis.ms.SketchRNN(url+'/model.json');await model.initialize();model.setPixelFactor(3);
   let state=model.zeroState(),prev=model.zeroInput();const rows=[];
   for(let i=0;i<1024;i++){state=model.update(prev,state);prev=Array.from(model.sample(model.getPDF(state,.45)));rows.push(prev);if(prev[4]===1)return rows;}
   throw Error('Modelo não encerrou o desenho em 1024 traços');
  },base);
  const packet={schema:'cain-stroke5-1',model:'Sketch-RNN',checkpoint:path.basename(checkpoint).slice(0,100)+':sha256:'+hash,strokes};
  const w=L.create(17,1).worlds[0],observation=L.creativeObservation(w,packet);
  if(!observation.segments.length)throw Error('Modelo não gerou traços visíveis');
  fs.writeFileSync(output,JSON.stringify(packet,null,2),{flag:'wx'});
  return {status:'inferred',checkpoint:packet.checkpoint,strokes:strokes.length,segments:observation.segments.length,output};
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
}
if(require.main===module)run(process.argv[2],process.argv[3]).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run};
