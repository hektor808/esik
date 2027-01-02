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
import { Lamps, LAMP_POWER } from './engine/lamps.js';
import { Scaler } from './engine/olcek.js';
import { Shadows } from './engine/shadow.js';
import { Live, SOCKET } from './engine/live.js';
import { Her } from './engine/her.js';
import { Hands } from './engine/hands.js';
import { ManShadow } from './engine/man.js';
import { Audio } from './audio/audio.js';
import { Story } from './story/story.js';
import { UI, store } from './ui.js';

const DEF = { vol: 0.9, sens: 1, bright: 1, quality: 'auto', sub: 1, bob: 1, cc: false, easy: false, vib: true, invert: false, ch: 1, done: 0 };
const Q = { low: { scale: 0.64, aa: 2, sh: 512, face: 256, bulbSh: false }, mid: { scale: 0.85, aa: 2, sh: 768, face: 384, bulbSh: true }, high: { scale: 1, aa: 4, sh: 1024, face: 512, bulbSh: true } };

class Game {
  constructor() { this.ui = new UI(); this.S = store.get(DEF); this.t = 0; this.state = 'load'; this.exp = 1; this.expT = 1; this.expK = 1; this.spots = []; this.fx = { fade: 1, fadeT: 1, fadeK: 2, cold: 0, blink: 0, peep: 0, cover: 0, day: 0, white: 0, bloom: 0.045, vig: 0.62 }; this.scaleK = 1; this.inv = {}; this.fov = 72; this.safe = false; this.view = { bag: 0, hand: 0, shoes: 0 }; this.moon = 1; this.bulbPow = 0; this.bulbT = 0; }

  async boot() {
    const ui = this.ui, cv = document.getElementById('view'); let n = 0; const total = 2 + TEX.color.length + TEX.data.length + ALL.length + 3, tick = () => ui.progress(Math.min(0.97, ++n / total)); document.fonts?.load?.('300 40px Jost', 'EŞIK'); document.fonts?.load?.('italic 20px Spectral', 'ışğ');
    let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: !!this.debug }); } catch { ui.fail('Bu oyun için WebGL 2 gerekiyor. Tarayıcınızda donanım hızlandırmayı açıp yeniden deneyin.'); return; }
    this.r = r; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.debug.checkShaderErrors = !!this.debug; if (this.debug) r.debug.onShaderError = (gl, p, v, f) => console.error('SHADER', gl.getShaderInfoLog(v), gl.getShaderInfoLog(f));
    // ekran kartı bağlantısı kopar (telefonda oyun arkaya alınınca olur): geri gelince bir kez kendiliğinden, olmazsa düğmeyle yeniden açılır
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.lost) return; this.lost = true; this.state = 'lost'; this.in?.unlock(); this.audio?.suspend(); document.body.classList.add('menu'); ui.on('pause', false); ui.on('opts', false); ui.fail('Ekran kartı bağlantısı koptu.' + (this.S.ch > 1 ? ' Kaldığınız zilden sürer.' : '')); });
    cv.addEventListener('webglcontextrestored', () => { let t = 0; try { t = +sessionStorage.getItem('esik.kopma') || 0; sessionStorage.setItem('esik.kopma', Date.now()); } catch { return; } const ac = () => { if (document.hidden) document.addEventListener('visibilitychange', ac, { once: true }); else location.reload(); }; if (Date.now() - t > 60000) ac(); });
    this.post = new Post(r); if (this.post.max < 0) { ui.fail('Bu aygıtın ekran kartı oyunu çizemiyor. Başka bir tarayıcı ya da aygıt deneyin.', false); return; }
    const b = this.b = new Building(r); this.audio = new Audio(this); this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(72, 1, 0.035, 60);
    this.post.samples = Q[this.S.quality === 'auto' ? (matchMedia('(pointer: coarse)').matches ? 'low' : 'high') : this.S.quality].aa; const prova = b.rehearse(this.post); await Promise.all([b.loadProps().then(tick), b.textures(tick), ...ALL.map((m) => b.lightmap(m).then(tick))]); this.sound = this.audio.fetch().catch(() => { this.audio.done = true; });
    await this.nap(); this.world = new World(b); this.world.prepare(); this.live = new Live(b); this.live.build(); tick(); await this.nap();
    this.in = new Input(cv); this.player = new Player(this.cam, this.world, this.in); this.lamps = new Lamps(b); this.shadows = new Shadows(r); this.her = new Her(this); this.hands = new Hands(this); this.man = new ManShadow(); this.scene.add(b.group, this.live.group); this.eyeU = lightUniforms(true); this.story = new Story(this); this.player.onStep = (f, st, run) => this.audio.step(f, st, run); this.applyAll(); this.hook(); tick();
    // ilk karelerde takılma olmasın: bütün malzemeleri ve kopyaları önden çiz
    const birak = await prova;
    for (const it of this.live.items) it.g.visible = true; const st = this.live.strip(0, 5, 1, 1); st.u.uI.value = 1; this.live.print(0, 5, 1, 0, true); for (const q of this.live.sun) q.visible = true; this.live.ray.visible = this.live.veil.visible = this.live.glow.visible = true; this.world.seeAll = true; for (const mode of ['loop', 'son', 'normal']) { this.world.use(mode); if (mode === 'loop') this.world.loop(2); else if (mode === 'son') this.world.last(); for (const m of b.inst) m.group.visible = true; await this.r.compileAsync?.(this.scene, this.cam).catch?.(() => {}); const fc = []; this.scene.traverse((o) => { if (o.isMesh && o.frustumCulled) { fc.push(o); o.frustumCulled = false; } }); this.post.size(64, 36); G.uBulbOn.value = 0; this.shadows.bulb(b.casters, new THREE.Vector3(0, 5, 1), null, this.cam); this.post.render(this.scene, this.cam); for (const o of fc) o.frustumCulled = true; await this.nap(); } this.live.dropStrip(st); this.live.clearPrints(); this.live.veil.visible = this.live.glow.visible = false; this.world.normal(); this.world.seeAll = false; for (const it of this.live.items) it.g.visible = false; tick();
    birak(); await document.fonts?.ready; this.resize(); ui.progress(1); this.title(); this.weigh(); this.last = performance.now(); requestAnimationFrame((t) => this.frame(t)); setTimeout(() => { if (!this.lost) ui.on('load', false); }, 250);
  }
  nap() { return new Promise((r) => setTimeout(r, 0)); }

  hook() {
    const ui = this.ui, i = this.in; addEventListener('resize', () => this.resize()); i.on.key = (c) => { if (c === 'Escape' || c === 'KeyP') this.esc(); else if ((c === 'Tab' || c === 'KeyQ') && this.state === 'play') ui.goal(undefined, 4); else if ((c === 'Enter' || c === 'Space') && this.state === 'title' && !ui.el('opts').classList.contains('on') && !document.activeElement?.closest?.('button,input')) this.enter(); };
    i.on.unlock = () => { if (this.state === 'play') this.pause(); }; i.on.blur = () => { if (this.state === 'play' && !this.debug) this.pause(); }; i.on.stick = (s) => ui.stick(s); document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play' && !this.debug) this.pause(); if (document.hidden) this.audio.suspend(); else if (this.state !== 'pause') this.audio.resume(); });
    const tu = ui.el('tuse'); tu.addEventListener('pointerdown', (e) => { e.preventDefault(); i.touchUse = true; i.last = 'touch'; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) tu.addEventListener(ev, () => { i.touchUse = false; }); ui.el('tmenu').onclick = () => this.pause(); ui.el('oback').onclick = () => { ui.on('opts', false); store.set(this.S); };
    ui.el('view').addEventListener('click', () => { if (this.state === 'title') this.enter(); else if (this.state === 'play') this.in.lock(); }); for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { if (this.state !== 'pause') this.audio.poke(); }, { capture: true, passive: true });
  }
  applyAll(k) {
    const S = this.S; this.in.sens = S.sens; this.in.invert = S.invert; this.in.vib = S.vib; this.player.bobK = S.bob; this.audio.volume(S.vol); document.documentElement.style.setProperty('--sub', S.sub);
    if (!k || k === 'quality') { const auto = this.in.isTouch ? 'low' : 'high'; this.q = { ...Q[S.quality === 'auto' ? auto : S.quality] }; this.scaleK = 1; this.scaler = new Scaler(this.in.isTouch ? 0.55 : 0.5); this.post.samples = this.q.aa; if (this.w) this.resize(true); }
  }
  resize(force) {
    const w = innerWidth || 16, h = innerHeight || 9, dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.min(1, Math.sqrt((this.in.isTouch ? 1.1e6 : 2.9e6) / (w * h * dpr * dpr))), s = this.fixedScale || dpr * cap * this.q.scale * this.scaleK; this.w = w; this.h = h; this.r.setPixelRatio(s); this.r.setSize(w, h, false); const W = Math.max(16, Math.floor(w * s)), Hh = Math.max(9, Math.floor(h * s)); this.post.size(W, Hh); this.live.px = Hh; this.cam.aspect = w / h; this.setFov(); if (this.state === 'title') this.aimTitle();
  }
  fovOf(f) { const a = this.w / this.h; return a < 1 ? Math.min(92, f * 1.18) : a > 2 ? f * 0.94 : f; }
  setFov() { this.cam.fov = this.fovOf(this.fov); this.cam.updateProjectionMatrix(); }

  // ---- durumlar
  title() {
    const ui = this.ui; this.state = 'title'; this.story.stop(); this.in.enabled = false; this.in.unlock(); document.body.classList.remove('playing'); ui.clearSubs(); ui.card(null); ui.prompt(''); ui.goal(''); this.resetScene(); this.world.normal(); this.player.set(0, D.H * 2, 1.2, 0, 0); this.fov = 52; this.setFov(); this.player.canMove = this.player.canLook = false; this.fx.fade = 1; this.fx.fadeT = 0; this.fx.fadeK = 0.9; ui.on('title', true); ui.on('dot', false); ui.on('touch', false); ui.on('pause', false); ui.on('credits', false); const D_ = this.S.done; ui.el('title').querySelector('.sub').textContent = D_ & 1 ? 'kırk birinci gün' : 'kırkıncı gece'; ui.el('title').classList.toggle('day', !!(D_ & 1)); if (D_ & 1) { G.uMoon.value.setRGB(0.80, 0.84, 0.86); this.moon = 0.95; this.fx.day = 0.15; } else if (D_ & 2) this.lamps.dead = true; this.aimTitle(); this.exp = D_ & 1 ? 1.7 : 5.2; this.audio.hush(); this.audio.scene('title');
    this.titleMenu();
  }
  titleMenu() {
    const ui = this.ui, S = this.S, m = []; if (S.ch > 1) { m.push([`Devam et: ${S.ch}. zil`, () => this.go(() => this.begin(S.ch)), true], ['Baştan başla', () => this.go(() => this.startFromTitle())]); } else m.push(['Başla', () => this.go(() => this.startFromTitle()), true]); if (S.done) m.push(['Ziller', () => ui.menu('menu', [['21.10', () => this.go(() => this.begin(1))], ['22.45', () => this.go(() => this.begin(2))], ['00.20', () => this.go(() => this.begin(3))], ['03.10', () => this.go(() => this.begin(4))], ['Son çıkış', () => this.go(() => this.begin(5))], ['Geri', () => this.titleMenu()]])]); m.push(['Ayarlar', () => this.options()]); if (document.fullscreenEnabled) m.push(['Tam ekran', () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); } catch { /* izin yok */ } }]); ui.menu('menu', m);
  }
  // neon, başlıktaki noktasız I'nın noktası olacak biçimde kamerayı çevir
  aimTitle() { // kamera dönmez, kayar: kapı pervazları dik kalsın
    const ui = this.ui, c = this.cam, d = ui.dotSpot(); ui.layoutTitle(); this.fov = this.w < this.h ? 60.5 : 52; this.setFov(); const f = Math.tan(c.fov * Math.PI / 360), z = 1.62, L = z - 0.045, R = 0.024 / (f * L) * this.h / 2, x = -(d.x / this.w * 2 - 1) * f * c.aspect * L, y = D.H * 2 + 1.14 - (1 - (d.top - d.fs * 0.052 - R) / this.h * 2) * f * L; this.titlePose = [x, y, z];
  }
  enter() { this.go(() => { if (this.S.ch > 1) this.begin(this.S.ch); else this.startFromTitle(); }); } // menüdeki ilk düğmenin yaptığı: kaldığı zilden
  // sesler başlıktan sonra da iner; oyuncu onlardan önce başlarsa yükleme çizgisi geri gelir
  go(f) { const ui = this.ui, A = this.audio; A.unlock(); this.in.lock(); if (A.done) return f(); if (this.held) return; this.held = true; ui.progress(A.part); A.onPart = (k) => ui.progress(k); ui.on('load', true); this.sound.then(() => { this.held = false; A.onPart = null; if (this.lost) return; ui.on('load', false); if (this.state === 'title') f(); }); }
  async startFromTitle() {
    if (this.state !== 'title') return; this.state = 'intro'; this.audio.unlock(); this.in.lock(); this.S.ch = 1; const ui = this.ui; document.activeElement?.blur?.(); document.body.classList.add('playing');
    this.audio.play('switch', { gain: 1 }); this.lamps.only = null; this.lamps.dead = false; this.lamps.press(99); ui.on('title', false); this.expK = 1; const gone = async (t) => { await this.story.raw(t); return this.state !== 'intro'; }; if (await gone(3.1)) return; this.lamps.off(); this.audio.play('relay', { gain: 0.9 }); if (await gone(1.3)) return; this.fx.fadeT = 1; this.fx.fadeK = 1.6; if (await gone(1.6)) return; this.begin(1, true);
  }
  begin(ch, intro = false) { const ui = this.ui; this.audio.unlock(); this.in.lock(); ui.on('title', false); ui.on('pause', false); ui.on('credits', false); this.state = 'play'; this.in.enabled = true; this.fov = 72; this.setFov(); document.body.classList.add('playing'); document.body.classList.remove('menu'); ui.on('touch', this.in.isTouch); this.S.ch = Math.max(1, ch); store.set(this.S); this.story.start(ch, intro); }
  treadY(x, y, z) { return treadY(x, y, z); }
  saveAll() { store.set(this.S); }
  save(ch) { if (ch > this.S.ch) { this.S.ch = ch; store.set(this.S); } }
  pause() { if (this.state !== 'play') return; const ui = this.ui; this.state = 'pause'; this.in.enabled = false; this.in.unlock(); this.audio.suspend(); document.body.classList.add('menu'); ui.on('touch', false); ui.on('pause', true); ui.menu('pmenu', [['Devam et', () => this.unpause(), true], ['Ayarlar', () => this.options()], ['Bu zili baştan al', () => { const c = this.S.ch; this.unpause(); this.story.start(c); }], ['Ana menü', () => { ui.on('pause', false); this.audio.resume(); this.title(); }]]); }
  unpause() { const ui = this.ui; if (this.state !== 'pause') return; ui.on('pause', false); ui.on('opts', false); document.body.classList.remove('menu'); this.state = 'play'; this.in.enabled = true; this.in.lock(); ui.on('touch', this.in.isTouch); this.audio.resume(); }
  options() { const ui = this.ui; ui.options(this.S, (k) => { this.applyAll(k); store.set(this.S); }, { buzz: this.in.last === 'pad' || (this.in.isTouch && !!navigator.vibrate) }); ui.on('opts', true); }
  // oyun koluyla menüde gezinme
  padMenu() {
    const q = this.in.menu; if (!q || !(q.move || q.side || q.ok || q.back)) return; const ui = this.ui, id = ['opts', 'pause', 'title'].find((i) => ui.el(i).classList.contains('on')); if (!id) return; const B = [...ui.el(id).querySelectorAll('button,input')].filter((e) => e.offsetParent), a = document.activeElement, i = B.indexOf(a);
    if (q.back) { if (id !== 'title') this.esc(); return; } if (q.side && a?.type === 'range') { a.value = +a.value + q.side * (a.max - a.min) / 12; a.oninput(); return; } const mv = q.move || q.side; if (mv) B[(Math.max(i, mv > 0 ? -1 : 0) + mv + B.length) % B.length]?.focus({ focusVisible: true }); else if (q.ok) (i >= 0 ? a : B[0])?.click();
  }
  esc() { if (this.ui.el('opts').classList.contains('on')) { this.ui.on('opts', false); store.set(this.S); } else if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.unpause(); }

  resetScene() {
    this.spots.length = 0; this.lamps.reset(); this.lamps.broken.clear(); this.her.off(); this.her.onCatch = this.her.onPass = this.her.onStep = this.her.onBlock = null; this.inv = {}; this.view = { bag: 0, hand: 0, shoes: 0 }; for (const k of ['bag', 'hand', 'shoes']) this.view[k + 'N'] = 0; const L = this.live; L.hide(...L.items); L.page(this.S.ch); for (const m of L.nineM) m.visible = false; for (const s of [...L.strips]) L.dropStrip(s); L.clearPrints(); L.glow.visible = L.veil.visible = false; L.sunK = 0; this.world.extra.length = 0; this.safe = false; this.bulbPow = this.bulbT = 0; G.uBulbOn.value = 0; G.uDawn.value = 0; this.moon = 1; const b = this.b; b.room = { bulb: 1, fire: 1 }; b.flat = { bulb: 0, sun: 0 }; b.day = b.door9 = 0; b.spill = 0; Object.assign(this.fx, { cold: 0, blink: 0, peep: 0, cover: 0, day: 0, white: 0 }); const p = this.player; p.h = 1.62; p.stand = 0; p.canMove = p.canLook = true; p.slow = 1; p.tw = null; p.roll = p.lean = 0; this.expBias = 1; this.fov = 72; this.setFov(); this.world.showFlat = false; this.brown = 1; this.reach = this.twist = 0; this.hands.reset(); this.expK = 1; G.uMoon.value.setRGB(0.10, 0.17, 0.30); this.roomOn = true; this.fireK = 1; this.man.on = true; this.tail = null;
    for (const m of this.world.sets.normal.inst) for (const k in m.parts) { const q = m.parts[k]; q.visible = true; if (/^z\d$/.test(k)) q.rotation.set(0, 0, -1.5); else if (k === 'kapak') q.rotation.set(0, 0, 0); } this.flaps = {}; L.hang(L.bulbK, SOCKET.K, 0.05, -1, -2.25); L.bulbK.on(1); this.setSheet(0);
  }
  setSheet(u) { // örtünün inişi: 0 altında biri oturuyor, 1 boş koltuk
    const P = PROPS.sheet_chair, part = this.sheetPart ||= this.world.sets.normal.inst.find((i) => i.name === 'N9').parts.ortu, fr = P.frames, n = fr.length, a = Math.min(1, Math.max(0, u)) * (n - 1), i = Math.floor(a), j = Math.min(n - 1, i + 1), k = a - i; if (this.sheetU === u) return; this.sheetU = u;
    const { r, s, t } = part.def.xf, g = part.inner.children[0].geometry, src = g.userData.src, po = g.attributes.position, no = g.attributes.normal, A = fr[i], B = fr[j], q = [0, 0, 0], R = (v, o, d, sc, tr) => { for (let c = 0; c < 3; c++) o[d + c] = (r[c * 3] * v[0] + r[c * 3 + 1] * v[1] + r[c * 3 + 2] * v[2]) * sc + (tr ? tr[c] : 0); };
    for (let v = 0; v < src.length; v++) { const e = src[v] * 3; for (let c = 0; c < 3; c++) q[c] = A.pos[e + c] + (B.pos[e + c] - A.pos[e + c]) * k; R(q, po.array, v * 3, s, t); for (let c = 0; c < 3; c++) q[c] = A.nrm[e + c] + (B.nrm[e + c] - A.nrm[e + c]) * k; R(q, no.array, v * 3, 1, null); } po.needsUpdate = no.needsUpdate = true;
    const w = a / (n - 1); g.userData.vl.forEach(([x, y], k) => { const at = g.attributes['aV' + k], o = at.array; for (let i = 0; i < o.length; i++) o[i] = x[i] + (y[i] - x[i]) * w; at.needsUpdate = true; });
  }

  // ---- kare
  frame(now) {
    requestAnimationFrame((t) => this.frame(t)); if (this.manual || this.lost) return; const raw = (now - this.last) / 1000; this.last = now; if (document.hidden) return; const dt = Math.min(0.05, Math.max(0.001, raw)); this.fr = (this.fr || 0) + raw; this.fn = (this.fn || 0) + 1; if (this.fr > 0.8) { this.ui.stat(this.post.w, this.post.h, this.fn / this.fr); this.fr = this.fn = 0; } this.perf(raw); this.step(dt); this.draw();
  }
  perf(dt) { // kare süresine göre çözünürlük (engine/olcek.js)
    if (this.S.quality !== 'auto' || this.fixedScale || this.state === 'pause') return; const s = this.scaler.push(dt); if (s !== null) this.rescale(s);
  }
  rescale(s) { this.scaleK = s; this.post.samples = s < 0.75 ? Math.min(2, this.q.aa) : this.q.aa; this.resize(); }
  weigh() { // açılışta ekran kartını tart: ilk kareden doğru çözünürlükle başlasın
    if (this.S.quality !== 'auto' || this.fixedScale) return; const gl = this.r.getContext(), px = new Uint8Array(4), one = () => { this.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }; this.step(1 / 60); one(); const t = performance.now(); let n = 0; do { one(); n++; } while (n < 10 && performance.now() - t < 200); const ms = (performance.now() - t) / n;
    if (ms > 11.5) { const s = Math.max(this.scaler.lo, Math.min(1, Math.sqrt(11.5 / ms))); this.scaler.s = s; this.rescale(s); } // oyunun en ağır bakışı başlıktan üçte bir pahalı
  }
  step(dt) {
    if (this.state === 'pause') { this.in.poll(dt); this.padMenu(); this.in.end(); return; } if (this.state === 'title') this.padMenu(); this.t += dt; const t = this.t, P = this.player, b = this.b, fx = this.fx; G.uTime.value = t; this.in.poll(dt); this.story.update(dt); 
    P.update(dt, t); if (this.state === 'title' || this.state === 'intro') { this.cam.position.set(...this.titlePose); this.cam.rotation.set(0, 0, 0); this.cam.updateMatrixWorld(true); } this.world.update(dt, P, this.audio); const s = slotOf(P.y); this.her.update(dt, t); this.man.update(dt, P, this.her); this.lamps.update(dt, s, this.world.mode === 'loop');
    // oda ışıkları
    const fl = 0.86 + 0.09 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.05 * Math.sin(t * 17.7) * Math.sin(t * 11.3); this.roomLv = damp(this.roomLv ?? 1, this.roomOn ? 1 : 0, this.roomOn ? 14 : 9, dt); b.room.bulb = this.roomLv * (1 + 0.01 * Math.sin(t * 57) + 0.015 * Math.sin(t * 2.9) * Math.sin(t * 4.7)) * (this.brown ?? 1); this.fireLv = damp(this.fireLv ?? 1, this.fireK, 0.8, dt); b.room.fire = fl * this.fireLv; this.live.bulbK.on(b.room.bulb); b.moon = this.moon; const rd = this.world.roomDoor; b.spill = rd && rd.slot === -1 ? Math.min(1, Math.max(0, (rd.a - 0.02) / 1.4)) ** 0.8 : 0; b.update(); 
    this.hands.update(dt, t); this.live.update(dt, t, this.cam, P); this.expose(dt); this.pick(dt);
    fx.fade += (fx.fadeT - fx.fade) * (1 - Math.exp(-dt * fx.fadeK * 2.2)); if (Math.abs(fx.fade - fx.fadeT) < 0.004) fx.fade = fx.fadeT; this.audio.update(dt, this.cam, P); this.ui.update(dt, this.state === 'play' && P.canMove && !this.noPick && !this.story.talking && !this.her.on); if (this.in.isTouch) { this.ui.on('touch', this.state === 'play' && fx.fade < 0.9); this.ui.el('touch').classList.toggle('sus', !!this.noPick && !P.canMove && !P.canLook && !this.story.reading); } this.in.end();
  }
  // göz uyumu: bulunduğun yerin ışığından
  expose(dt) {
    const P = this.player, u = this.eyeU, c = this.cam.position; this.b.light(u, c.x, c.y - 0.25, c.z); let L = 0, M = 0; for (let d = 0; d < 6; d++) { const a = u.uPr0.value[d], e = u.uPr1.value[d]; L += a.x * u.uI0.value.x + a.y * u.uI0.value.y * (u.uT1.value.b < 0.5 ? 0.35 : 1) + a.z * u.uI0.value.z + e.x * u.uI1.value.x + e.y * u.uI1.value.y; M += e.z * u.uI1.value.z; }
    const E = L / 6 * LAMP_POWER * 0.70 + M / 6 * 0.17 + this.bulbPow * 0.075 + 1e-4; this.E = E; const tg = Math.min(5.4, Math.max(0.82, Math.pow(0.55 / E, 0.45))); this.expT = tg; const k = tg > this.exp ? 0.42 : 3.2; this.exp += (tg - this.exp) * (1 - Math.exp(-dt * k * (this.expK || 1))); const dark = Math.min(1, Math.max(0, (this.exp - 2.2) / 2.8)); const f = this.post.fin.uniforms, fx = this.fx;
    f.uExp.value = this.exp * this.S.bright * (this.expBias || 1); f.uGamma.value = 1.15 - 0.05 * dark - 0.15 * fx.day; f.uTime.value = this.t; f.uBloom.value = fx.bloom; f.uHal.value = 0.05; f.uGrain.value = (0.72 + 0.25 * dark) * (1 - 0.4 * fx.day); f.uVig.value = (fx.vig + 0.1 * dark) * (1 - 0.55 * fx.day) + this.her.near * 0.10; f.uCold.value = Math.min(1, dark * 0.10 + fx.cold + this.her.near * 0.28); f.uFade.value = fx.fade; f.uWhite.value = fx.white; f.uBlink.value = fx.blink; f.uPeep.value = fx.peep; f.uCover.value = fx.cover; f.uSat.value = 1.20; f.uCA.value = 0.010 + this.her.near * 0.02;
  }
  // bakılan şey
  pick(dt) {
    const i = this.in, ui = this.ui, P = this.player; if (this.state !== 'play' || this.noPick || P.tw) { ui.prompt(''); ui.on('dot', false); this.hold = 0; return; } const c = this.cam.position, d = P.dir(this.pd ||= new THREE.Vector3()); let best = null, bs = 0.0;
    for (const s of this.spots) { if (s.off || (s.cond && !s.cond())) continue; const x = s.x - c.x, y = s.y - c.y, z = s.z - c.z, l = Math.hypot(x, y, z) || 1; if (l > (s.r || 1.7)) continue; const a = Math.acos(Math.min(1, (x * d.x + y * d.y + z * d.z) / l)), lim = Math.atan2(s.size || 0.16, l) + 0.13; if (a > lim && !s.any) continue; const w = (1 - a / (lim * 1.05)) * (s.w || 1) + 0.01 + (s.any ? 0 : 0.02); if (w > bs) { bs = w; best = s; } }
    const lock = this.holding; if (lock && !lock.off && i.use && (!lock.cond || lock.cond())) best = lock; if (best !== this.cur) { this.hold = 0; this.cur = best; this.holding = null; }
    if (best) { const hold = best.hold || 0, lb = typeof best.label === 'function' ? best.label() : best.label; if (hold) { if (i.useEdge || (best.any && i.use)) this.holding = best; const act = this.holding === best && i.use; if (act) { this.hold += dt / hold; best.tick?.(Math.min(1, this.hold), dt); if (this.hold >= 1) { this.hold = 0; this.holding = null; best.act(); } } else { if (this.holding === best && best.tap && this.hold * hold < 0.24) best.tap(); if (this.hold > 0 && !best.keep) this.hold = Math.max(0, this.hold - dt * 1.2); this.holding = null; best.rest?.(dt); } } else if (i.useEdge) best.act(); ui.prompt(best.off ? '' : lb, { hold: hold ? Math.min(1, this.hold) : 0, key: i.last === 'pad' ? 'A' : i.last === 'touch' || i.isTouch ? '•' : i.names.KeyE }); } else { this.hold = 0; ui.prompt(''); }
    ui.on('dot', !!best || (!i.isTouch && P.canMove && this.fx.fade < 0.5 && this.fx.white < 0.5)); // denetim oyuncuda değilken ve karanlıkta nokta görünmez
  }
  draw() {
    const P = this.player, r = this.r, b = this.b, sh = this.shadows; r.info.reset(); b.syncCasters?.(); if (this.fx.fade >= 0.999 && this.fx.fadeT >= 1) { this.post.fin.uniforms.uFade.value = 1; }
    const lamps = []; for (const m of b.inst) { if (!m.group.visible || m.partial) continue; if (m.name === 'K') { lamps.push({ x: m.u.uLP.value[0].x, y: m.u.uLP.value[0].y, z: m.u.uLP.value[0].z, I: P.z < -0.2 ? b.room.bulb : 0 }); } else if (m.name === 'N9') lamps.push({ x: m.u.uLP.value[0].x, y: m.u.uLP.value[0].y, z: m.u.uLP.value[0].z, I: P.z < -0.2 ? b.flat.bulb : 0 }); else if (P.z > -0.2 || m.name === 'G') { const u = m.u.uLP.value; lamps.push({ x: u[0].x, y: u[0].y, z: u[0].z, I: b.A[m.slot] ?? 0 }, { x: u[1].x, y: u[1].y, z: u[1].z, I: b.B[m.slot] ?? 0 }); if (m.name === 'G') lamps.push({ x: u[4].x, y: u[4].y, z: u[4].z, I: b.A[0] ?? 0 }); } }
    sh.dt = Math.min(0.1, Math.max(0, this.t - (this.drawT ?? 0))); this.drawT = this.t; const H = this.her, W = this.live.handW.g;
    if (W.visible && this.live.book.visible) { const C = this.live.penCast; W.updateWorldMatrix(true, false); C.matrix.copy(W.matrixWorld); C.matrixWorldNeedsUpdate = true; sh.cast(0, C, (this.hc ||= new THREE.Vector3()).set(0.07, 0.03, 0.10).applyMatrix4(W.matrixWorld), 0.17, lamps, 1); sh.off(1); } else if (H.on && H.cast.visible) { const l0 = sh.cast(0, H.cast, H.center, 0.95, lamps, H.alpha); sh.cast(1, H.cast, H.center, 0.95, lamps, H.alpha, l0 || { x: NaN }); } else { sh.off(0); sh.off(1); }
    if (this.man.on && !P.stand) sh.cast(2, this.man.group, this.man.center(P), 1.02, lamps, 0.92); else sh.off(2);
    if (G.uBulbOn.value > 0.002 && this.q.bulbSh) { const casters = b.casters, s = slotOf(P.y); for (const m of b.inst) m.casters.visible = m.group.visible && Math.abs(m.slot - s) <= 1; sh.bulb(casters, G.uBulbPos.value, null, this.cam); }
    this.post.render(this.scene, this.cam);
  }
}
export const game = new Game();
addEventListener('unhandledrejection', (e) => { if (e.reason?.stop) e.preventDefault(); }); // iptal edilen sahne akışı
globalThis.__esik = game; game.debug = new URLSearchParams(location.search).has('debug');
game.boot().catch((e) => { console.error(e); game.ui.fail('Oyun yüklenemedi. Bağlantınızı denetleyin.'); });
