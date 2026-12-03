/* Service worker: aplikasi bisa dibuka tanpa internet setelah kunjungan pertama.
   Naikkan VERSI setiap kali berkas aplikasi berubah agar cache lama dibuang. */
const VERSI='uu27-v4';
const INTI=['./','index.html','styles.css','data.js','extra.js','app.js','fitur-pahami.js','kalkulasi.js','fitur-hr.js','fitur-percaya.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSI).then(c=>c.addAll(INTI.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('uu27-')&&k!==VERSI).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),mine=u.origin===location.origin,font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!mine&&!font)return;
  if(r.mode==='navigate'){ // halaman: coba jaringan dulu, jatuh ke cache bila offline
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(VERSI).then(c=>c.put('index.html',cp));return res}).catch(()=>caches.match('index.html').then(x=>x||caches.match('./'))));return}
  // berkas lain: cache dulu, perbarui diam-diam di latar belakang
  e.respondWith(caches.open(VERSI).then(c=>c.match(r).then(hit=>{
    const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net})))});
