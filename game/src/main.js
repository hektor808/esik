// EŞİK: açılış, ana döngü, göz uyumu, çözünürlük ve menüler.
import * as THREE from 'three';
import * as D from './world/dims.js';
import { ALL, PROPS } from './world/modules.js';
import { Building, TEX, lightUniforms } from './render/building.js';
import { G } from './render/surface.js';
import { Post } from './render/post.js';
import { World, slotOf, treadY } from './engine/world.js';
import { Input } from './engine/input.js';
import { Player, damp } from './engine/player.js';
import { Lamps, LAMP, LAMP_POWER } from './engine/lamps.js';
import { Shadows } from './engine/shadow.js';
import { Live, SOCKET } from './engine/live.js';
import { Her } from './engine/her.js';
import { ManShadow } from './engine/man.js';
import { Audio } from './audio/audio.js';
import { Story } from './story/story.js';
import { UI, store } from './ui.js';

const M4V = new THREE.Vector3();
const DEF = { vol: 0.9, sens: 1, bright: 1, quality: 'auto', sub: 1, bob: 1, invert: false, ch: 1, done: 0 };
const Q = { low: { scale: 0.64, aa: 2, sh: 512, face: 256, bulbSh: false }, mid: { scale: 0.85, aa: 2, sh: 768, face: 384, bulbSh: true }, high: { scale: 1, aa: 4, sh: 1024, face: 512, bulbSh: true } };

class Game {
  constructor() { this.ui = new UI(); this.S = store.get(DEF); this.t = 0; this.state = 'load'; this.exp = 1; this.expT = 1; this.expK = 1; this.spots = []; this.fx = { fade: 1, fadeT: 1, fadeK: 2, cold: 0, blink: 0, peep: 0, cover: 0, bloom: 0.045, vig: 0.62 }; this.ft = []; this.scaleK = 1; this.inv = {}; this.fov = 72; this.safe = false; this.view = { bag: 0, hand: 0, shoes: 0 }; this.moon = 1; this.bulbPow = 0; this.bulbT = 0; }

  async boot() {
    const ui = this.ui, cv = document.getElementById('view'); let n = 0; const total = 2 + TEX.color.length + TEX.data.length + ALL.length + 4, tick = () => ui.progress(Math.min(0.97, ++n / total)); document.fonts?.load?.('300 40px Jost', 'EŞIK'); document.fonts?.load?.('italic 20px Spectral', 'ışğ');
    let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: !!this.debug }); } catch { ui.progress(0, 'Bu oyun için WebGL 2 gerekiyor. Tarayıcınızda donanım hızlandırmayı açıp yeniden deneyin.'); return; }
    this.r = r; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.debug.checkShaderErrors = !!this.debug; if (this.debug) r.debug.onShaderError = (gl, p, v, f) => console.error('SHADER', gl.getShaderInfoLog(v), gl.getShaderInfoLog(f));
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; ui.on('load', true); ui.progress(1, 'Ekran kartı bağlantısı koptu. Sayfayı yenileyin; kaldığınız zilden devam edersiniz.'); });
    const b = this.b = new Building(r); this.audio = new Audio(this); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(72, 1, 0.035, 60);
    await Promise.all([b.loadProps().then(tick), b.textures(tick), ...ALL.map((m) => b.lightmap(m).then(tick)), this.audio.fetch(tick)]);
    await this.nap(); this.world = new World(b); this.world.prepare(); this.live = new Live(b); this.live.build(); tick(); await this.nap();
    this.in = new Input(cv); this.player = new Player(this.cam, this.world, this.in); this.lamps = new Lamps(b); this.shadows = new Shadows(r); this.her = new Her(this); this.man = new ManShadow(); this.post = new Post(r); this.scene.add(b.group, this.live.group); this.eyeU = lightUniforms(true); this.story = new Story(this); this.player.onStep = (f, st, run) => this.audio.step(f, st, run); this.applyAll(); this.hook(); tick();
    // ilk karelerde takılma olmasın: bütün malzemeleri ve kopyaları önden çiz
    for (const it of this.live.items) it.g.visible = true; this.world.seeAll = true; for (const mode of ['loop', 'normal']) { this.world.use(mode); if (mode === 'loop') this.world.loop(2); for (const m of b.inst) m.group.visible = true; await this.r.compileAsync?.(this.scene, this.cam).catch?.(() => {}); const fc = []; this.scene.traverse((o) => { if (o.isMesh && o.frustumCulled) { fc.push(o); o.frustumCulled = false; } }); this.post.size(64, 36); G.uBulbOn.value = 0; this.shadows.bulb(b.casters, new THREE.Vector3(0, 5, 1), null, this.cam); this.post.render(this.scene, this.cam); for (const o of fc) o.frustumCulled = true; await this.nap(); } this.world.normal(); this.world.seeAll = false; for (const it of this.live.items) it.g.visible = false; tick();
    await document.fonts?.ready; this.resize(); ui.progress(1); this.last = performance.now(); this.title(); requestAnimationFrame((t) => this.frame(t)); setTimeout(() => ui.on('load', false), 250);
  }
  nap() { return new Promise((r) => setTimeout(r, 0)); }

  hook() {
    const ui = this.ui, i = this.in; addEventListener('resize', () => this.resize()); i.on.key = (c) => { if (c === 'Escape' || c === 'KeyP') this.esc(); else if ((c === 'Tab' || c === 'KeyQ') && this.state === 'play') ui.goal(undefined, 4); else if ((c === 'Enter' || c === 'Space') && this.state === 'title' && !document.activeElement?.closest?.('button')) this.startFromTitle(); };
    i.on.unlock = () => { if (this.state === 'play') this.pause(); }; i.on.blur = () => { if (this.state === 'play' && !this.debug) this.pause(); }; i.on.stick = (s) => ui.stick(s); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play' && !this.debug) this.pause(); if (document.hidden) this.audio.suspend(); else if (this.state !== 'pause') this.audio.resume(); });
    const tu = ui.el('tuse'); tu.addEventListener('pointerdown', (e) => { e.preventDefault(); i.touchUse = true; i.last = 'touch'; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) tu.addEventListener(ev, () => { i.touchUse = false; }); ui.el('tmenu').onclick = () => this.pause(); ui.el('oback').onclick = () => { ui.on('opts', false); store.set(this.S); };
    ui.options(this.S, (k) => { this.applyAll(k); store.set(this.S); }); ui.el('view').addEventListener('click', () => { if (this.state === 'title') { if (this.S.ch > 1) this.begin(this.S.ch); else this.startFromTitle(); } else if (this.state === 'play') this.in.lock(); });
  }
  applyAll(k) {
    const S = this.S; this.in.sens = S.sens; this.in.invert = S.invert; this.player.bobK = S.bob; this.audio.volume(S.vol); document.documentElement.style.setProperty('--sub', S.sub);
    if (!k || k === 'quality') { const auto = this.in.isTouch ? 'low' : 'high'; this.q = { ...Q[S.quality === 'auto' ? auto : S.quality] }; this.scaleK = 1; this.post.samples = this.q.aa; if (this.w) this.resize(true); }
  }
  resize(force) {
    const w = innerWidth || 16, h = innerHeight || 9, dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.min(1, Math.sqrt((this.in.isTouch ? 1.1e6 : 2.9e6) / (w * h * dpr * dpr))), s = this.fixedScale || dpr * cap * this.q.scale * this.scaleK; this.w = w; this.h = h; this.r.setPixelRatio(s); this.r.setSize(w, h, false); const W = Math.max(16, Math.floor(w * s)), Hh = Math.max(9, Math.floor(h * s)); this.post.size(W, Hh); this.cam.aspect = w / h; this.setFov(); if (this.state === 'title') this.aimTitle();
  }
  setFov() { const a = this.w / this.h; this.cam.fov = a < 1 ? Math.min(92, this.fov * 1.18) : a > 2 ? this.fov * 0.94 : this.fov; this.cam.updateProjectionMatrix(); }

  // ---- durumlar
  title() {
    const ui = this.ui; this.state = 'title'; this.story.stop(); this.in.enabled = false; this.in.unlock(); document.body.classList.remove('playing'); ui.clearSubs(); ui.card(null); ui.prompt(''); ui.goal(''); this.resetScene(); this.world.normal(); this.player.set(0, D.H * 2, 1.2, 0, 0); this.fov = 52; this.setFov(); this.player.canMove = this.player.canLook = false; this.fx.fade = 1; this.fx.fadeT = 0; this.fx.fadeK = 0.9; ui.on('title', true); ui.on('dot', false); ui.on('touch', false); ui.on('pause', false); ui.on('credits', false); this.aimTitle(); this.exp = 5.2; this.audio.scene("title");
    this.titleMenu();
  }
  titleMenu() {
    const ui = this.ui, S = this.S, m = []; if (S.ch > 1) { m.push([`Devam et: ${S.ch}. zil`, () => this.begin(S.ch), true], ['Baştan başla', () => this.startFromTitle()]); } else m.push(['Başla', () => this.startFromTitle(), true]); if (S.done) m.push(['Ziller', () => ui.menu('menu', [['21.10', () => this.begin(1)], ['22.45', () => this.begin(2)], ['00.20', () => this.begin(3)], ['03.10', () => this.begin(4)], ['Son çıkış', () => this.begin(5)], ['Geri', () => this.titleMenu()]])]); m.push(['Ayarlar', () => ui.on('opts', true)]); if (document.fullscreenEnabled) m.push(['Tam ekran', () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); } catch { /* izin yok */ } }]); ui.menu('menu', m);
  }
  // neon, başlıktaki noktasız I'nın noktası olacak biçimde kamerayı çevir
  aimTitle() { // kamera dönmez, kayar: kapı pervazları dik kalsın
    const ui = this.ui, c = this.cam, d = ui.dotSpot(); ui.layoutTitle(); this.fov = this.w < this.h ? 60.5 : 52; this.setFov(); const f = Math.tan(c.fov * Math.PI / 360), z = 1.62, L = z - 0.045, R = 0.024 / (f * L) * this.h / 2, x = -(d.x / this.w * 2 - 1) * f * c.aspect * L, y = D.H * 2 + 1.14 - (1 - (d.top - d.fs * 0.052 - R) / this.h * 2) * f * L; this.titlePose = [x, y, z];
  }
  async startFromTitle() {
    if (this.state !== 'title') return; this.state = 'intro'; this.audio.unlock(); this.in.lock(); this.S.ch = 1; const ui = this.ui; document.activeElement?.blur?.(); document.body.classList.add('playing');
    this.audio.play('switch', { gain: 1 }); this.lamps.only = null; this.lamps.press(99); ui.on('title', false); this.expK = 1; const gone = async (t) => { await this.story.raw(t); return this.state !== 'intro'; }; if (await gone(3.1)) return; this.lamps.off(); this.audio.play('relay', { gain: 0.9 }); if (await gone(1.3)) return; this.fx.fadeT = 1; this.fx.fadeK = 1.6; if (await gone(1.6)) return; this.begin(1, true);
  }
  begin(ch, intro = false) { const ui = this.ui; this.audio.unlock(); this.in.lock(); ui.on('title', false); ui.on('pause', false); ui.on('credits', false); this.state = 'play'; this.in.enabled = true; this.fov = 72; this.setFov(); document.body.classList.add('playing'); document.body.classList.remove('menu'); ui.on('touch', this.in.isTouch); this.S.ch = Math.max(1, ch); store.set(this.S); this.story.start(ch, intro); }
  treadY(x, y, z) { return treadY(x, y, z); }
  saveAll() { store.set(this.S); }
  save(ch) { if (ch > this.S.ch) { this.S.ch = ch; store.set(this.S); } }
  pause() { if (this.state !== 'play') return; const ui = this.ui; this.state = 'pause'; this.in.enabled = false; this.in.unlock(); this.audio.suspend(); document.body.classList.add('menu'); ui.on('touch', false); ui.on('pause', true); ui.menu('pmenu', [['Devam et', () => this.unpause(), true], ['Ayarlar', () => ui.on('opts', true)], ['Bu zili baştan al', () => { const c = this.S.ch; this.unpause(); this.story.start(c); }], ['Ana menü', () => { ui.on('pause', false); this.audio.resume(); this.title(); }]]); }
  unpause() { const ui = this.ui; if (this.state !== 'pause') return; ui.on('pause', false); ui.on('opts', false); document.body.classList.remove('menu'); this.state = 'play'; this.in.enabled = true; this.in.lock(); ui.on('touch', this.in.isTouch); this.audio.resume(); }
  // oyun koluyla menüde gezinme
  padMenu() {
    const q = this.in.menu; if (!q || !(q.move || q.side || q.ok || q.back)) return; const ui = this.ui, id = ['opts', 'pause', 'title'].find((i) => ui.el(i).classList.contains('on')); if (!id) return; const B = [...ui.el(id).querySelectorAll('button,input')].filter((e) => e.offsetParent), a = document.activeElement, i = B.indexOf(a);
    if (q.back) { if (id !== 'title') this.esc(); return; } if (q.side && a?.type === 'range') { a.value = +a.value + q.side * (a.max - a.min) / 12; a.oninput(); return; } const mv = q.move || q.side; if (mv) B[(Math.max(i, mv > 0 ? -1 : 0) + mv + B.length) % B.length]?.focus({ focusVisible: true }); else if (q.ok) (i >= 0 ? a : B[0])?.click();
  }
  esc() { if (this.ui.el('opts').classList.contains('on')) { this.ui.on('opts', false); store.set(this.S); } else if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.unpause(); }

  resetScene() {
    this.spots.length = 0; this.lamps.reset(); this.lamps.broken.clear(); this.her.off(); this.her.onCatch = this.her.onPass = this.her.onStep = null; this.inv = {}; this.view = { bag: 0, hand: 0, shoes: 0 }; for (const k of ['bag', 'hand', 'shoes']) this.view[k + 'N'] = 0; const L = this.live; L.hide(...L.items); for (const m of L.nineM) m.visible = false; for (const s of [...L.strips]) L.dropStrip(s); L.clearPrints(); L.glow.visible = false; this.world.extra.length = 0; this.safe = false; this.bulbPow = this.bulbT = 0; G.uBulbOn.value = 0; G.uDawn.value = 0; this.moon = 1; const b = this.b; b.room = { bulb: 1, fire: 1 }; b.flat = { bulb: 0, sun: 0 }; b.spill = 0; Object.assign(this.fx, { cold: 0, blink: 0, peep: 0, cover: 0 }); const p = this.player; p.h = 1.62; p.stand = 0; p.canMove = p.canLook = true; p.slow = 1; p.tw = null; p.roll = p.lean = 0; this.expBias = 1; this.fov = 72; this.setFov(); this.world.showFlat = false; this.brown = 1; this.reach = this.twist = 0; this.bulbAt = null; this.expK = 1; G.uMoon.value.setRGB(0.10, 0.17, 0.30); this.roomOn = true; this.fireK = 1; this.man.on = true; this.tail = null;
    for (const m of this.world.sets.normal.inst) for (const k in m.parts) { const q = m.parts[k]; q.visible = true; if (/^z\d$/.test(k)) q.rotation.set(0, 0, -1.5); else if (k === 'kapak') q.rotation.set(0, 0, 0); } this.flaps = {}; L.hang(L.bulbK, SOCKET.K, 0.05, -1, -2.25); L.bulbK.on(1); this.setSheet(0);
  }
  setSheet(f) { // kumaş karesi: 0 oturan biri var, 14 boş koltuk
    const P = PROPS.sheet_chair, part = this.sheetPart ||= this.world.sets.normal.inst.find((i) => i.name === 'N9').parts.ortu, fr = P.frames, n = fr.length, a = Math.min(n - 1, Math.max(0, f)), i = Math.floor(a), j = Math.min(n - 1, i + 1), k = a - i; if (this.sheetF === a) return; this.sheetF = a;
    const { r, s, t } = part.def.xf, g = part.inner.children[0].geometry, src = g.userData.src, po = g.attributes.position, no = g.attributes.normal, A = fr[i], B = fr[j], q = [0, 0, 0], R = (v, o, d, sc, tr) => { for (let c = 0; c < 3; c++) o[d + c] = (r[c * 3] * v[0] + r[c * 3 + 1] * v[1] + r[c * 3 + 2] * v[2]) * sc + (tr ? tr[c] : 0); };
    for (let v = 0; v < src.length; v++) { const e = src[v] * 3; for (let c = 0; c < 3; c++) q[c] = A.pos[e + c] + (B.pos[e + c] - A.pos[e + c]) * k; R(q, po.array, v * 3, s, t); for (let c = 0; c < 3; c++) q[c] = A.nrm[e + c] + (B.nrm[e + c] - A.nrm[e + c]) * k; R(q, no.array, v * 3, 1, null); } po.needsUpdate = no.needsUpdate = true;
  }

  // ---- kare
  frame(now) {
    requestAnimationFrame((t) => this.frame(t)); if (this.manual || this.lost) return; const raw = (now - this.last) / 1000; this.last = now; if (document.hidden) return; const dt = Math.min(0.05, Math.max(0.001, raw)); this.perf(raw); this.step(dt); this.draw();
  }
  perf(dt) { // kare süresine göre çözünürlük
    if (this.S.quality !== 'auto' || this.fixedScale || this.state === 'pause' || dt > 0.4) return; this.ft.push(dt); if (this.ft.length < 75) return; const a = [...this.ft].sort((x, y) => x - y)[45]; this.ft.length = 0; const s = this.scaleK, lo = this.in.isTouch ? 0.55 : 0.5; if (a > 0.0225 && s > lo) { this.scaleK = Math.max(lo, s * (a > 0.034 ? 0.76 : 0.87)); if (this.scaleK < 0.75 && this.post.samples > 2) this.post.samples = 2; this.resize(); this.upAt = 8; } else if (a < 0.0125 && s < 1 && (this.upAt = (this.upAt ?? 8) - 1) <= 0) { this.scaleK = Math.min(1, s * 1.09); this.resize(); this.upAt = 10; }
  }
  step(dt) {
    if (this.state === 'pause') { this.in.poll(dt); this.padMenu(); this.in.end(); return; } if (this.state === 'title') this.padMenu(); this.t += dt; const t = this.t, P = this.player, b = this.b, fx = this.fx; G.uTime.value = t; this.in.poll(dt); this.story.update(dt); 
    P.update(dt, t); if (this.state === 'title' || this.state === 'intro') { this.cam.position.set(...this.titlePose); this.cam.rotation.set(0, 0, 0); this.cam.updateMatrixWorld(true); } this.world.update(dt, P, this.audio); const s = slotOf(P.y); this.her.update(dt, t); this.man.update(dt, P, this.her); this.lamps.update(dt, s, this.world.mode === 'loop');
    // oda ışıkları
    const fl = 0.86 + 0.09 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.05 * Math.sin(t * 17.7) * Math.sin(t * 11.3); this.roomLv = damp(this.roomLv ?? 1, this.roomOn ? 1 : 0, this.roomOn ? 14 : 9, dt); b.room.bulb = this.roomLv * (1 + 0.01 * Math.sin(t * 57) + 0.015 * Math.sin(t * 2.9) * Math.sin(t * 4.7)) * (this.brown ?? 1); this.fireLv = damp(this.fireLv ?? 1, this.fireK, 0.8, dt); b.room.fire = fl * this.fireLv; this.live.bulbK.on(b.room.bulb); b.moon = this.moon; const rd = this.world.roomDoor; b.spill = rd && rd.slot === -1 ? Math.min(1, Math.max(0, (rd.a - 0.02) / 1.4)) ** 0.8 : 0; b.update(); 
    this.viewModel(dt, t); this.live.update(dt, t, this.cam, P); this.expose(dt); this.pick(dt);
    fx.fade += (fx.fadeT - fx.fade) * (1 - Math.exp(-dt * fx.fadeK * 2.2)); if (Math.abs(fx.fade - fx.fadeT) < 0.004) fx.fade = fx.fadeT; this.audio.update(dt, this.cam, P); this.ui.update(dt); if (this.in.isTouch) this.ui.on('touch', this.state === 'play' && fx.fade < 0.9); this.in.end();
  }
  // göz uyumu: bulunduğun yerin ışığından
  expose(dt) {
    const P = this.player, u = this.eyeU, c = this.cam.position; this.b.light(u, c.x, c.y - 0.25, c.z); let L = 0, M = 0; for (let d = 0; d < 6; d++) { const a = u.uPr0.value[d], e = u.uPr1.value[d]; L += a.x * u.uI0.value.x + a.y * u.uI0.value.y * (u.uT1.value.b < 0.5 ? 0.35 : 1) + a.z * u.uI0.value.z + e.x * u.uI1.value.x + e.y * u.uI1.value.y; M += e.z * u.uI1.value.z; }
    const E = L / 6 * LAMP_POWER * 0.70 + M / 6 * 0.17 + this.bulbPow * 0.075 + 1e-4; this.E = E; const tg = Math.min(5.4, Math.max(0.82, Math.pow(0.55 / E, 0.45))); this.expT = tg; const k = tg > this.exp ? 0.42 : 3.2; this.exp += (tg - this.exp) * (1 - Math.exp(-dt * k * (this.expK || 1))); const dark = Math.min(1, Math.max(0, (this.exp - 2.2) / 2.8)); const f = this.post.fin.uniforms, fx = this.fx;
    f.uExp.value = this.exp * this.S.bright * (this.expBias || 1); f.uGamma.value = 1.15 - 0.05 * dark; f.uTime.value = this.t; f.uBloom.value = fx.bloom; f.uHal.value = 0.05; f.uGrain.value = 0.72 + 0.25 * dark; f.uVig.value = fx.vig + 0.1 * dark + this.her.near * 0.10; f.uCold.value = Math.min(1, dark * 0.10 + fx.cold + this.her.near * 0.28); f.uFade.value = fx.fade; f.uBlink.value = fx.blink; f.uPeep.value = fx.peep; f.uCover.value = fx.cover; f.uSat.value = 1.20; f.uCA.value = 0.010 + this.her.near * 0.02;
  }
  // bakışa bağlı el, torba, ayakkabı
  viewModel(dt, t) {
    const L = this.live, V = this.view, c = this.cam, P = this.player; L.view.position.copy(c.position); L.view.quaternion.copy(c.quaternion); const k = 0.5, sx = P.sway[0], sy = P.sway[1], bo = Math.sin(P.bob) * 0.011 * P.amp, bo2 = -Math.abs(Math.sin(P.bob)) * 0.014 * P.amp, br = Math.sin(t * 1.3) * 0.0025;
    const put = (name, it, x, y, z, rx, ry, rz, K = k) => { V[name] = damp(V[name], V[name + 'N'] || 0, 5, dt); const on = V[name] > 0.01; it.g.visible = on; if (!on) return false; const d = (1 - V[name]) * 0.34; it.g.position.set((x + bo - sx * 0.02) * K, (y + bo2 + br + sy * 0.014 - d) * K, z * K); it.g.scale.setScalar(K); it.g.rotation.set(rx + sy * 0.04, ry - sx * 0.05, rz - sx * 0.05 + bo * 1.5, 'YXZ'); return true; };
    put('bag', L.bagV, -0.33, -0.34, -0.60, 0.05, 0.4, 0.04 + Math.sin(P.bob) * 0.05 * P.amp); put('shoes', L.shoesV, -0.285, -0.135, -0.52, 0.06, 0.10, 0.06);
    const h = put('hand', L.hand, 0.235, -0.235, -0.46, 0.10, 0.12, -0.10), hb = L.handBulb.g, hg = L.hand.g; hb.visible = h; if (h) { hb.position.copy(hg.position); hb.quaternion.copy(hg.quaternion); hb.scale.setScalar(k); hb.translateY(-0.012 * k); }
    const near = (it, b0) => { const s = it.g.scale.x; for (const m of it.parts) m.material.uniforms.uBK.value = b0 * s * s; }; near(L.hand, 0.30); near(L.shoesV, 0.5); near(L.bagV, 0.5);
    const R = h ? this.reach || 0 : 0; if (R > 0.001) { // duya uzan, çevir, bırak, çevir
      const S = this.reachAt, c0 = (this.twist || 0) / 0.72, f = c0 % 1, sm = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, turn = sm(f / 0.62), back = sm((f - 0.62) / 0.38), e = sm(R), M = (this.m4 ||= [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Euler()]), ins = 0.020 * (1 - Math.min(1, this.hold * 1.05)); M[0].copy(c.matrixWorld).invert();
      const go = (o, y, rx, ry) => { M[1].makeRotationFromEuler(M[5].set(rx, ry, 0, 'YXZ')).setPosition(S.x, S.y - ins - y, S.z).premultiply(M[0]); M[1].decompose(M[2], M[3], M[4]); o.position.lerp(M[2], e); o.quaternion.slerp(M[3], e); o.scale.setScalar(k + (1 - k) * e); }; go(hg, 0.104, -0.10, 1.05 - (turn - back) * 0.62); go(hb, 0, Math.PI, (Math.floor(c0) + turn) * 0.85); }
    if (h) { hb.updateWorldMatrix(true, false); G.uBulbPosV.value.set(0, 0.073, 0).applyMatrix4(hb.matrixWorld); }
    this.bulbPow = damp(this.bulbPow, this.bulbT, 1.6, dt); if (this.bulbPow < 0.002 && !this.bulbT) this.bulbPow = 0; const on = h && !this.bulbAt ? this.bulbPow : this.bulbAt ? this.bulbPow : 0; L.handBulb.on(on * 0.9);
    const w = on * (1 + 0.03 * Math.sin(t * 13) * Math.sin(t * 5.3) + 0.012 * Math.sin(t * 61)); G.uBulbOn.value = w; L.glow.visible = on > 0.01; if (on > 0.001) { const p = this.bulbPos ||= new THREE.Vector3(); if (this.bulbAt) p.copy(this.bulbAt); else { p.set(0.235 + bo, -0.17 + bo2, -0.46).applyQuaternion(c.quaternion).add(c.position); if (R > 0) { hb.updateWorldMatrix(true, false); p.lerp(M4V.set(0, 0.073, 0).applyMatrix4(hb.matrixWorld), R); } } G.uBulbPos.value.copy(p); G.uBulbCol.value.copy(LAMP).multiplyScalar(0.62); L.glow.position.copy(this.bulbAt ? p : this.glowP ||= new THREE.Vector3()); if (!this.bulbAt) { L.handBulb.g.updateWorldMatrix(true, false); L.glow.position.set(0, 0.073, 0).applyMatrix4(L.handBulb.g.matrixWorld); } L.glow.scale.setScalar(this.bulbAt ? 0.7 : 0.36); L.glow.material.uniforms.uI.value = on; }
  }
  // bakılan şey
  pick(dt) {
    const i = this.in, ui = this.ui, P = this.player; if (this.state !== 'play' || this.noPick) { ui.prompt(''); ui.on('dot', false); this.hold = 0; return; } const c = this.cam.position, d = P.dir(this.pd ||= new THREE.Vector3()); let best = null, bs = 0.0;
    for (const s of this.spots) { if (s.off || (s.cond && !s.cond())) continue; const x = s.x - c.x, y = s.y - c.y, z = s.z - c.z, l = Math.hypot(x, y, z) || 1; if (l > (s.r || 1.7)) continue; const a = Math.acos(Math.min(1, (x * d.x + y * d.y + z * d.z) / l)), lim = Math.atan2(s.size || 0.16, l) + 0.13; if (a > lim && !s.any) continue; const w = (1 - a / (lim * 1.05)) * (s.w || 1) + 0.01 + (s.any ? 0 : 0.02); if (w > bs) { bs = w; best = s; } }
    const lock = this.holding; if (lock && !lock.off && i.use && (!lock.cond || lock.cond())) best = lock; if (best !== this.cur) { this.hold = 0; this.cur = best; this.holding = null; }
    if (best) { const hold = best.hold || 0, lb = typeof best.label === 'function' ? best.label() : best.label; if (hold) { if (i.useEdge || (best.any && i.use)) this.holding = best; const act = this.holding === best && i.use; if (act) { this.hold += dt / hold; best.tick?.(Math.min(1, this.hold), dt); if (this.hold >= 1) { this.hold = 0; this.holding = null; best.act(); } } else { if (this.hold > 0 && !best.keep) this.hold = Math.max(0, this.hold - dt * 1.2); this.holding = null; best.rest?.(dt); } } else if (i.useEdge) best.act(); ui.prompt(best.off ? '' : lb, { hold: hold ? Math.min(1, this.hold) : 0, key: i.last === 'pad' ? 'A' : i.last === 'touch' || i.isTouch ? '•' : 'E' }); } else { this.hold = 0; ui.prompt(''); }
    ui.on('dot', !i.isTouch || best);
  }
  draw() {
    const P = this.player, r = this.r, b = this.b, sh = this.shadows; r.info.reset(); b.syncCasters?.(); if (this.fx.fade >= 0.999 && this.fx.fadeT >= 1) { this.post.fin.uniforms.uFade.value = 1; }
    const lamps = []; for (const m of b.inst) { if (!m.group.visible || m.partial) continue; if (m.name === 'K') { lamps.push({ x: m.u.uLP.value[0].x, y: m.u.uLP.value[0].y, z: m.u.uLP.value[0].z, I: P.z < -0.2 ? b.room.bulb : 0 }); } else if (m.name === 'N9') lamps.push({ x: m.u.uLP.value[0].x, y: m.u.uLP.value[0].y, z: m.u.uLP.value[0].z, I: P.z < -0.2 ? b.flat.bulb : 0 }); else if (P.z > -0.2 || m.name === 'G') { const u = m.u.uLP.value; lamps.push({ x: u[0].x, y: u[0].y, z: u[0].z, I: b.A[m.slot] ?? 0 }, { x: u[1].x, y: u[1].y, z: u[1].z, I: b.B[m.slot] ?? 0 }); if (m.name === 'G') lamps.push({ x: u[4].x, y: u[4].y, z: u[4].z, I: b.A[0] ?? 0 }); } }
    sh.dt = Math.min(0.1, Math.max(0, this.t - (this.drawT ?? 0))); this.drawT = this.t; const H = this.her; if (H.on && H.cast.visible) { const l0 = sh.cast(0, H.cast, H.center, 0.95, lamps, H.alpha); sh.cast(1, H.cast, H.center, 0.95, lamps, H.alpha, l0 || { x: NaN }); } else { sh.off(0); sh.off(1); } if (this.man.on && !P.stand) sh.cast(2, this.man.group, this.man.center(P), 1.02, lamps, 0.92); else sh.off(2);
    if (G.uBulbOn.value > 0.002 && this.q.bulbSh) { const casters = b.casters, s = slotOf(P.y); for (const m of b.inst) m.casters.visible = m.group.visible && Math.abs(m.slot - s) <= 1; sh.bulb(casters, G.uBulbPos.value, null, this.cam); }
    this.post.render(this.scene, this.cam);
  }
}
export const game = new Game();
addEventListener('unhandledrejection', (e) => { if (e.reason?.stop) e.preventDefault(); }); // iptal edilen sahne akışı
globalThis.__esik = game; game.debug = new URLSearchParams(location.search).has('debug');
game.boot().catch((e) => { console.error(e); game.ui.progress(0, 'Oyun yüklenemedi. Bağlantınızı denetleyip sayfayı yenileyin.'); });
