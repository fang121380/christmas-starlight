import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
const files=['index.html','version.json','licenses.txt'];
function identity(m,html){
 assert.equal(m.project,'christmas-starlight');assert.equal(m.schema,1);
 assert(/^[a-f0-9]{12}$/.test(m.version)&&/^[a-f0-9]{40}$/.test(m.commit));
 assert.equal(html.byteLength,m.bytes);assert.equal(sha(html),m.entry);
 const s=html.toString();assert(s.includes('name="christmas-release" content="'+m.version+'"'));
 assert(s.includes('id="scene"')&&s.includes('id="background-music"')&&s.includes('data:audio/mpeg;base64,'));
}
const local=path.resolve('web-dist');
assert.deepEqual((await readdir(local)).sort(),[...files].sort());
const here=new Map(await Promise.all(files.map(async n=>[n,await readFile(path.join(local,n))])));
const m=JSON.parse(here.get('version.json'));identity(m,here.get('index.html'));
if(process.argv.includes('--verify-only')){
 console.log('Verified public build',JSON.stringify({version:m.version,entry:m.entry,indexBytes:m.bytes,files}));
 process.exit(0)
}
const id=process.env.HSK_TREE_RESOURCE_ID||'',key=process.env.HSK_FILE_KEY||'';
assert(/^[0-9]{10,25}$/.test(id)&&key.length>10,'Configure the dedicated tree hosting resource and file-hosting secret');
const root=new URL(process.env.HSK_TREE_PUBLIC_URL||'');
assert(root.protocol==='https:'&&root.hostname==='gicp.fun'&&/^\/s\/[A-Za-z0-9]+\/$/.test(root.pathname)&&!root.username&&!root.password&&!root.search&&!root.hash,'Expected an exact tree /s/.../ URL');
assert(root.pathname!=='/s/vyn2vd/'&&id!=='1797228634001214079','Never modify the bike game resource');
const tmp=await mkdtemp(path.join(os.tmpdir(),'hsk-tree-deploy-'));
const env={...process.env,HSK_NO_UPDATE_CHECK:'1'};delete env.HSK_FILE_KEY;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function remote(name){
 const url=new URL(name==='index.html'?'./':name,root);url.searchParams.set('verify',Date.now().toString());
 const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!r.ok)throw Error('Remote verification HTTP '+r.status);
 return Buffer.from(await r.arrayBuffer())
}
function zip(folder,name){
 const out=path.join(tmp,name+'.zip');
 execFileSync('zip',['-q',out,...files],{cwd:folder,env,stdio:'pipe'});return out
}
function upload(archive){
 let result;
 try{result=JSON.parse(execFileSync('npm',['exec','--yes','--package=@aweray/hsk-cli@0.11.25','--','hsk-cli','file-hosting','update',archive,'--resource-id',id,'--yes','--entry-file','index.html','--api-key-stdin','--format','json'],{env,input:key+'\n',stdio:['pipe','pipe','pipe'],encoding:'utf8',timeout:300000}))}
 catch{throw Error('Hosting did not confirm update')}
 assert(result.success,'Hosting rejected the update')
}
async function verifyLive(expected){
 for(let i=0;i<5;i++){
  try{
   const manifest=await remote('version.json');
   if(!manifest.equals(expected.get('version.json'))){await wait(2200);continue}
   const html=await remote('index.html');identity(JSON.parse(manifest),html);
   const licenses=await remote('licenses.txt');
   if(html.equals(expected.get('index.html'))&&licenses.equals(expected.get('licenses.txt')))return true
  }catch{}
  if(i<4)await wait(2200)
 }
 return false
}
try{
 const before=new Map(await Promise.all(files.map(async n=>[n,await remote(n)])));
 const prev=JSON.parse(before.get('version.json'));identity(prev,before.get('index.html'));
 if(before.get('version.json').equals(here.get('version.json'))&&await verifyLive(here)){
  console.log('Already online',root.href,m.version);
 }else{
  const cur=zip(local,'christmas-starlight');
  for(const [n,b] of before)await writeFile(path.join(tmp,n),b);
  const backup=zip(tmp,'previous');
  try{upload(cur)}catch{
   if(await verifyLive(before))throw Error('Update rejected; previous tree is unchanged');
   if(!await verifyLive(here)){upload(backup);assert(await verifyLive(before),'Previous tree could not be verified');throw Error('Recovered previous tree after an ambiguous update')}
  }
  if(!await verifyLive(here)){upload(backup);assert(await verifyLive(before),'Previous tree could not be verified');throw Error('Restored previous tree after failed release verification')}
  console.log('Verified online',root.href,m.version,m.entry)
 }
}finally{if(path.dirname(tmp)===os.tmpdir()&&path.basename(tmp).startsWith('hsk-tree-deploy-'))await rm(tmp,{recursive:true,force:true})}
