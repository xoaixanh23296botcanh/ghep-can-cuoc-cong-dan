// Bộ nhớ đệm để công cụ mở được và đọc chữ được cả khi không có mạng.
// Khi sửa công cụ, tăng số phiên bản dưới đây để mọi máy nhận bản mới.
const VERSION = 'ghep-cccd-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
// thư viện đọc chữ / đọc mã QR / đọc ảnh HEIC tải từ các trang thư viện công khai (chỉ tải phần mềm, không gửi ảnh đi)
const LIB_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'tessdata.projectnaptha.com', 'unpkg.com'];

// tải sẵn thư viện ngay khi cài, để dùng được khi mất mạng mà không cần chạy thử trước
const LIBS = [
  'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/iife/reader/index.js',
  'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/reader/zxing_reader.wasm',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/dist/worker.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/tesseract-core-simd-lstm.wasm.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/tesseract-core-lstm.wasm.js',
  'https://cdn.jsdelivr.net/npm/@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz',
  'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(SHELL);
    // thư viện: tải được cái nào lưu cái đó, lỗi mạng không làm hỏng việc cài
    await Promise.allSettled(LIBS.map(u => caches.match(u).then(hit => hit || fetch(u).then(r => r.ok && c.put(u, r)))));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // trang công cụ: lấy bản mới nhất khi có mạng, mất mạng thì dùng bản đã lưu
  if (url.origin === location.origin){
    e.respondWith(fetch(req).then(res => {
      if (res.ok){ const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    return;
  }

  // thư viện (phiên bản cố định): dùng bản đã lưu, chưa có thì tải rồi lưu lại
  if (LIB_HOSTS.includes(url.hostname)){
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque'){ const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
