// Zor koşullar: eksik ya da yasaklı tarayıcı özellikleriyle oyun açılıyor ve oynanıyor mu? node tools/test/zor.cjs  (önce: npm start)
const { chromium } = require('playwright');
const DURUM = {
  'ses aygıtı yok': () => { delete window.AudioContext; delete window.webkitAudioContext; Object.defineProperty(window, 'AudioContext', { value: undefined }); },
  'ses bağlamı hata veriyor': () => { window.AudioContext = class { constructor() { throw new Error('yok'); } }; },
  'depolama yasak': () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('yasak', 'SecurityError'); } }); },
  'bozuk kayıt': () => { try { localStorage.setItem('esik.v1', '{"ch":99,"vol":"çok","done":null,"quality":"ultra"'); } catch { /* */ } },
  'anlamsız kayıt': () => { try { localStorage.setItem('esik.v1', JSON.stringify({ ch: 42, vol: 'yüksek', sens: null, bright: -3, quality: 'ultra', sub: 9, done: 'x' })); } catch { /* */ } },
  'imleç kilidi reddediliyor': () => { Element.prototype.requestPointerLock = function () { setTimeout(() => document.dispatchEvent(new Event('pointerlockerror')), 5); return Promise.reject(new DOMException('olmaz', 'NotAllowedError')); }; },
  'imleç kilidi hiç yok': () => { delete Element.prototype.requestPointerLock; },
  'oyun kolu, titreşim, tam ekran yok': () => { delete Navigator.prototype.getGamepads; delete Navigator.prototype.vibrate; Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); },
  'F klavye (düzen sorulabiliyor)': () => { const m = new Map([['KeyW', 'g'], ['KeyA', 'u'], ['KeyS', 'i'], ['KeyD', 'e'], ['KeyE', 'ğ']]); Object.defineProperty(navigator, 'keyboard', { value: { getLayoutMap: async () => m } }); },
  'F klavye (ilk basışta öğrenilir)': () => { Object.defineProperty(navigator, 'keyboard', { value: undefined }); const bekle = setInterval(() => { if (window.__esik?.state !== 'title') return; clearInterval(bekle); for (const [code, key] of [['KeyW', 'g'], ['KeyA', 'u'], ['KeyS', 'i'], ['KeyD', 'e'], ['KeyE', 'ğ']]) { dispatchEvent(new KeyboardEvent('keydown', { code, key })); dispatchEvent(new KeyboardEvent('keyup', { code, key })); } }, 50); },
  'kart kenar yumuşatma vermiyor': () => { const P = WebGL2RenderingContext.prototype, f = P.renderbufferStorageMultisample; P.renderbufferStorageMultisample = function (t, n, i, w, h) { return f.call(this, t, n, i === this.RGBA16F ? 1 : i, w, h); }; },
  'kart en çok iki örnek veriyor': () => { const P = WebGL2RenderingContext.prototype, f = P.renderbufferStorageMultisample; P.renderbufferStorageMultisample = function (t, n, i, w, h) { return f.call(this, t, n, n > 2 ? 1 : i, w, h); }; },
  'kart sahneyi çizemiyor': () => { const P = WebGL2RenderingContext.prototype, f = P.renderbufferStorage; P.renderbufferStorage = function (t, i, w, h) { return f.call(this, t, i === this.RGBA16F ? 1 : i, w, h); }; },
  'WebGL 2 yok': () => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /^webgl/.test(t) ? null : f.call(this, t, ...a); }; },
  'azaltılmış hareket': null,
};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let kotu = 0;
  for (const [ad, f] of Object.entries(DURUM)) {
    const c = await b.newContext({ viewport: { width: 320, height: 180 }, reducedMotion: f ? 'no-preference' : 'reduce' }), p = await c.newPage(), log = []; p.on('pageerror', (e) => log.push(String(e.stack || e).slice(0, 260))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) log.push(m.text().slice(0, 200)); }); if (f) await p.addInitScript(f); let son = '';
    if (/çizemiyor|WebGL 2 yok/.test(ad)) { // oyun açılamaz ama nedenini söyler
      await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('/ekran kartı oyunu çizemiyor|WebGL 2 gerekiyor/.test(document.getElementById("loadmsg").textContent)', null, { timeout: 30000, polling: 200 }).catch(() => log.push('ileti yok')); son = await p.evaluate('document.getElementById("loadmsg").textContent'); const ok = !log.filter((x) => !/WebGL|THREE/.test(x)).length; if (!ok) kotu++; console.log(ok ? 'tamam' : 'SORUN', ad.padEnd(36), son, ok ? '' : JSON.stringify(log.slice(0, 3))); await c.close(); continue;
    }
    try {
      await p.goto('http://localhost:8123/index.html'); await p.waitForFunction('window.__esik&&__esik.state==="title"', null, { timeout: 60000, polling: 200 }); await p.waitForTimeout(300); await p.locator('#menu button').first().click(); await p.waitForTimeout(500); const dur = await p.evaluate('__esik.state');
      son = dur + ' ' + await p.evaluate(async () => { const g = __esik, P = g.player; g.manual = true; g.fixedScale = 0.5; g.resize(); g.begin(1, false); for (let i = 0; i < 1500 && !(P.canMove && !g.noPick); i++) { g.step(1 / 30); if (i % 40 === 0) await new Promise((r) => setTimeout(r, 0)); } const a = P.canMove; g.options(); g.ui.on('opts', false); g.pause(); g.unpause(); P.yaw = 0; g.in.keys.add('KeyW'); const z = P.z; for (let i = 0; i < 30; i++) g.step(1 / 30); g.in.keys.clear(); g.draw(); g.saveAll?.(); const S = g.S; for (let i = 0; i < 90 && !/Yürümek/.test(g.ui.goalText || ''); i++) g.step(1 / 30); const harf = Object.values(g.in.names).join(''), yazı = (document.getElementById('goal').textContent.match(/için (\S \S \S \S),/) || [])[1]; const gl = g.r.getContext(), hata = gl.getError(); if (hata) throw new Error('GL hatası ' + hata); return `kenar ${Math.min(g.post.samples, g.post.max)} harf ${harf} yazı ${yazı} bölüm ${g.story.ch} yürür ${a && Math.abs(P.z - z) > 0.2} ayar ${[S.ch, S.vol, S.sens, S.bright, S.quality, S.sub, S.done].join('/')}`; });
    } catch (e) { log.push('TEST ' + String(e).slice(0, 200)); }
    const ok = !log.length && /yürür true/.test(son) && (/^F klavye/.test(ad) ? /harf GUİEĞ yazı G U İ E /.test(son) : /harf WASDE yazı W A S D /.test(son)) && (/kenar yumuşatma/.test(ad) ? /kenar 0 /.test(son) : /iki örnek/.test(ad) ? /kenar 2 /.test(son) : true); if (!ok) kotu++; console.log(ok ? 'tamam' : 'SORUN', ad.padEnd(36), son, log.length ? JSON.stringify([...new Set(log)].slice(0, 3)) : ''); await c.close();
  }
  await b.close(); process.exit(kotu ? 1 : 0);
})();
