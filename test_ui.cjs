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
  await page.selectOption('#pace','40');
  await page.click('#batch100');
  await page.waitForFunction(()=>document.getElementById('status').textContent==='PAUSADO'&&Number(document.querySelector('#metrics .metric strong').textContent)===100,{},{timeout:60000});
  const raw=await page.evaluate(()=>localStorage.getItem('cain-autotelic-v1'));
  assert.equal(JSON.parse(raw).cycle,100);
  assert.equal(await page.evaluate(()=>Autotelic.check(Autotelic.restore(JSON.parse(localStorage.getItem('cain-autotelic-v1'))))),true);
  await page.screenshot({path:'release/observacao.png'});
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
  assert.deepEqual(errors,[]);
  fs.writeFileSync('release/observation-test.json',JSON.stringify({ok:true,seed:17,cycles:100,objects:JSON.parse(raw).objects.length,exactPause:true,exactReload:true,pngBytes:png.length,errors},null,2));
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
