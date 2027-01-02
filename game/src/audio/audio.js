// Ses motoru. Her mekânın kendi yankısı var; konumlar HRTF ile, katlar ve kapılar perdeyle duyulur.
import * as D from '../world/dims.js';
import { ROOM, FLAT } from '../world/rooms.js';
import { asset } from '../render/building.js';
import { LINES } from '../story/lines.js';
import { BANK, LOOPS, MUSIC, MLOOP, IRS, CC, FEEL } from './bank.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), KY = -D.H;
// Uzun parçalar çözülünce 140 MB tutuyor; sıkıştırılmış beklerler, sahnesi yaklaşınca açılır, geçince bırakılırlar
const LONG = ['theme', 'climb', 'dawn', 'esik', 'day', 'crowd'], SON = ['dawn', 'day', 'crowd', 'esik'], HOLD = { title: ['theme'], climb: ['climb', 'dawn'], flat: ['climb', 'dawn'], lit: SON, dawn: SON, morning: SON, friday: ['day', 'crowd', 'esik'] };
export class Audio {
  constructor(g) { this.g = g; this.buf = {}; this.raw = {}; this.opening = {}; this.held = []; this.late = null; this.ok = this.done = false; this.part = 0; this.vol = 0.9; this.live = new Set(); this.loops = {}; this.last = {}; this.sc = 'title'; this.dk = 1; this.timerOn = false; this.timerK = 1; this.mus = null; this.rad = { mode: 'off', g: 0 }; this.zoneL = 'S'; }

  // ---- yükleme: bağlam askıda kurulur, ilk tıklamada açılır. Görsellerin ardından iner; başlık bunları beklemez (part: inen pay, done: hazır)
  async fetch() {
    try { const C = globalThis.AudioContext || globalThis.webkitAudioContext; this.ctx = new C({ latencyHint: 'interactive' }); } catch { this.done = true; return; }
    this.pay = this.lag().catch(() => 0); const names = [...IRS, ...Object.keys(LOOPS), ...Object.keys(MUSIC), ...Object.keys(LINES).map((k) => 'v_' + k)]; for (const k in BANK) for (let i = 0; i < BANK[k][0]; i++) names.push(k + (i ? i + 1 : ''));
    let i = 0, k = 0, all = names.length; const one = async () => { while (i < names.length) { const n = names[i++]; try { const b = (this.buf[n] = await this.decode(await asset('audio/' + n + '.mp3', 'buffer'))); if (!LOOPS[n] && !MUSIC[n] && !IRS.includes(n)) this.lead(b); } catch (e) { if (this.g.debug) console.warn('ses yok', n); } this.part = ++k / all; this.onPart?.(Math.min(1, this.part)); } };
    // uzun parçalar ve son bölümlerin sözleri başlıkta beklenmez, arkadan gelir
    const late = Object.keys(LINES).filter((k) => /^[rcw]/.test(k)).map((k) => 'v_' + k); for (const n of [...late, ...LONG]) names.splice(names.indexOf(n), 1); all = names.length; await Promise.all([one(), one(), one(), one(), one(), one()]); this.graph(); if (this.open) this.volume(this.vol); this.done = true; this.scene(this.sc); names.push(...late); (async () => { await Promise.all([one(), one()]); for (const n of LONG) await this.file(n).catch(() => {}); })();
  }
  file(n) { return (this.raw[n] ||= asset('audio/' + n + '.mp3', 'buffer').catch((e) => { delete this.raw[n]; throw e; })); }
  async need(n) { if (this.buf[n] || this.opening[n]) return; this.opening[n] = true; try { const b = await this.decode((await this.file(n)).slice(0)); if (this.held.includes(n)) this.buf[n] = b; } catch { if (this.g.debug) console.warn('ses yok', n); } finally { delete this.opening[n]; } }
  hold(list) { // listedekiler açık dursun, ötekiler bırakılsın
    this.held = list; for (const n of LONG) { if (list.includes(n)) { this.need(n); continue; } delete this.buf[n]; const L = this.loops[n], T = this.ctx.currentTime; if (L) { delete this.loops[n]; L.g.gain.cancelScheduledValues(0); L.g.gain.setTargetAtTime(0, T, 0.5); L.s.stop(T + 3); } }
  }
  lead(b) { // baştaki sessizlik: kimi tarayıcı mp3 kodlayıcısının payını da ekler, basılan düğme geç duyulur
    const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * 0.3 | 0); let p = 0, i = 0; for (let k = 0; k < x.length; k += 3) p = Math.max(p, Math.abs(x[k])); while (i < n && Math.abs(x[i]) < p * 0.004) i++; b.t0 = i < n ? Math.max(0, i / b.sampleRate - 0.001) : 0; }
  raw_(ab) { return new Promise((res, rej) => { const p = this.ctx.decodeAudioData(ab, res, rej); p?.catch?.(rej); }); }
  // mp3 kodlayıcısı başa 1105 örneklik pay ekler; WebKit bunu ayıklamaz, her ses 25 ms kayar ve döngüler ek yerinde çıtlar. Vuruşu sıfırda olan bir sesle bir kez ölçülür
  async lag() { const b = await this.raw_(await asset('audio/latch.mp3', 'buffer')), x = b.getChannelData(0); let p = 0, i = 0; for (const v of x) p = Math.max(p, Math.abs(v)); while (i < x.length && Math.abs(x[i]) < p * 0.06) i++; const s = i / b.sampleRate - 0.00011; return s > 0.004 && s < 0.09 ? s : 0; }
  async decode(ab) { const b = await this.raw_(ab), s = await this.pay, n = Math.round(s * b.sampleRate); if (n > 0 && n < b.length) for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); x.copyWithin(0, n); x.fill(0, x.length - n); } return b; }

  graph() {
    const c = this.ctx, G = (v = 1, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }, F = (f, to, type = 'lowpass', q = 0.6) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
    this.master = G(0); const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 9; lim.ratio.value = 7; lim.attack.value = 0.004; lim.release.value = 0.22; const hp = F(28, lim, 'highpass'); this.master.connect(hp); lim.connect(c.destination); this.lim = lim; // 28 Hz altı: duyulmayan titreşim hoparlörü yormasın
    this.world = G(1, this.master); this.direct = G(1, this.master); this.musicBus = G(1, this.master);
    // bölge: kuru + yankı -> perde -> dünya
    const zone = (ir, wet) => { const out = G(1, this.world), lp2 = F(20000, out), lp = F(20000, lp2), dry = G(1, lp), send = G(wet), cv = c.createConvolver(); if (this.buf[ir]) { cv.normalize = false; cv.buffer = this.norm(this.buf[ir]); } const wl = G(1, lp); if (this.buf[ir]) { send.connect(cv); cv.connect(wl); } return { dry, send, wl, lp, lp2, out }; };
    this.Z = { S: zone('ir_stair', 1), K: zone('ir_room', 1), N: zone('ir_flat', 1) };
    this.ok = true; this.loop('wind', 'direct', 0); this.loop('tone', 'direct', 0); this.loop('neon', 'S', 0, [0, 0, 0]); this.loop('ticks', 'S', 0, [0, 0, 0]); this.loop('stove', 'K', 0, [ROOM.stove[0], KY + 0.5, ROOM.stove[2]]); this.loop('hiss', 'K', 0, [1.62, KY + 0.9, -2.94]); this.loop('drone', 'direct', 0); this.loop('whistle', 'S', 0, [0, 0, D.ZD]); this.loop('tv', 'S', 0, [0, 0, -1.6], true);
  }
  norm(b0) { // baştaki sessizliği at, enerjiyi bire getir
    const a = b0.getChannelData(0); let i0 = 0, mx = 0; for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i])); while (i0 < a.length && Math.abs(a[i0]) < mx * 0.02) i0++; i0 = Math.max(0, i0 - 20); const b = this.ctx.createBuffer(b0.numberOfChannels, b0.length - i0, b0.sampleRate); for (let ch = 0; ch < b.numberOfChannels; ch++) b.copyToChannel(b0.getChannelData(ch).subarray(i0), ch);
    let e = 0; for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) e += d[i] * d[i]; } const k = 1 / Math.sqrt(e / b.numberOfChannels || 1); for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; } return b; }

  unlock() { if (!this.ctx) return; this.ctx.resume?.().catch?.(() => {}); this.open = true; this.volume(this.vol); }
  suspend() { this.ctx?.suspend?.().catch?.(() => {}); }
  resume() { if (this.open) this.ctx?.resume?.().catch?.(() => {}); }
  poke() { if (this.ctx && this.ctx.state !== 'running') this.unlock(); } // ilk dokunuşta açılır; iPhone'da araya arama girip sesi kestiyse sonraki dokunuşta geri gelir
  volume(v) { this.vol = v; if (this.ok) this.master.gain.setTargetAtTime(Math.pow(v, 1.6) * 1.6, this.ctx.currentTime, 0.05); }

  // ---- kaynaklar
  panner(x, y, z, ref = 1, roll = 0.85) { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 60; this.move(p, x, y, z); return p; }
  move(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  loop(name, zone, gain, pos, door = false) {
    const b = this.buf[name]; if (!b) return null; const c = this.ctx, s = c.createBufferSource(); s.buffer = b; s.loop = true; const [a, e] = LOOPS[name] || [0, b.duration]; s.loopStart = a; s.loopEnd = Math.min(e, b.duration - 0.05); const g = c.createGain(); g.gain.value = gain; if (door) { const F = (type, f, db) => { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; q.Q.value = 0.5; q.gain.value = db; return q; }, a = F('highshelf', 1500, -11), b = F('lowpass', 3200, 0); s.connect(a); a.connect(b); b.connect(g); } else s.connect(g); const L = { s, g, pos, t: gain };
    if (pos) { L.p = this.panner(...pos); g.connect(L.p); L.p.connect(this.Z[zone].dry); L.w = c.createGain(); L.w.gain.value = 0.25; g.connect(L.w); L.w.connect(this.Z[zone].send); } else g.connect(this.world); s.start(0, a + Math.random() * (s.loopEnd - a) * 0.9); return (this.loops[name] = L);
  }
  zoneOf(x, y, z) { const k = Math.floor((y + 0.05) / D.H); if (z > -0.13) return 'S'; if (k === (this.g.world?.K?.slot ?? -1)) return 'K'; if (k === 5) return 'N'; return k === 0 ? 'S' : 'D'; }
  pickBuf(id) { const n = BANK[id]?.[0] || 1; if (n === 1) return this.buf[id]; let i = Math.floor(Math.random() * n); if (i === this.last[id]) i = (i + 1) % n; this.last[id] = i; return this.buf[id + (i ? i + 1 : '')] || this.buf[id]; }
  // tek atımlık ses; konum yoksa başın içinde
  play(id, o = {}) {
    if (CC[id] && o.x !== undefined && this.g.S.cc) this.caption(CC[id], o); if (FEEL[id]) { const P = this.g.player, d = o.x === undefined ? 0 : Math.hypot(o.x - P.x, (o.y - P.y - 1) * 1.5, o.z - P.z); this.g.in?.buzz(FEEL[id][0] * (o.her ? Math.max(0, 1 - d / 6.5) : 1 / (1 + d * d * 0.05)), FEEL[id][1]); } if (!this.ok) return 0; const b = o.buf || this.pickBuf(id); if (!b) return 0; const c = this.ctx, s = c.createBufferSource(); s.buffer = b; const rate = (o.rate || 1) * (o.buf ? 1 : 0.985 + Math.random() * 0.03); s.playbackRate.value = rate; const g = c.createGain(), base = o.buf ? 1 : BANK[id]?.[1] ?? 0.6, H = o.her || id === 'bare'; g.gain.value = (o.gain ?? 1) * base * (H && o.x !== undefined ? 1.75 : 1); s.connect(g); const nodes = [s, g];
    if (o.x === undefined) { g.connect(this.direct); const r = c.createGain(); r.gain.value = o.wet ?? 0.10; g.connect(r); r.connect(this.Z[this.zoneL].send); nodes.push(r); }
    else {
      const P = this.L || { x: 0, y: 0, z: 0 }, zn = this.zoneOf(o.x, o.y, o.z), door = o.door ? (o.door < 1 ? 0.5 : 1) : zn === 'D' ? 1 : 0, Z = this.Z[door || zn === 'D' ? (this.zoneL === 'K' && o.y < KY + 2.8 ? 'S' : 'S') : zn], df = Math.abs(o.y - P.y) / D.H, d = Math.hypot(o.x - P.x, o.y - P.y, o.z - P.z); let src = g;
      const F = (f, q = 0.5, type = 'lowpass', db = 0) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; src.connect(n); src = n; nodes.push(n); };
      if (door === 1) { F(1900, 0.5, 'highshelf', -7.5); F(6500, 0.5); } else if (door) F(2600, 0.5, 'highshelf', -6); // kapı: tizler boğulur, aralıktan biraz sızar
      if (Z === this.Z.S && df > 0.6) F(clamp(15000 / (1 + (df - 0.6) * 1.5), 1500, 15000)); if (o.far) { F(1500); }
      const p = this.panner(o.x, o.y, o.z, o.loud ? 2.2 : o.her ? 1.5 : 1.15, o.far ? 0.35 : 0.9); src.connect(p); const dg = c.createGain(); dg.gain.value = o.far ? 0.8 : 1 / (1 + Math.max(0, df - 0.5) * 0.55); p.connect(dg); dg.connect(Z.dry); const w = c.createGain(); w.gain.value = (Z === this.Z.S ? 0.42 : Z === this.Z.N ? 0.30 : 0.26) * (door === 1 ? 0.55 : 1) * (o.far ? 0.5 : 1) * (H ? 0.28 + 0.44 * clamp((d - 1) / 7, 0, 1) : 1) / (1 + d * 0.085); /* onun sesi: yakınken kuru ve yerinde, uzaktayken merdivenin yankısında. Kulakla bulunsun */ src.connect(w); w.connect(Z.send); nodes.push(p, dg, w);
    }
    const t = c.currentTime + (o.delay || 0); s.start(t, (b.t0 || 0) + (o.buf ? 0 : BANK[id]?.[2] || 0)); const e = { s, nodes, tag: o.tag }; this.live.add(e); s.onended = () => { this.live.delete(e); for (const n of nodes) try { n.disconnect(); } catch { /* kapanmış */ } }; return b.duration / rate;
  }
  // sesin adı ve geldiği yer: yukarıda/aşağıda, sağda/solda/arkada
  caption(t, o) { const P = this.g.player, dy = o.y - P.y - 0.9, a = Math.atan2(-(o.x - P.x), -(o.z - P.z)) - P.yaw, q = Math.atan2(Math.sin(a), Math.cos(a)), d = Math.hypot(o.x - P.x, o.z - P.z); if (/^(otomatik|kapının)/.test(t)) { this.g.ui.cc(t); return; } const v = dy > 1.5 ? 'yukarıda' : dy < -1.9 ? 'aşağıda' : '', h = v || d < 0.9 ? '' : Math.abs(q) < 0.6 ? 'önünde' : Math.abs(q) > 2.3 ? 'arkanda' : q > 0 ? 'solda' : 'sağda', yer = v || h; this.g.ui.cc(yer ? t + ', ' + yer : t); }
  voice(id, at, o = {}) { const b = this.buf['v_' + id], est = 0.9 + (LINES[id]?.t.length || 20) * 0.062; if (!b || !this.ok) return est; this.play(id, { ...o, ...(at || {}), buf: b, gain: (o.gain ?? 1) * (o.radio ? 0.42 : o.door === 1 ? 0.60 : 0.38), tag: 'voice' }); { const m = this.musicBus.gain, T = this.ctx.currentTime; m.cancelScheduledValues(T); m.setTargetAtTime(0.42, T, 0.18); m.setTargetAtTime(1, T + b.duration + 0.2, 0.7); } // söz gelince müzik çekilir
    return Math.max(b.duration, this.ctx.state === 'running' ? 0 : est); }

  // ---- otomatik ve röle
  timer(on, k = 1) { this.timerOn = on; this.timerK = k; }
  swAt() { const P = this.g.player, n = this.g.world.stair.get(P.slot)?.name, s = D.SWITCHES[n] || D.SWITCHES.T; return { x: s.p[0], y: P.slot * D.H + 1.14, z: s.p[2] + 0.03 }; }
  relay() { this.play('relay', { ...this.swAt(), gain: 1 }); }
  step(foot, stairs, run) { const P = this.g.player, k = P.slot, w = this.g.world; let id = 'stone'; if (w.inK || this.socks) id = 'rug'; else if (w.inN) id = 'wood'; this.play(id, { x: P.x + foot * 0.06, y: P.y + 0.04, z: P.z, gain: (run ? 1.35 : 1) * (stairs ? 1.1 : 1) * (0.85 + Math.random() * 0.3), rate: 0.95 + Math.random() * 0.1 }); }

  // ---- radyo, müzik, sahne
  radio(mode, g = 0.5) { const R = this.rad; if (mode === 'music') { R.g = g; if (R.mode !== 'music') { this.stopMusic('radio', 0.1); this.music('radio', { at: [1.62, KY + 0.9, -2.94], zone: 'K', gain: 1, loop: true }); } } else { if (R.mode === 'music') this.stopMusic('radio', 0.25); R.g = mode === 'off' ? 0 : g; if (mode !== 'off' || R.mode !== 'off') this.play('switch', { x: 1.6, y: KY + 0.85, z: -2.94, gain: 0.3, rate: 1.5 }); } R.mode = mode; }
  music(name, { gain = 1, at, zone = 'K', loop = false, fade = 0.05 } = {}) { if (!this.ok) return; if (!this.buf[name]) { if (LONG.includes(name)) this.late = [name, { gain, at, zone, loop, fade }]; return; } const c = this.ctx, s = c.createBufferSource(); s.buffer = this.buf[name]; s.loop = loop; if (loop) [s.loopStart, s.loopEnd] = MLOOP[name]; const g = c.createGain(); g.gain.value = 0; s.connect(g); const m = { s, g, name, k: gain * MUSIC[name] }; if (at) { const p = this.panner(...at, 1.1, 0.9); g.connect(p); p.connect(this.Z[zone].dry); const w = c.createGain(); w.gain.value = 0.16; g.connect(w); w.connect(this.Z[zone].send); } else g.connect(this.musicBus); g.gain.setTargetAtTime(m.k, c.currentTime, fade); s.start(0, loop ? MLOOP[name][0] : 0); (this.tracks ||= {})[name] = m; s.onended = () => { if (this.tracks[name] === m) delete this.tracks[name]; }; }
  stopMusic(name, t = 1.5) { const m = this.tracks?.[name]; if (!m) return; delete this.tracks[name]; m.g.gain.cancelScheduledValues(0); m.g.gain.setTargetAtTime(0, this.ctx.currentTime, t / 3); m.s.stop(this.ctx.currentTime + t * 1.6); }
  scene(n) { this.sc = n; if (!this.ok) return; const ch = this.g.story?.ch || 0; this.late = null; this.hold(n === 'flat' && ch < 5 ? [] : HOLD[n] || (ch > 3 ? ['climb'] : [])); const M = { title: 'theme', climb: 'climb', dawn: 'dawn' }[n], keep = { climb: ['flat'], dawn: ['morning'] }; for (const t of ['theme', 'climb', 'dawn']) if (t !== M && this.tracks?.[t] && !(keep[t]?.includes(n))) this.stopMusic(t, n === 'lit' ? 5 : 2.2); if (n === 'title') this.stopMusic('esik', 2.5); this.want = M && !this.buf[M] ? M : null; if (M && !this.tracks?.[M]) this.music(M, { loop: M !== 'dawn', fade: M === 'dawn' ? 2.2 : 0.6 }); }
  swell(k = 1) { this.play('swell', { gain: k, wet: 0 }); }
  duck(v, t = 0.5) { this.dk = v; this.dkT = t; if (this.ok) this.world.gain.setTargetAtTime(v, this.ctx.currentTime, t / 2); }
  // menüye dönünce ya da bölüm değişince: süren söz ve sesler kısa bir sönüşle kesilir, radyo ve televizyon susar
  hush() {
    const radyo = this.rad.mode === 'music'; this.timer(false); this.tv = this.late = null; this.socks = false; this.rad.mode = 'off'; this.rad.g = 0; if (!this.ok) return; const T = this.ctx.currentTime;
    for (const e of this.live) try { const g = e.nodes[1].gain; g.cancelScheduledValues(T); g.setTargetAtTime(0, T, 0.04); e.s.stop(T + 0.25); } catch { /* bitmiş */ }
    if (radyo) this.stopMusic('radio', 0.4); this.duck(1, 0.3);
  }
  reset() { this.hush(); if (this.ok) for (const t of ['climb', 'dawn', 'theme', 'esik']) this.stopMusic(t, 1.2); }

  // ---- her kare
  update(dt, cam, P) {
    if (!this.ok) return; if (this.want && this.buf[this.want]) { this.want = null; this.scene(this.sc); } if (this.late && this.buf[this.late[0]]) { const q = this.late; this.late = null; this.music(...q); } if (this.sc === 'friday') { if (this.buf.day && !this.loops.day) this.loop('day', 'direct', 0); if (this.buf.crowd && !this.loops.crowd) this.loop('crowd', 'N', 0, [0.2, 5 * D.H + 1.2, -3.9]); } const c = this.ctx, T = c.currentTime, L = (this.L ||= {}), e = cam.matrixWorld.elements, li = c.listener, g = this.g, W = g.world; L.x = e[12]; L.y = e[13]; L.z = e[14];
    const f = [-e[8], -e[9], -e[10]], u = [e[4], e[5], e[6]]; if (li.positionX) { const s = (p, v) => p.setTargetAtTime(v, T, 0.012); s(li.positionX, L.x); s(li.positionY, L.y); s(li.positionZ, L.z); s(li.forwardX, f[0]); s(li.forwardY, f[1]); s(li.forwardZ, f[2]); s(li.upX, u[0]); s(li.upY, u[1]); s(li.upZ, u[2]); } else { li.setPosition(L.x, L.y, L.z); li.setOrientation(...f, ...u); }
    // perdeler
    const z = (this.zoneL = W.inK ? 'K' : W.inN || W.showFlat ? 'N' : 'S'), rd = W.roomDoor, fd = W.flatDoor, ok = clamp((rd?.a || 0) / 1.1, 0, 1), on = clamp((fd?.a || 0) / 1.1, 0, 1), same = (rd?.slot ?? -9) === P.slot, open = (a) => 1000 * Math.pow(20, Math.pow(a, 0.45)), set = (Zn, a, lo = 0.30) => { const q = this.Z[Zn], h = open(a); q.lp.frequency.setTargetAtTime(h, T, 0.05); q.lp2.frequency.setTargetAtTime(Math.min(20000, h * 2.4), T, 0.05); q.out.gain.setTargetAtTime(lo + (1 - lo) * Math.pow(a, 0.5), T, 0.05); };
    set('S', z === 'S' ? 1 : z === 'K' ? ok : W.showFlat ? 0.06 : on, z === 'K' ? 0.42 : 0.35); set('K', z === 'K' ? 1 : same || rd?.a > 0 ? ok : 0, 0.34); set('N', z === 'N' ? 1 : on, 0.3);
    // sürekli sesler
    const S = this.sc, lp = this.loops, lev = (n, v, k = 0.35) => { const q = lp[n]; if (q) q.g.gain.setTargetAtTime(v, T, k); }, lights = g.lamps?.on, near = g.her?.near || 0;
    const t = g.t, gust = 1 + 0.55 * Math.sin(t * 0.137) * Math.sin(t * 0.0713 + 1.3) + 0.30 * Math.sin(t * 0.41 + 2) * Math.sin(t * 0.193); // rüzgâr soluk alıp verir
    const windy = { title: 0.020, cards: 0.11, room: 0.014, stairs: 0.023, flat: 0.032, climb: 0.020, lit: 0.020, dawn: 0.012, morning: 0.016, friday: 0.004 }[S] ?? 0.023, day = S === 'friday'; lev('wind', windy * gust, 0.8); lev('tone', day ? 0.004 : z === 'S' ? 0.018 : 0.006, 0.3);
    lev('day', day ? 0.085 : 0, 1.2); lev('crowd', day ? 0.16 : 0, 1.2); { const q = lp.tv, T_ = this.tv; if (q) { if (T_) this.move(q.p, T_.x, T_.y, T_.z); lev('tv', T_ && Math.abs(P.y - T_.y + 1.2) < D.H * 1.6 ? T_.g : 0, T_?.k ?? 0.5); } }
    if (lp.whistle) { const fl = P.slot + (P.y - P.slot * D.H > D.HH * 0.5 ? 0.5 : 0); this.move(lp.whistle.p, 0, (Math.floor(fl) + 0.5) * D.H + 1.4, D.ZD); lev('whistle', day ? 0 : z === 'S' && P.slot >= 0 ? 0.030 * gust * gust : 0.004, 0.6); }
    if (lp.stove) { this.move(lp.stove.p, ROOM.stove[0], (W.K?.slot ?? -1) * D.H + 0.5, ROOM.stove[2]); lev('stove', (S === 'flat' || S === 'lit' || S === 'title' || day) ? 0 : (z === 'K' ? 0.036 : P.slot === (W.K?.slot ?? -1) ? 0.05 : 0) * (g.fireK ?? 1)); }
    const sw = this.swAt(); if (lp.ticks) { this.move(lp.ticks.p, sw.x, sw.y, sw.z); const left = g.lamps?.left ?? 0, k = left < 5.5 ? 1 - left / 5.5 : 0; lev('ticks', this.timerOn && lights ? (0.06 + 0.22 * k) * this.timerK : 0, 0.02); lp.ticks.s.playbackRate.setTargetAtTime(1 - 0.17 * k * k, T, 0.1); } if (lp.neon) { this.move(lp.neon.p, sw.x, sw.y, sw.z); lev('neon', lights || g.lamps?.dead || z !== 'S' ? 0 : 0.013, 0.1); }
    lev('hiss', this.rad.mode === 'tune' ? 0.060 * this.rad.g : 0, 0.2); if (this.tracks?.radio && this.rad.mode === 'music') this.tracks.radio.g.gain.setTargetAtTime(MUSIC.radio * this.rad.g, T, 0.5);
    if (this.tracks?.climb && S === 'climb') this.tracks.climb.g.gain.setTargetAtTime(MUSIC.climb * (0.35 + 0.65 * clamp((P.y + D.H) / (5.5 * D.H), 0, 1)), T, 1.5);
    lev('drone', clamp((near * 0.24 + ({ flat: 0.030, cards: 0.022, lit: 0.010 }[S] || 0)) * (S === 'dawn' || S === 'morning' ? 0 : 1), 0, 0.3), near > 0 ? 0.25 : 1.2);
  }
}
