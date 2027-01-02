const CACHE='rafiq-web-1092-v1';
const BIN=/\.(png|jpe?g|webp|gif|ttf|otf|woff2?|gz|bin|mp3|m4a|ogg|wav|ico)$/i;
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function mime(p){if(/\.png$/i.test(p))return'image/png';if(/\.jpe?g$/i.test(p))return'image/jpeg';if(/\.webp$/i.test(p))return'image/webp';if(/\.ttf$/i.test(p))return'font/ttf';if(/\.otf$/i.test(p))return'font/otf';if(/\.gz$/i.test(p))return'application/gzip';return'application/octet-stream'}
async function fromB64(url){
  const cache=await caches.open(CACHE);
  const hit=await cache.match(url);
  if(hit)return hit;
  const res=await fetch(url+'.b64');
  if(!res.ok)return res;
  const text=(await res.text()).trim();
  const bin=atob(text);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const out=new Response(bytes,{headers:{'Content-Type':mime(url.pathname),'Cache-Control':'public, max-age=31536000, immutable'}});
  cache.put(url,out.clone());
  return out;
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const url=new URL(r.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.endsWith('/main.dart.js')){
    e.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const hit=await cache.match(url);
      if(hit)return hit;
      const [a,b]=await Promise.all([fetch(url.href+'.p1'),fetch(url.href+'.p2')]);
      if(!a.ok||!b.ok)return a.ok?b:a;
      const text=(await a.text())+(await b.text());
      const out=new Response(text,{headers:{'Content-Type':'application/javascript'}});
      cache.put(url,out.clone());
      return out;
    })());
    return;
  }
  if(BIN.test(url.pathname)&&!url.pathname.endsWith('.b64')){e.respondWith(fromB64(url));return;}
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(cache=>cache.put('./index.html',c));return res;}).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(cached=>{
    const net=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(cache=>cache.put(r,c));}return res;}).catch(()=>cached);
    return cached||net;
  }));
});
