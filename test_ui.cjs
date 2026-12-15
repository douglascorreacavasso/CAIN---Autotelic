const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assets={'/lab.html':'text/html','/app.js':'application/javascript','/core.js':'application/javascript','/style.css':'text/css'};
(async()=>{
 const server=http.createServer((req,res)=>{if(!assets[req.url]){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':assets[req.url]+'; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(path.join(__dirname,req.url.slice(1))));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/lab.html');
  await page.evaluate(()=>localStorage.setItem('cain-autotelic-v1',JSON.stringify(Autotelic.state(17))));
  await page.reload();
  const visible=async(expected)=>{
   await page.waitForFunction(n=>document.getElementById('world').dataset.cainCycle===String(n),expected);
   const result=await page.evaluate(()=>{
    const c=document.getElementById('world'),ctx=c.getContext('2d'),x=Math.floor(c.width/2),y=Math.floor(c.height/2);
    const p=Array.from(ctx.getImageData(x,y,1,1).data);
    const block=ctx.getImageData(x-15,y-15,30,30).data;let bright=0;
    for(let i=0;i<block.length;i+=4)if(block[i+1]>160&&block[i+2]>160&&block[i+3]===255)bright++;
    const bounds=c.getBoundingClientRect();return {p,bright,width:bounds.width,height:bounds.height};
   });
   assert(result.width>=300&&result.height>=180);assert(result.p[1]>180&&result.p[2]>180&&result.p[3]===255);assert(result.bright>80);
   return result;
  };
  const initial=await visible(0);
  await page.screenshot({path:'release/cain-inicial.png'});
  await page.selectOption('#pace','40');
  await page.click('#batch100');
  await page.waitForFunction(()=>document.getElementById('status').textContent==='PAUSADO'&&Number(document.querySelector('#metrics .metric strong').textContent)===100,{},{timeout:60000});
  const raw=await page.evaluate(()=>localStorage.getItem('cain-autotelic-v1'));
  assert.equal(JSON.parse(raw).cycle,100);
  assert.equal(await page.evaluate(()=>Autotelic.check(Autotelic.restore(JSON.parse(localStorage.getItem('cain-autotelic-v1'))))),true);
  const after=await visible(100);
  await page.screenshot({path:'release/observacao.png'});
  const beforeErase=JSON.parse(raw).objects.length;
  await page.click('#erase');const box=await page.locator('#world').boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.click('#erase');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cain-autotelic-v1')).objects.length),beforeErase);
  await visible(100);
  await page.locator('#actionDetail').scrollIntoViewIfNeeded();
  assert.match(await page.locator('#actionDetail').textContent(),/#100/);
  await page.screenshot({path:'release/ultima-acao.png'});
  const downloadPromise=page.waitForEvent('download');
  await page.click('#capture');
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'CAIN-universo-100.png');
  await download.saveAs('release/universo.png');
  const png=fs.readFileSync('release/universo.png');assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert(png.length>1000);
  await page.reload();
  assert.equal(await page.locator('#metrics .metric strong').first().textContent(),'100');
  assert.equal(await page.evaluate(()=>localStorage.getItem('cain-autotelic-v1')),raw);
  await visible(100);
  await page.setViewportSize({width:900,height:600});await visible(100);await page.screenshot({path:'release/cain-janela-menor.png'});
  await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(()=>window.scrollTo(0,0));
  const image=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.fillStyle='#f05020';g.fillRect(0,0,16,16);return c.toDataURL().split(',')[1];});
  await page.locator('#image').setInputFiles([
   {name:'foto.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')},
   {name:'foto2.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')},
   {name:'dados.csv',mimeType:'text/csv',buffer:Buffer.from('nome,valor\nesfera,12\nanel,4')},
   {name:'desconhecido.bin',mimeType:'application/octet-stream',buffer:Buffer.from([1,2,3,4])}
  ]);
  await page.waitForFunction(()=>{const c=document.getElementById('world');return c.dataset.incoming==='1'&&Number(c.dataset.flightProgress)>.22&&Number(c.dataset.flightProgress)<.88;});
  await page.screenshot({path:'release/entrada-flutuando.png'});
  await page.waitForFunction(()=>document.querySelectorAll('[data-status="ready"]').length===3&&document.querySelectorAll('[data-status="metadata"]').length===1,{},{timeout:30000});
  await page.locator('#freeText').fill('Dados adicionais: azul azul esfera');
  await page.click('#sendText');
  await page.waitForFunction(()=>document.querySelectorAll('[data-status="ready"]').length===4);
  await page.click('#batch100');
  await page.waitForFunction(()=>document.getElementById('status').textContent==='PAUSADO'&&Number(document.querySelector('#metrics .metric strong').textContent)===200,{},{timeout:60000});
  const fed=await page.evaluate(()=>JSON.parse(localStorage.getItem('cain-autotelic-v1')));
  assert.deepEqual(fed.inbox.map(x=>x.name),['foto.png','foto2.png','dados.csv','desconhecido.bin','Texto livre.txt']);
  assert(fed.inbox.filter(x=>x.status==='ready').every(x=>x.exposures>0));assert.equal(fed.inbox[3].exposures,0);assert(fed.inbox.filter(x=>x.status==='ready').every(x=>x.evaluated<=x.exposures&&x.decisionChanges<=x.evaluated));
  await page.screenshot({path:'release/historico-entradas.png'});
  await page.reload();
  assert.equal(await page.locator('#receipts .receipt').count(),5);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('cain-autotelic-v1')).inbox),fed.inbox);
  fs.writeFileSync('release/intake-test.json',JSON.stringify({ok:true,order:fed.inbox.map(x=>x.name),statuses:fed.inbox.map(x=>x.status),exposures:fed.inbox.map(x=>x.exposures),evaluated:fed.inbox.map(x=>x.evaluated),decisionChanges:fed.inbox.map(x=>x.decisionChanges),restored:true},null,2));
  assert.deepEqual(errors,[]);
  fs.writeFileSync('release/observation-test.json',JSON.stringify({ok:true,seed:17,cycles:100,objects:JSON.parse(raw).objects.length,exactPause:true,exactReload:true,pngBytes:png.length,cainVisibleAtZero:true,cainVisibleAfter100:true,cainProtectedFromEraser:true,initial,after,errors},null,2));
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
