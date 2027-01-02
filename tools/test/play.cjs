// Oyunu sürer: node play.cjs <betik.js> ; betik (page, api) alır. Ortak yardımcılar burada.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const run = require(path.resolve(process.argv[2])), t0 = Date.now();
  const open = async ({ w = 640, h = 360, q = '', scale = 1, mobile = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile }); const p = await c.newPage(); p.errs = [];
    p.on('console', (m) => { const t = m.text(); if (/ReadPixels|AudioContext was not allowed|404 \(Not Found|ses yok/.test(t)) return; if (m.type() === 'error' || m.type() === 'warning') { p.errs.push(t); console.log('[' + m.type() + ']', t.slice(0, 700)); } else if (t.startsWith('#')) console.log(t); });
    p.on('pageerror', (e) => { p.errs.push(String(e)); console.log('[hata]', String(e.stack || e).slice(0, 900)); });
    await p.goto('http://localhost:8123/game/index.html?debug=1' + q); await p.waitForFunction('window.__esik && __esik.state !== "load"', null, { timeout: 90000 }).catch((e) => console.log('bekleme', e.message.split('\n')[0])); await p.evaluate('__esik.sound');
    await p.evaluate(`(() => { const g = __esik; g.manual = true; g.fixedScale = ${scale}; g.resize();
      // elle adım: n saniye ilerlet (çizmeden), sonra bir kare çiz
      g.run = async (s, dt = 1 / 30, draw = false) => { const n = Math.round(s / dt); for (let i = 0; i < n; i++) { g.step(dt); if (draw) g.draw(); for (let k = 0; k < 4; k++) await 0; await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } };
      g.waitFor = async (f, max = 60, dt = 1 / 30) => { let t = 0; while (t < max) { if (f(g)) return t; await g.run(dt, dt); t += dt; } return -1; };
    })()`); return p; };
  const shot = async (p, name) => { await p.evaluate('__esik.draw()'); await p.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }); };
  try { await run({ open, shot, log: (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a) }); } catch (e) { console.log('BETİK', e.stack); }
  await b.close();
})();
