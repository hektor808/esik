// Uzun oturum: bölümler defalarca baştan oynanır; bellek, sahne nesnesi, ses düğümü, görev ve DOM artışı aranır.
// node tools/test/sizinti.cjs [tur]  (önce: npm start, Playwright gerekir)
const { chromium } = require('playwright'); const TUR = +(process.argv[2] || 24);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--enable-precise-memory-info'] }); const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage(), log = []; p.on('pageerror', (e) => log.push(String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') log.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:8123/index.html?debug=1'); await p.waitForFunction('window.__esik&&__esik.state==="title"', null, { timeout: 90000, polling: 200 }); await p.evaluate('__esik.sound');
  const tur = (k) => p.evaluate(async (k) => {
    const g = __esik, P = g.player, K = g.in.keys; g.manual = true; g.fixedScale = 0.5; if (!k) { g.resize(); g.audio.unlock(); } const ch = [1, 2, 3, 4, 5][k % 5]; g.begin(ch, false); let yaw = 0;
    for (let i = 0; i < 90 * 30; i++) { if (i % 50 === 0) { K.clear(); K.add(['KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS'][i / 50 % 5 | 0]); yaw = Math.sin(i * 7.7 + k) * 0.06; } if (P.canLook && !P.tw) P.yaw += yaw; g.in.keyUse = i % 40 < 3; g.step(1 / 30); if (i % 45 === 0) { g.draw(); await new Promise((r) => setTimeout(r, 0)); } }
    if (k % 5 === 4) { g.story.stop(); g.story.go(() => g.story.friday()); for (let i = 0; i < 20 * 30; i++) { g.step(1 / 30); if (i % 45 === 0) { g.draw(); await new Promise((r) => setTimeout(r, 0)); } } } K.clear(); g.in.keyUse = false; g.title(); for (let i = 0; i < 90; i++) g.step(1 / 30); g.draw(); await new Promise((r) => setTimeout(r, 400)); gc(); await new Promise((r) => setTimeout(r, 50)); gc(); let n = 0; g.scene.traverse(() => n++);
    return { mb: +(performance.memory.usedJSHeapSize / 1e6).toFixed(1), geo: g.r.info.memory.geometries, doku: g.r.info.memory.textures, prog: g.r.info.programs.length, nesne: n, ses: g.audio.live.size, sıra: g.story.q.length, görev: g.story.tasks.length, nokta: g.spots.length, şerit: g.live.strips.length, iz: g.live.prints.length, dom: document.querySelectorAll('*').length };
  }, k);
  let ilk, son; for (let k = 0; k < TUR; k++) { const r = await tur(k); if (k === 5) ilk = r; son = r; if (k % 5 === 0 || k === TUR - 1) console.log('tur', String(k).padStart(2), JSON.stringify(r)); }
  const art = Object.keys(son).filter((q) => son[q] > (ilk[q] || 0) * 1.12 + (q === 'mb' ? 3 : 2)); console.log(art.length ? 'ARTAN: ' + art.map((q) => `${q} ${ilk[q]}→${son[q]}`).join(', ') : 'sızıntı yok', 'hatalar', JSON.stringify(log)); await b.close(); process.exit(art.length || log.length ? 1 : 0);
})().catch((e) => { console.log('TEST HATASI', String(e).slice(0, 500)); process.exit(1); });
