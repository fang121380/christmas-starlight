const {chromium}=require('playwright-core'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve('web-dist'),sha=x=>createHash('sha256').update(x).digest('hex'),base='/s/tree-check/';
const existing=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const revision='a1b2c3d4e5f6',nextHtml=html.replace('name="christmas-release" content="'+existing.version+'"','name="christmas-release" content="'+revision+'"');
const next={...existing,version:revision,entry:sha(nextHtml),bytes:Buffer.byteLength(nextHtml)};
let offered=existing,bad=false;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname===base+'version.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(offered))}
 if(url.pathname===base||url.pathname===base+'index.html'){
  res.setHeader('Content-Type','text/html; charset=utf-8');
  return res.end(url.searchParams.get('tree_v')!==revision?html:bad?'<html>wrong</html>':nextHtml)
 }
 res.writeHead(404);res.end()
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+base;
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}}),p=await c.newPage();
  const issues=[],external=[];
  p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{const u=r.url();if(/^https?:/.test(u)&&!u.startsWith(url))external.push(u)});
  await p.addInitScript(()=>{
   globalThis.draws=0;globalThis.cameraRequests=0;
   if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{cameraRequests++;throw Error('Do not enable camera in this test')};
   for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const f=WebGL2RenderingContext.prototype[k];if(f)WebGL2RenderingContext.prototype[k]=function(...a){draws++;return f.apply(this,a)};
   }
  });
  await p.goto(url);await p.waitForFunction(()=>globalThis.draws>30,null,{polling:80,timeout:25000});
  assert.equal(await p.title(),'星光圣诞树');
  await p.waitForFunction(()=>!document.body.classList.contains('intro-playing'),null,{polling:200,timeout:52000});
  await p.locator('#recipient').fill('圣诞测试');
  await p.locator('#magic').tap();assert((await p.locator('#magic').textContent()).includes('点亮圣诞树'));
  await p.locator('#magic').tap();assert((await p.locator('#magic').textContent()).includes('散落星光'));
  assert.equal(await p.evaluate(()=>cameraRequests),0);
  const old=await p.evaluate(()=>document.querySelector('#background-music').paused);
  await p.locator('#music').tap();await p.waitForFunction(v=>document.querySelector('#background-music').paused!==v,old,{polling:70,timeout:8000});
  await p.locator('#music').tap();await p.waitForFunction(v=>document.querySelector('#background-music').paused===v,old,{polling:70,timeout:8000});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  bad=true;offered=next;await p.evaluate(()=>dispatchEvent(new Event('focus')));
  await p.locator('#tree-update button').first().tap();
  await p.waitForFunction(()=>document.querySelector('#tree-update span')?.textContent.includes('当前页面仍可用'),null,{polling:90,timeout:9000});
  assert.equal(await p.locator('meta[name=christmas-release]').getAttribute('content'),existing.version);
  bad=false;
  await p.locator('#tree-update button').first().tap();
  await p.waitForFunction(v=>document.querySelector('meta[name=christmas-release]')?.content===v,revision,{polling:90,timeout:17000});
  await p.waitForFunction(()=>globalThis.draws>5,null,{polling:90,timeout:16000});
  assert.equal(await p.locator('#recipient').inputValue(),'圣诞测试');
  assert.equal(new URL(p.url()).pathname,base);assert.equal(new URL(p.url()).search,'');
  assert.deepEqual(issues,[]);assert.deepEqual(external,[]);
  console.log('TREE_BROWSER_OK',JSON.stringify({render:true,touch:true,scatter:true,music:true,cameraRequests:0,storedRecipientAfterUpdate:true,badReleasePreservedPage:true,samePath:true,from:existing.version,to:revision,width:390}));
 }finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
