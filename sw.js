const CACHE_NAME = 'python-lab-t1-v9-18';
const ASSET_VER = '?v=9.18-t1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/styles.css' + ASSET_VER,
  './css/algo-intro.css' + ASSET_VER,
  './js/config.js' + ASSET_VER,
  './js/api.js' + ASSET_VER,
  './js/pyodide-engine.js' + ASSET_VER,
  './js/fx-crystal-badge.js' + ASSET_VER,
  './js/mascot-oei.js' + ASSET_VER,
  './js/algo-intro-data.js' + ASSET_VER,
  './js/algo-intro-engine.js' + ASSET_VER,
  './js/ui-app.js' + ASSET_VER,
  './js/data-curriculum.js' + ASSET_VER,
  './js/data-practice.js' + ASSET_VER,
  './manifest.json',
  './assets/img/icons/favicon-32x32.png',
  './assets/img/icons/apple-touch-icon.png',
  './assets/img/icons/icon-192.png',
  './assets/img/icons/icon-512.png',
  './assets/img/icons/icon-maskable-512.png',
  './assets/img/oei/eureka.gif',
  './assets/img/oei/research.gif',
  './assets/img/oei/peek.gif',
  './assets/img/oei/thumbs_up.gif',
  './assets/img/oei/cheer.gif',
  './assets/img/oei/alert.gif',
  './assets/img/oei/welcome.gif',
  './assets/img/oei/cool.gif',
  './assets/img/oei/love.gif',
  './assets/img/oei/run.gif',
  './assets/img/oei/sleep.gif',
  './assets/img/oei/dizzy.gif',
  './assets/img/oei/angry.gif',
  './assets/img/oei/oei-0.webp',
  './assets/img/oei/oei-1.webp',
  './assets/img/oei/oei-2.webp',
  './assets/img/oei/oei-3.webp',
  './assets/img/oei/oei-4.webp',
  './assets/img/oei/oei-5.webp',
  './assets/img/oei/oei-6.webp',
  './assets/img/oei/oei-7.webp',
  './assets/img/oei/oei-8.webp',
  './assets/img/oei/oei-logo.webp',
  './assets/img/flowcharts/fc-01-cube.svg',
  './assets/img/flowcharts/fc-02-ab-branch.svg',
  './assets/img/flowcharts/fc-03-pass-fail.svg',
  './assets/img/flowcharts/fc-04-multiway-if.svg',
  './assets/img/flowcharts/fc-05-pretest-loop.svg',
  './assets/img/flowcharts/fc-06-count-not8.svg',
  './assets/img/flowcharts/fc-07-array-delete.svg',
  './assets/img/flowcharts/fc-08-while-xy.svg',
  './assets/img/flowcharts/fc-09-array-loop.svg'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      // v9.13：只刪除本學期舊版快取，避免上下學期網站互相刪除對方的離線檔案
      Promise.all(keys.filter((k) => k.startsWith('python-lab-t1-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('script.google.com') || url.hostname.includes('accounts.google.com')) return;

  const isNav = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  const netReq = isNav ? new Request(req, { cache: 'no-cache' }) : req;
  event.respondWith(
    fetch(netReq)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
