// Açık kalan tarayıcı: sayfayı her denemede baştan yüklememek için.
// POST /open {name,w,h,q,mobile}  POST /eval {name,code}  POST /shot {name,out}  POST /close {name}
const { chromium } = require('playwright'); const http = require('http');
const SETUP = require('./kur.cjs');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const P = {};
  const open = async ({ name, w = 640, h = 360, q = '', scale = 1, mobile = false, url }) => {
    if (P[name]) await P[name].context().close(); const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile }), p = (P[name] = await c.newPage()); p.log = [];
    p.on('console', (m) => { const t = m.text(); if (/ReadPixels|AudioContext was not allowed|404 \(Not Found|ses yok|parallel_shader/.test(t)) return; if (p.log.length < 60) p.log.push('[' + m.type() + '] ' + t.slice(0, 500)); }); p.on('pageerror', (e) => p.log.push('[hata] ' + String(e.stack || e).slice(0, 700)));
    const t = Date.now(); await p.goto(url || 'http://localhost:8123/index.html?debug=1' + q); if (url) return 'açık'; await p.waitForFunction('window.__esik && __esik.state !== "load"', null, { timeout: 100000, polling: 200 }); await p.evaluate('__esik.sound'); await p.evaluate(SETUP(scale)); return 'açık ' + ((Date.now() - t) / 1000).toFixed(1) + ' s';
  };
  http.createServer((q, r) => { let s = ''; q.on('data', (d) => (s += d)); q.on('end', async () => { let o; try { const a = JSON.parse(s || '{}'), p = P[a.name]; if (q.url === '/open') o = await open(a); else if (q.url === '/eval') o = await p.evaluate(a.code); else if (q.url === '/shot') { await p.evaluate('globalThis.__esik && __esik.draw()'); await p.screenshot({ path: a.out }); o = 'ok'; } else if (q.url === '/real') { await p.waitForTimeout(a.ms); o = 'ok'; } else if (q.url === '/close') { await P[a.name]?.context().close(); delete P[a.name]; o = 'kapandı'; } else if (q.url === '/quit') { r.end('bitti'); await b.close(); process.exit(0); }
      if (p?.log.length) { o = (typeof o === 'string' ? o : JSON.stringify(o)) + '\n' + [...new Set(p.log)].join('\n'); p.log.length = 0; } } catch (e) { o = 'HATA ' + String(e.message).slice(0, 900) + '\n' + (P[JSON.parse(s || '{}').name]?.log || []).join('\n'); } r.end(typeof o === 'string' ? o : JSON.stringify(o) ?? 'undefined'); }); }).listen(8124, () => console.log('hazır'));
})();
