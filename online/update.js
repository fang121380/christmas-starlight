(()=>{
 const marker=document.querySelector('meta[name="christmas-release"]');
 const self=marker?.content,href=new URL(location.href);
 if(!self||!/^https?:$/.test(href.protocol)||!window.crypto?.subtle)return;
 const path=href.pathname.endsWith('/')?href.pathname:href.pathname.replace(/index\.html$/,'');
 if(!path.endsWith('/'))return;
 const base=new URL(path,href.origin);
 const site='christmas-starlight';
 const tag=new URL(location.href);if(tag.searchParams.get('tree_v')===self){tag.searchParams.delete('tree_v');history.replaceState(null,'',tag)}
 let dismissed='',offer=null,busy=false,checking=false;
 const notice=document.createElement('section');notice.hidden=true;notice.id='tree-update';
 notice.innerHTML='<style>#tree-update{position:fixed;z-index:40;top:max(10px,env(safe-area-inset-top));right:10px;max-width:min(330px,calc(100vw - 20px));box-sizing:border-box;background:#22162cf5;border:1px solid #f2abc970;border-radius:12px;color:#fff5fa;padding:9px 11px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;font:13px system-ui}#tree-update[hidden]{display:none}#tree-update button{min-height:36px;border:0;border-radius:7px;background:#f2abc9;color:#251323;padding:0 9px;font:inherit}#tree-update button:last-child{background:#4f3559;color:white}</style><span role="status"></span><button type="button">更新</button><button type="button">稍后</button>';
 document.body.append(notice);
 const [label,apply,later]=notice.querySelectorAll('span,button');
 const hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
 async function request(url,ms){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);
  try{
   const z=await fetch(url,{cache:'no-store',signal:c.signal,credentials:'same-origin'});
   if(!z.ok||new URL(z.url).origin!==base.origin)throw Error('unavailable');
   return await z.arrayBuffer()
  }finally{clearTimeout(timer)}
 }
 async function check(){
  if(busy||checking||document.hidden)return;
  checking=true;
  try{
   const m=JSON.parse(new TextDecoder().decode(await request(new URL('version.json',base),6500)));
   if(m.project!==site||m.schema!==1||!/^[a-f0-9]{12}$/.test(m.version)||!/^[a-f0-9]{64}$/.test(m.entry))return;
   if(m.version===self){offer=null;notice.hidden=true;return}
   if(dismissed===m.version)return;
   if(offer?.version!==m.version){offer=m;label.textContent='圣诞树有新版';apply.textContent='更新';notice.hidden=false}
  }catch{}finally{checking=false}
 }
 later.onclick=()=>{dismissed=offer?.version||'';notice.hidden=true};
 apply.onclick=async()=>{
  if(!offer||busy)return;
  const chosen=offer;busy=true;apply.disabled=later.disabled=true;label.textContent='正在检查新版…';
  try{
   const next=new URL(href);
   next.searchParams.set('tree_v',chosen.version);
   if(await hash(await request(next,50000))!==chosen.entry)throw Error('integrity');
   location.assign(next)
  }catch{label.textContent='新版暂不可用，当前页面仍可用';apply.textContent='重试'}
  finally{busy=false;apply.disabled=later.disabled=false}
 };
 setTimeout(check,900);setInterval(check,45000);addEventListener('focus',check);document.addEventListener('visibilitychange',check)
})();
