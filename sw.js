/* Trust Tracking — Service Worker
   يمنح: سرعة، عمل بلا إنترنت، وتحديثاً فورياً على نفس الصفحة دون إعادة تثبيت.
   غيّر الرقم في CACHE عند كل إصدار جديد لتفعيل زر «تحديث متوفّر». */
const CACHE = 'trust-v2.6';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e)=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}));
});

self.addEventListener('activate', (e)=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('message', (e)=>{ if(e.data==='skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e)=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  let url; try{ url = new URL(req.url); }catch(_){ return; }

  // Firebase/Firestore/Auth: شبكة مباشرة دائماً (بيانات حيّة)
  if(/firestore|googleapis|firebaseio|gstatic|identitytoolkit/.test(url.host)) return;

  // ملفات التطبيق (نفس النطاق): شبكة أولاً ثم الكاش — فالتحديثات تصل فوراً، ويعمل بلا إنترنت
  if(url.origin === location.origin){
    e.respondWith(
      fetch(req).then(res=>{ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{}); return res; })
        .catch(()=>caches.match(req).then(m=>m || caches.match('./index.html')))
    );
    return;
  }

  // مكتبات خارجية (leaflet/خرائط): الكاش أولاً ثم الشبكة — للسرعة
  e.respondWith(
    caches.match(req).then(m=> m || fetch(req).then(res=>{
      const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{}); return res;
    }).catch(()=>m))
  );
});
