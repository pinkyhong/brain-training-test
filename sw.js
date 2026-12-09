/* 这个文件是**故意留着的空实现**，别按「没用就删」处理：
   - APK 壳把 index.html / icons / supabase.js / manifest / sw.js 全部放在 assets 里由原生侧返回，
     build_two.sh 是无条件 cp，删掉会直接打断数独壳的打包；
   - 网页版现在不注册 service worker（旧版 index.html 注册过，已退场的浏览器里可能还留着，
     所以这里必须保持「什么都不拦」的 passthrough，否则那些用户会被旧策略卡住）；
   - itch 包从不上架这个文件，页面文案也已经不再承诺离线可用。
   真要离线：先定缓存策略与版本号淘汰方案，再把这里改成预缓存，并在 index.html 注册。 */
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ self.clients.claim(); });
self.addEventListener('fetch', function(e){});
