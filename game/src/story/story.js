// Beş zil. Her bölüm, oyun saatine bağlı bir akış; yakalanınca ya da yeniden başlatınca iptal edilir.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { HALL, ROOM, FLAT, GAP, KIBRIT } from '../world/rooms.js';
import { SOCKET, BOOK, INK } from '../engine/live.js';
import { ATLAS } from '../world/atlas.js';
import { slotOf } from '../engine/world.js';
import { NP, nAt } from '../engine/her.js';
import { G } from '../render/surface.js';
import { LINES } from './lines.js';
import { BAK } from './bak.js';

const Y = (k) => k * D.H, STOP = { stop: true }, c01 = (v) => Math.min(1, Math.max(0, v)), sm = (v) => { v = c01(v); return v * v * (3 - 2 * v); };
const BOARD = { x: 1.9, y: 1.66, z: -2.38 }, ROOMY = Y(-1), STOOL = [1.06, -2.42], DESK = { x: 1.225, z: -2.335, h: 1.135 }, OFF = [980, 1180]; // deftere eğilmiş baş; elin sayfa dışındaki yeri (piksel)
const RADIO = { x: 1.62, y: ROOMY + 0.90, z: -2.94 }, BELLP = { x: 1.82, y: ROOMY + 1.97, z: -2.38 };

export class Story {
  constructor(g) { this.g = g; this.q = []; this.raws = []; this.tok = 0; this.tasks = []; this.sw = 0; }
  // ---- zaman
  raw(s) { return new Promise((res) => this.raws.push({ t: s, res })); }
  until(fn, max = Infinity) { const tok = this.tok; return new Promise((res, rej) => this.q.push({ fn, max, t: 0, res, rej })).then((v) => { if (tok !== this.tok) throw STOP; return v; }); }
  wait(s) { return this.until(null, s); }
  async p(pr) { const tok = this.tok, v = await pr; if (tok !== this.tok) throw STOP; return v; }
  go(f) { const r = f.call(this); r?.catch?.((e) => { if (e !== STOP) console.error(e); }); return r; }
  stop() { document.body.classList.remove('oku'); this.tok++; const q = this.q; this.q = []; for (const e of q) e.rej(STOP); this.tasks.length = 0; }
  start(ch, intro = false, sub = '') { const g = this.g; this.stop(); this.ch = ch; g.ui.clearSubs(); g.ui.card(null); g.ui.on('credits', false); g.ui.el('roll').classList.remove('on'); g.fx.fade = g.fx.fadeT = 1; g.noPick = false; g.in.enabled = true; g.resetScene(); g.audio.reset(); g.world.normal(); this.common(); this.go(() => this['ch' + ch]({ intro, sub })); }
  update(dt) {
    for (const r of [...this.raws]) if ((r.t -= dt) <= 0) { this.raws.splice(this.raws.indexOf(r), 1); r.res(); }
    for (const e of [...this.q]) { e.t += dt; let v; try { v = e.fn ? e.fn(dt, e.t) : false; } catch (x) { this.q.splice(this.q.indexOf(e), 1); e.rej(x); continue; } if (v || e.t >= e.max) { this.q.splice(this.q.indexOf(e), 1); e.res(v); } }
    for (const f of [...this.tasks]) if (f(dt) === true) this.tasks.splice(this.tasks.indexOf(f), 1);
  }
  each(f) { this.tasks.push(f); return f; }
  // ---- söz ve yazı
  think(...l) { let d = 0; for (const t of l) d += this.g.ui.say(t, { think: true }) + 0.42; return this.wait(d); }
  async voice(id, at, o = {}) { const L = LINES[id], g = this.g, d = Math.max(1.5, g.audio.voice(id, at, o) + 0.35); g.ui.say(L.t, { who: o.who === undefined ? L.who : o.who, dur: d }); await this.wait(d + 0.42 + (o.gap ?? 0.25)); }
  goal(t, s) { this.g.ui.goal(t, s); }
  async card(t, s = 3.1, cls = '') { const u = this.g.ui; u.card(t, cls); let sk = false; await this.until((dt, k) => { if (k > 0.5 && this.g.in.useEdge) sk = true; return sk; }, s); u.card(null); await this.wait(sk ? 0.75 : 1.0); }
  fade(to, k = 1.5) { const f = this.g.fx; f.fadeT = to; f.fadeK = k; return this.until(() => f.fade === to, 6); }
  // ---- etkileşim
  spot(o) { this.g.spots.push(o); return o; }
  drop(o) { const s = this.g.spots, i = s.indexOf(o); if (i >= 0) s.splice(i, 1); o.off = true; }
  act(o) { const tok = this.tok; return this.until(() => false, 0).then(() => new Promise((res, rej) => { const s = this.spot({ ...o, act: () => { this.drop(s); if (tok !== this.tok) rej(STOP); else res(); } }); this.lastSpot = s; })); }
  at(x, y, z, r) { const P = this.g.player; return Math.abs(P.y - y) < 1.0 && Math.hypot(P.x - x, P.z - z) < r; }
  sees(x, y, z, ang = 0.5, max = 7) { const g = this.g, c = g.cam.position, d = g.player.dir(this.vv ||= new THREE.Vector3()), a = x - c.x, b = y - c.y, e = z - c.z, l = Math.hypot(a, b, e); return l < max && (a * d.x + b * d.y + e * d.z) / l > Math.cos(ang); }
  snd(id, x, y, z, o = {}) { this.g.audio.play(id, { x, y, z, ...o }); }

  // her bölümde geçerli olanlar: düğme, kapı zilleri, kapıcı dairesinin kapısı
  common() {
    const g = this.g, P = g.player, W = g.world, here = () => W.stair.get(slotOf(P.y)), S = this; let pressed = false;
    const swp = () => { const n = here()?.name; return D.SWITCHES[n] || D.SWITCHES.T; };
    this.spot({ get x() { const s = swp(); return s.p[0] + (s.ry ? -0.03 : 0); }, get y() { return Y(slotOf(P.y)) + 1.14; }, get z() { const s = swp(); return s.p[2] + (s.ry ? 0 : 0.02); }, r: 1.55, size: 0.10, label: 'Işığı yak', cond: () => !g.hands.tap && (P.z > -0.15 || here()?.name === 'G'), act: () => this.press() });
    g.lamps.events = { on: (was) => { g.audio.timer(true); this.onLight?.(was); }, off: () => { g.audio.timer(false); g.audio.relay(); this.onDark?.(); }, dead: () => this.onDead?.() };
    for (const s of [-1, 1]) this.spot({ get x() { return here()?.name === 'R' ? 0.665 : s * 0.262; }, get y() { return Y(slotOf(P.y)) + 1.375; }, z: 0.02, r: 1.3, size: 0.05, w: 0.8, label: 'Zili çal', cond: () => { const n = here()?.name; return P.z > -0.1 && !this.noBells && !g.hands.tap && (/^T\d$/.test(n) || (n === 'R' && s > 0)) && !(W.exit && W.exit.slot === slotOf(P.y)); }, act: () => this.ring(s) });
    this.spot({ get x() { const d = W.roomDoor; return -0.88 + (d && d.a > 0.5 ? -0.30 : 0.36); }, get y() { return (W.K?.slot ?? -1) * D.H + 1.02; }, get z() { const d = W.roomDoor; return d && d.a > 0.5 ? -0.55 : -0.08; }, r: 1.6, size: 0.22, label: () => (W.roomDoor?.t > 0 ? 'Kapat' : this.doorLabel || (W.inK ? 'Çık' : 'Gir')), cond: () => !this.doorLock && W.roomDoor && W.K.slot === slotOf(P.y), act: () => this.roomDoor() });
    this.each(() => { const d = W.roomDoor; if (d && d.t > 0 && d.a === d.t && !this.holdDoor && (P.z > 1.75 || P.z < -2.15 || Math.abs(P.y - d.y) > 1.2)) this.closeRoom(); });
    for (const o of BAK) this.spot({ x: o.p[0], y: o.s * D.H + o.p[1], z: o.p[2], r: o.stay ? 2.2 : 1.5, size: Math.min(...o.w) * 0.4, w: 0.72, label: o.label, cond: () => P.canMove && W.mode === 'normal' && !this.noLook && slotOf(P.y) === o.s && (o.in ? W.inN : o.s === -1 ? W.inK : P.z > -0.13 || o.s === 0), act: () => this.go(() => this.look(o)) });
    // radyo: açılır kapanır; gece yarısından sonra yalnız boş dalga
    this.spot({ x: RADIO.x, y: RADIO.y, z: RADIO.z, r: 1.8, size: 0.16, w: 0.75, label: () => (g.audio.rad.mode === 'off' ? 'Radyoyu aç' : 'Radyoyu kapat'), cond: () => W.inK && W.mode === 'normal' && this.ch < 4 && !this.tuning, act: () => { if (g.audio.rad.mode !== 'off') { g.audio.radio('off'); this.radioLight(0); } else if (this.ch < 3) { g.audio.radio('music', 0.34); this.radioLight(0.8); } else this.go(async () => { this.tuning = true; g.audio.radio('tune', 0.6); this.radioLight(0.8); await this.wait(2.6); await this.think('Yayın bitmiş.'); g.audio.radio('off'); this.radioLight(0); await this.wait(0.6); this.tuning = false; }); } });
    this.tuning = false; this.told = new Set(); this.calls = 0; this.noLook = this.reading = false; this.talking = this.noGrow = this.seated = false; this.bulbFade = undefined; this.onRing = null; if (this.rl) this.radioLight(0);
    this.noBells = false; this.doorLock = false; this.doorLabel = null; this.holdDoor = false; this.onLight = this.onDark = null; this.onDead = null; this.bells = {}; this.doorTry = null; this.dur = 24; this.pressed = pressed;
  }
  press(auto) { const g = this.g, P = g.player, n = g.world.stair.get(slotOf(P.y))?.name, s = D.SWITCHES[n] || D.SWITCHES.T; g.hands.press(s.p[0] + (s.ry ? -0.03 : 0), Y(slotOf(P.y)) + 1.14, s.p[2] + (s.ry ? 0 : 0.01)); this.snd('switch', s.p[0], Y(slotOf(P.y)) + 1.14, s.p[2] + 0.03, { gain: 0.9 }); g.lamps.press(this.dur); }
  roomDoor() { const d = this.g.world.roomDoor; if (!d) return; if (this.doorTry && this.doorTry() === false) return; if (d.t > 0) this.closeRoom(); else { d.t = 1.62; d.v = 2.0; this.snd('door_open', -0.9, d.y + 1.0, 0, { gain: 0.8 }); } }
  closeRoom(v = 2.6) { const d = this.g.world.roomDoor; if (!d || d.t === 0) return; d.t = 0; d.v = v; d.done = null; d.pre = [(0.394 * Math.exp(0.18 * v - 0.303) - 0.25) / 1.2, () => this.snd('door_close', -0.9, d.y + 1.0, 0, { gain: 0.8 })]; } // çarpma dosyanın 150. milisaniyesinde
  ring(s) {
    const g = this.g, k = slotOf(g.player.y), m = g.world.stair.get(k), n = m.name, no = n === 'R' ? 9 : (+n[1] - 1) * 2 + (s < 0 ? 1 : 2); g.hands.press(s * 0.262, Y(k) + 1.375, 0.02); this.snd('push', s * 0.262, Y(k) + 1.37, 0.02); this.snd([0, 'dbell', 'dbell', 'dbell2', 'dbell2', 'dbell', 'dbell3', 'dbell', 'dbell2', 'dbell'][no], s * 0.9, Y(k) + 1.7, -1.3, { gain: 0.75, door: 1 }); if (this.talking) return; const key = no + (g.world.mode === 'loop' ? 'd' : ''); this.bells[key] = (this.bells[key] || 0) + 1;
    const r = this.onRing?.(no, this.bells[key]); if (r !== undefined) return; if (this.bells[key] > 1) return; const at = { x: s * 0.88, y: Y(k) + 1.35, z: -0.4 };
    this.go(async () => { this.talking = true; try { await this.wait(1.9); if (no === 5) await this.think('Boş daire. İki aydır kiralık.'); else if (no === 9) await this.think('İçeride zil çalıyor. Kimse yok.'); else if (this.ch <= 2 && LINES['k' + no]) await this.voice('k' + no, at, { door: 1 }); else if (this.ch > 2) this.go(() => this.nobody(no, s, k)); } finally { this.talking = false; } });
  }
  // yakından bak: baş kâğıda yaklaşır, yürümeye davranınca geri çekilir. Otomatik o sırada sönerse karanlıkta kalınır
  async look(o) {
    const g = this.g, P = g.player, i = g.in, y0 = o.s * D.H, [x, y, z] = o.p, a = { x: P.x, z: P.z, h: P.h, yaw: P.yaw, pitch: P.pitch }, f = o.stay ? 50 : 46, tn = Math.tan(g.fovOf(f) * Math.PI / 360); P.canMove = P.canLook = false; P.stand = 1; g.noPick = true; this.reading = true; document.body.classList.add('oku'); let to;
    if (o.stay) to = P.lookAt(x, y0 + y, z); else { const d = Math.max(0.19, o.w[1] * 1.22 / 2 / tn, o.w[0] * 1.14 / 2 / tn / g.cam.aspect), flat = o.n[1] > 0.5, back = flat ? d * 0.30 : 0, up = flat ? Math.sqrt(d * d - back * back) : 0, ex = x + o.n[0] * d + (flat ? Math.sin(o.yaw) * back : 0), ez = z + o.n[2] * d + (flat ? Math.cos(o.yaw) * back : 0), ey = y0 + y + up; to = { x: ex, z: ez, h: ey - P.y, yaw: flat ? o.yaw : Math.atan2(o.n[0], o.n[2]), pitch: flat ? -Math.atan2(up, back) : 0 }; }
    this.g.audio.play('cloth', { gain: 0.35 }); this.go(() => this.zoom(f, 0.8)); await this.p(P.to(to, 0.8)); const id = o.p.join() + this.ch; if (!this.told.has(id)) { this.told.add(id); const T = o.t(this.ch); if (T.length) this.think(...T); }
    await this.until((dt, k) => k > 0.35 && (i.useEdge || Math.hypot(i.mx, i.my) > 0.3), 20); this.go(() => this.zoom(72, 0.6)); await this.p(P.to(o.stay ? { yaw: a.yaw, pitch: a.pitch } : a, 0.6)); P.stand = 0; P.canMove = P.canLook = true; g.noPick = false; this.reading = false; document.body.classList.remove('oku');
  }
  // apartman saatle birlikte uykuya dalar: 21.10'da her kapının ardında biri var, 22.45'te bir televizyon, gece yarısından sonra kimse
  life(ch) {
    const g = this.g, P = g.player, L = g.live, A = g.audio, door = (k, s, t, o = {}) => Object.assign(L.strip(s * D.DOOR.x, Y(k), 0, 1, o.c), { t, I: t, tv: o.tv }), near = (k) => Math.abs(P.y - Y(k)) < 1.9 && P.z > -0.1, some = (id, k, s, lo, hi, o = {}) => { let t = lo * 0.4 + Math.random() * lo * 0.5; this.each((dt) => { if (!near(k)) return false; if ((t -= dt) <= 0) { t = lo + Math.random() * (hi - lo); this.snd(id, s * (0.9 + Math.random() * 0.5), Y(k) + (o.y ?? 1.0), -(1.4 + Math.random() * 1.2), { door: 1, ...o }); } return false; }); };
    if (ch > 2) return; A.tv = { x: -1.1, y: Y(1) + 1.2, z: -1.7, g: ch === 1 ? 0.085 : 0.05 }; this.tvS = door(1, -1, ch === 1 ? 0.75 : 0.5, { tv: 1, c: [0.42, 0.62, 1] }); if (ch === 2) { this.go(() => this.bolt()); this.go(() => this.tvOff()); }
    if (ch === 1) { door(1, 1, 0.38); door(3, 1, 0.42); door(4, -1, 0.30); some('spoon', 1, 1, 9, 17, { gain: 0.8 }); some('dishes', 4, -1, 7, 14); some('dishes', 3, 1, 11, 20, { gain: 0.6 }); this.go(async () => { await this.until(() => P.y > Y(1) + 0.9); this.snd('run', 0.9, Y(2) + 0.1, -2.2, { door: 1, gain: 0.8 }); }); }
    this.go(async () => { await this.until(() => P.y > Y(2) + 0.6); await this.until(() => P.y < Y(2) - 0.5); this.snd('pipe', D.X + 0.1, P.y + 0.6, 2.9, { gain: ch === 1 ? 1 : 0.8 }); });
  }
  // ---- komşular duyar, açmaz. Kapı altındaki iki ayak: gelir, durur, çekilir
  async feet(S, to, T = 0.6) { let t = 0; const a = S.y; await this.until((dt) => { t += dt / T; S.y = a + (to - a) * sm(t * 1.3); S.w = a + (to - a) * sm(t * 1.3 - 0.3); return t >= 1; }); }
  // 22.45: Feride Hanım kapının ardında bekliyor; kapıcı geçerken iki kez kilitler
  async bolt() {
    const L = this.g.live, P = this.g.player, x = D.DOOR.x, st = L.strip(x, Y(2), 0, 1), S = st.u.uS.value; S.set(-0.085, 0.94, 0.075, 0.94); await this.until(() => P.y > Y(1) + 0.6); st.t = 0.6; await this.until(() => P.y > Y(2) - 0.12 && P.z < 2.0); await this.wait(0.55);
    this.snd('kilit', x - 0.36, Y(2) + 1.05, -0.05, { door: 0.5 }); await this.wait(1.7); await this.feet(S, 0); await this.wait(0.5); st.k = 14; st.t = 0; await this.wait(1.2); L.dropStrip(st);
  }
  // aynı gece, dönüşte: birinci kattaki televizyon kapanır, bir daire daha uyur
  async tvOff() { const P = this.g.player, A = this.g.audio; await this.until(() => P.y > Y(2) + 0.6); await this.until(() => P.y < Y(1) + 0.25 && P.z < 2.6); await this.wait(0.7); this.snd('tv_off', A.tv.x, A.tv.y, A.tv.z, { door: 1 }); await this.wait(0.06); A.tv = { ...A.tv, g: 0, k: 0.03 }; this.tvS.tv = 0; this.tvS.k = 11; this.tvS.t = 0; }
  // kapı deliğinden sonra: soluğu duyan biri ışığı yakar, kapıya gelir; kapıcı yaklaşınca söndürür
  async heard() {
    const L = this.g.live, P = this.g.player, x = D.DOOR.x, st = L.strip(x, Y(3), 0, 1, [0.9, 0.5, 0.22]), S = st.u.uS.value; S.set(-0.085, 0, 0.075, 0); await this.until(() => P.y < Y(4) + 0.4); st.t = 0.55; this.snd('steps_in', x, Y(3) + 0.1, -1.6, { door: 1, gain: 0.5 }); await this.wait(0.9); await this.feet(S, 0.94, 0.55);
    await this.until(() => P.y < Y(3) + 0.3 && P.z < 2.4); await this.wait(1.0); this.snd('switch', x, Y(3) + 1.2, -1.1, { door: 1 }); st.k = 22; st.t = 0; await this.wait(1.5); L.dropStrip(st);
  }
  // kibrit: düğmenin kenarına sıkışan çöp ışığı yanık tutar. Albay yasaklamış; her kapıcı bilir. Bu gece tutmaz
  matches() {
    const g = this.g, { player: P, lamps, live, audio, world: W, her } = g, K = W.K.parts.kibrit; let used = 0; this.jam = null; const box = this.act({ x: KIBRIT[0], y: ROOMY + KIBRIT[1] + 0.01, z: KIBRIT[2], r: 1.7, size: 0.09, label: 'Kibriti al' }); box.then(() => { K.visible = false; g.inv.match = 1; audio.play('paper', { gain: 0.5, rate: 1.3 }); this.think('Albay görmesin.'); }, () => {});
    const at = () => { const s = D.SWITCHES[W.stair.get(slotOf(P.y))?.name] || D.SWITCHES.T; return [s.p[0] + (s.ry ? -0.03 : 0), Y(slotOf(P.y)) + 1.14, s.p[2] + (s.ry ? 0 : 0.02), s.ry]; };
    const spot = this.spot({ get x() { return at()[0]; }, get y() { return at()[1]; }, get z() { return at()[2]; }, r: 1.2, size: 0.10, w: 1.3, hold: 0.9, label: 'Kibriti sıkıştır', cond: () => g.inv.match && lamps.on && !this.jam && used < 2 && P.z > -0.15, tap: () => this.press(), act: () => {
      const [x, y, z, ry] = at(); used++; g.hands.press(x, y, z); this.snd('match', x, y, z); live.show(live.stick, x + (ry ? -0.006 : 0.013), y + 0.012, z + (ry ? 0.013 : 0.002), (ry || 0) + 0.25); live.stick.g.rotation.x = 0.35; lamps.left = Infinity; audio.timer(false); this.jam = { slot: slotOf(P.y), x, y, z, t: 0, max: used > 1 ? 2.2 : 24 }; if (used === 1) this.think('Şimdi yanar durur.'); } });
    this.each((dt) => { const J = this.jam; if (!J) return used >= 2; if (!lamps.on) { this.jam = null; live.hide(live.stick); return false; } J.t += dt; const far = Math.abs(P.y / D.H - J.slot); if (J.t > J.max || (J.t > 3 && ((her.on && her.d < 2.9) || far > (W.mode === 'loop' ? 0.9 : 1.8)))) { this.jam = null; live.hide(live.stick); this.snd('snap', J.x, J.y, J.z, { gain: 1.4 }); lamps.off(true); audio.play('relay', { x: J.x, y: J.y, z: J.z, gain: 1 }); if (used < 2) this.go(async () => { await this.wait(1.6); await this.think('Kibrit düşmüş olmalı.'); }); this.onDark?.(); } return false; }); void spot;
  }
  // gece yarısından sonra zile basınca: gelirler, kapının ardında dururlar, açmazlar
  async nobody(no, s, k) {
    const L = this.g.live, x = s * D.DOOR.x, st = L.strip(x, Y(k), 0, 1), S = st.u.uS.value, o = { door: 1 }, foot = (to, T) => this.feet(S, to, T); S.set(-0.115, 0, 0.085, 0); this.calls = (this.calls || 0) + 1; const n = this.calls;
    await this.wait(1.5); this.snd('steps_in', x, Y(k) + 0.1, -1.7, { ...o, gain: 0.55 }); await this.wait(0.7); st.t = 0.62; await this.wait(1.0); await foot(0.94, 0.55); await this.wait(1.1); if (n === 1) this.think('Duydular.'); await this.wait(2.4 + Math.random()); if (n === 2) this.think('Açmıyorlar.'); await foot(0, 0.6); this.snd('steps_in', x, Y(k) + 0.1, -2.3, { ...o, gain: 0.35, rate: 0.94 }); await this.wait(0.8); st.t = 0; await this.wait(1.6); L.dropStrip(st);
  }
  // kapıcı zili: çalar, numara düşer
  flap(n, down = true) { const m = this.g.world.sets.normal.inst.find((i) => i.name === 'K'), q = m.parts['z' + n], a0 = q.rotation.z, a1 = down ? 0 : -1.5; let t = 0; if (down) this.snd('flap', BELLP.x, BELLP.y - 0.3, BELLP.z, { gain: 0.6 }); this.each((dt) => { t += dt * (down ? 5.2 : 3); const e = c01(t); q.rotation.z = down ? a0 * (1 - e * e) - Math.abs(Math.sin(t * 9)) * 0.22 * Math.max(0, 1 - (t - 1) * 0.9) * (t > 1 ? 1 : 0) : a0 + (a1 - a0) * sm(t); q.updateMatrixWorld(true); if (t > 2.2) { q.rotation.z = a1; q.updateMatrixWorld(true); return true; } return false; }); }
  async bell(n, times = 1) { for (let i = 0; i < times; i++) { this.snd('kbell', BELLP.x, BELLP.y, BELLP.z, { gain: 1, loud: 1 }); if (!i) { await this.wait(0.25); this.flap(n); await this.wait(1.45); } else await this.wait(1.7); } }
  flapsUp() { for (let i = 1; i <= 9; i++) { const q = this.g.world.sets.normal.inst.find((m) => m.name === 'K').parts['z' + i]; q.rotation.set(0, 0, -1.5); q.updateMatrixWorld(true); } }
  // odada bir saatten ötekine
  seat() { const P = this.g.player; P.set(1.0, ROOMY, -2.56, 0.34, -0.42); P.h = 1.14; P.canMove = false; P.stand = 1; this.g.world.normal(); this.flapsUp(); }
  async wake(time) { const g = this.g, P = g.player; this.seat(); P.canLook = true; g.noPick = true; g.audio.scene('room'); await this.card(time, 1.9, 'time'); await this.fade(0, 0.8); await this.wait(1.5); }
  async rise() { const P = this.g.player; await this.p(P.to({ x: 0.62, z: -2.62, h: 1.62, ...P.lookAt(BOARD.x, ROOMY + BOARD.y - 0.1, BOARD.z) }, 1.3)); P.stand = 0; P.canMove = true; this.g.noPick = false; }
  // zilin sonu: masaya otur, deftere yaz, gözün ateşe dalsın
  async log(n) {
    const g = this.g, P = g.player, L = g.live; this.goal(n === 3 ? 'Otur. Biraz nefes al.' : 'Deftere yaz.', 7);
    await this.act({ x: BOOK.p[0], y: ROOMY + 0.75, z: BOOK.p[2], r: 2.0, size: 0.24, label: n === 3 ? 'Otur' : 'Deftere yaz', cond: () => g.world.inK && g.world.roomDoor.a < 0.05 }); this.goal('', 0); this.snd('stool', STOOL[0], ROOMY + 0.3, STOOL[1], { gain: 0.5 }); await this.page(); await this.wait(0.3);
    const T = INK[6]; if (n === 1) { await this.ink(0); await this.ink(1); this.go(() => this.pen(...OFF, 1.2, 0.06)); await this.wait(0.5); await this.p(P.to({ pitch: P.pitch + 0.075 }, 1.5)); await this.wait(1.7); } // çentiksiz satır: söz yok, yalnız bakış
    else if (n === 2) { await this.ink(2); await this.ink(3); await this.wait(0.35); await this.pen(T[1] + 7, T[2] - 2, 1.1, 0.006); await this.wait(1.5); await this.pen(...OFF, 1.3, 0.06); await this.wait(0.5); }
    else { await this.ink(4); await this.pen(INK[5][1] + 6, INK[5][2] + 2, 0.5, 0.005); await this.wait(0.9); await this.think('Ne yazayım?'); await this.wait(0.3); await this.pen(...OFF, 1.4, 0.06); }
    L.handW.g.visible = false; g.world.K.parts.kalem.visible = true; this.go(() => this.zoom(72, 1.6)); await this.p(P.to({ x: 1.0, z: -2.56, h: 1.14, yaw: 0.34, pitch: -0.42 }, 1.8)); await this.wait(2.0); await this.fade(1, 0.55); await this.wait(0.5);
  }
  async page(T = 1.5) { // defterin üstüne eğil, kalemi al
    const g = this.g, P = g.player; g.noPick = true; P.canMove = P.canLook = false; P.stand = 1; this.doorLock = true; this.go(() => this.zoom(48, T)); await this.p(P.to({ ...DESK, yaw: -Math.PI / 2, pitch: -1.07 }, T)); g.live.handW.g.visible = true; g.world.K.parts.kalem.visible = false; this.penAt = null; this.pen(...OFF, 0, 0.06);
  }
  zoom(f, T) { const g = this.g, a = g.fov; let t = 0; return this.until((dt) => { t += dt / T; g.fov = a + (f - a) * sm(t); g.setFov(); return t >= 1; }); }
  // kalem ucunu sayfada (x, y pikseline) götür; arada havalanır
  pen(x, y, T = 0.3, lift = 0) { const H = this.g.live.handW.g, a = this.penAt || { x, y, l: lift }, d = Math.hypot(x - a.x, y - a.y) * BOOK.px; let t = 0; const set = (u) => { const q = (this.penAt = { x: a.x + (x - a.x) * u, y: a.y + (y - a.y) * u, l: a.l + (lift - a.l) * u }); H.position.set(-0.10 + q.x * BOOK.px, 0.1346 - q.y * BOOK.px, 0.0042 + q.l + Math.sin(u * Math.PI) * Math.min(0.02, d * 0.22)); }; if (!T) { set(1); return Promise.resolve(); } return this.until((dt) => { t += dt / T; set(sm(t)); return t >= 1; }); }
  // INK parçasını yaz: aralıklar sözcüktür, çentik tek harekettir
  async ink(i, slow = 1) {
    const L = this.g.live, [name, px, py, spans] = INK[i], w = ATLAS[name][2], tick = name === 'tik', at = { x: BOOK.p[0], y: ROOMY + 0.75, z: BOOK.p[2] };
    for (const [a, b] of spans) {
      const len = (tick ? 0.34 : (b - a) * 0.0088) * slow, way = (u) => (tick ? (u < 0.34 ? 2 + u / 0.34 * 12 : 14 - (u - 0.34) / 0.66 * 30) : 5 + 8 * Math.sin(u * (b - a) * 0.42) + 3 * Math.sin(u * (b - a) * 0.93 + 1)); await this.pen(px + a, py + way(0), tick ? 0.42 * slow : 0.26); this.g.audio.play(tick ? 'pen' : 'write', { ...at, gain: tick ? 1 : 1.4, rate: tick ? 1 / slow : 1 }); let t = 0;
      await this.until((dt) => { t += dt / len; const u = c01(t), x = a + (b - a) * u; L.part(i, x / w); this.penAt = { x: px + x, y: py + way(u), l: 0 }; L.handW.g.position.set(-0.10 + (px + x) * BOOK.px, 0.1346 - (py + way(u) * 0.8) * BOOK.px, 0.0042); return t >= 1; });
    } L.part(i, 1); await this.wait(tick ? 0.15 : 0.08);
  }
  async home() { const g = this.g; await this.until(() => g.world.inK && g.world.roomDoor.a < 0.05 && g.player.slot === -1); }

  // ================================================================ açılış: dört cümle, dört ağır plan
  async opening() {
    const g = this.g, { player: P, lamps, audio, fx, ui, live } = g; g.noPick = true; P.canMove = P.canLook = false; P.stand = 1; g.man.on = false; g.expK = 2.2; audio.scene('cards'); const st = [-1, 1].map((q) => live.strip(q * 0.88, Y(2), 0, 1)); st[0].t = 0.55; st[1].t = 0.9;
    const PLAN = [ // yazı, [x, y, z, yaw, pitch, göz yüksekliği] baştan sona, görüş açısı, otomatiğin attığı an
      ['İstanbul, Mart 1987.', [0, Y(0), -0.20, 0, 0.055, 0.74], [0, Y(0), -0.78, 0, 0.07, 0.74], 46],
      ['Üç gündür kar yağıyor.', ...(g.cam.aspect < 0.9 ? [[-0.40, Y(2), 0.70, Math.PI - 0.05, -0.14, 1.40], [-0.34, Y(2), 0.95, Math.PI - 0.03, -0.12, 1.44]] : [[-0.62, Y(2), 1.00, Math.PI - 0.36, 0.06, 1.24], [-0.50, Y(2), 1.24, Math.PI - 0.33, 0.09, 1.30]]), 54], // dik ekranda pencereler ortada
      ['Saadet Apartmanı’nda dokuz daire, bir kapıcı var.', [0.86, Y(2) + 1.44, 4.35, 0.06, -0.37, 1.30], [0.82, Y(2) + 1.44, 4.05, 0.05, -0.38, 1.24], 50, 2.7],
      ['Zil çalınca çıkılır.', [0.20, Y(-1), -2.38, -Math.PI / 2, 0.095, 1.44], [0.46, Y(-1), -2.38, -Math.PI / 2, 0.105, 1.44], 40],
    ];
    for (const [text, a, b, fov, cut] of PLAN) {
      const T = 2.9 + text.length * 0.018; let q = 0, go = true, skip = false; g.fov = fov; g.setFov(); if (cut) lamps.press(99); else lamps.off(true);
      const at = (k) => { const v = (i) => a[i] + (b[i] - a[i]) * k; P.x = v(0); P.y = P.cy = v(1); P.z = v(2); P.yaw = v(3); P.pitch = v(4); P.h = v(5); }; at(0); this.each((dt) => { q += dt; at(Math.min(1, q / (T + 2.6))); if (cut && q > cut && lamps.on) lamps.off(); return !go; });
      await this.wait(0.12); g.exp = g.expT; fx.fadeT = 0; fx.fadeK = 1.0; const gec = () => (skip ||= g.in.useEdge); await this.until(gec, 0.75); if (!skip) { ui.card(text, 'alt'); await this.until(gec, T); ui.card(null); } await this.fade(1, skip ? 4 : 1.5); go = false; await this.wait(0.05);
    }
    lamps.off(true); for (const s of st) live.dropStrip(s); g.fov = 72; g.setFov(); g.man.on = true; g.expK = 1; await this.wait(0.3);
  }

  // ================================================================ 1. zil
  async ch1({ intro }) {
    const g = this.g, { player: P, lamps, live, audio, view } = g; this.dur = 26; this.seat(); const st = live.strip(0.88, Y(2), 0, 1); this.life(1); live.show(live.bag, 1.20, Y(2), 0.27, 0.5);
    if (intro) { await this.opening(); this.seat(); }
    await this.wake('21.10'); audio.radio('music', 0.5); this.radioLight(0.8); await this.wait(1.2); await this.bell(4); this.think('Dört numara.'); await this.rise(); audio.radio('music', 0.30);
    const wasd = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((k) => g.in.names[k]).join(' ');
    this.goal(g.in.isTouch ? 'Sol yanla yürü, sağ yanla bak.' : g.in.last === 'pad' ? 'Sol çubukla yürü, sağ çubukla bak.' : g.in.noLock ? `Yürümek için ${wasd}, bakmak için basılı tutup sürükle.` : `Yürümek için ${wasd}, bakmak için fare.`, 5); this.go(async () => { await this.wait(6.5); this.goal('Dört numara çağırıyor. İkinci kat.', 7); });
    await this.until(() => P.z > 0.3); this.go(async () => { await this.wait(0.8); if (!lamps.on) this.think('Otomatik.'); });
    await this.until(() => this.at(0.6, Y(2), 0.7, 1.7)); st.t = 1; this.snd('steps_in', 0.9, Y(2) + 0.1, -1.2, { door: 1, gain: 0.6 }); this.talking = true; await this.wait(0.8); const d4 = { x: 0.88, y: Y(2) + 1.35, z: -0.35 }; const spBag = this.act({ x: 1.20, y: Y(2) + 0.3, z: 0.27, r: 1.9, size: 0.26, label: 'Çöpü al' }); spBag.catch(() => {});
    const talk = this.go(async () => { await this.voice('f1', d4, { door: 1, gap: 0.5 }); await this.voice('f2', d4, { door: 1, gap: 0.8 }); await this.voice('f3', d4, { door: 1, gap: 0.7 }); await this.voice('f4', d4, { door: 1, gap: 0.4 }); this.talking = false; st.t = 0; });
    await spBag; live.hide(live.bag); view.bagN = 1; audio.play('bag'); this.go(async () => { await this.until(() => !this.talking); this.goal('Çöpü giriş katındaki bidona at.', 7); });
    await this.act({ x: HALL.bin[0], y: 0.62, z: HALL.bin[2], r: 1.7, size: 0.3, label: 'Çöpü at' }); this.talking = false; st.t = 0; await this.trash();
    await this.wait(1.0); this.onDark = null; if (lamps.on) lamps.off(); this.block = true; lamps.dead = true; await this.wait(2.3); // karanlıkta, çok yukarıda
    const up = { x: -0.6, y: Y(4) + 0.6, z: 2.6, her: true }; audio.play('heel', { ...up, gain: 3.4 }); await this.wait(0.55); audio.play('heel2', { ...up, gain: 3 }); await this.wait(0.95); audio.play('heel', { ...up, y: Y(4) + 0.4, gain: 3.8 }); await this.wait(0.16); audio.play('ring', { ...up, x: -0.3, y: Y(4) + 1.3, gain: 3.8 }); await this.wait(1.6); lamps.dead = false; this.goal('Odana dön.', 6);
    await this.home(); await this.log(1); g.save(2); this.start(2);
  }
  async trash() { const g = this.g, m = g.world.stair.get(0), lid = m.parts.kapak, P = g.player; P.canMove = false; let t = 0; this.snd('lid', HALL.bin[0], 0.6, HALL.bin[2]); await this.until((dt) => { t += dt * 2.6; lid.rotation.z = sm(t) * 1.25; lid.updateMatrixWorld(true); return t >= 1; }); g.view.bagN = 0; await this.wait(0.35); this.snd('bag_drop', HALL.bin[0], 0.4, HALL.bin[2]); await this.wait(0.45); t = 1; await this.until((dt) => { t -= dt * 3.4; lid.rotation.z = sm(t) * 1.25; lid.updateMatrixWorld(true); return t <= 0; }); this.snd('lid_close', HALL.bin[0], 0.6, HALL.bin[2]); P.canMove = true; }

  // ================================================================ 2. zil
  async ch2() {
    const g = this.g, { player: P, lamps, live, audio, view, her } = g; this.dur = 22; this.life(2); lamps.broken.add('A3'); live.show(live.stool, 0, Y(3), 0.93, 0.08); g.world.extra.push({ y: Y(3), box: [-0.17, 0.80, 0.17, 1.06] });
    await this.wake('22.45'); await this.bell(6); this.think('Altı numara.', 'Üçüncü katın ampulü.'); await this.rise(); this.goal('Raftan ampul al. Üçüncü katın lambasını değiştir.', 8);
    this.doorTry = () => { if (!g.inv.bulb) { this.think('Ampulsüz çıkılmaz.'); return false; } return true; };
    await this.act({ x: 1.76, y: ROOMY + 1.40, z: -1.12, r: 1.7, size: 0.16, label: 'Ampul al' }); g.inv.bulb = 1; audio.play('glass'); this.doorTry = null;
    const d6 = { x: 0.88, y: Y(3) + 1.35, z: -0.35 }, st = live.strip(0.88, Y(3), 0, 1, [0.9, 0.5, 0.22]); await this.until(() => P.slot === 3 && P.z < 1.9 && P.y > Y(3) - 0.2); this.talking = true; st.t = 0.35;
    const talk = this.go(async () => { await this.voice('n1', d6, { door: 1, gap: 0.5 }); await this.voice('n2', d6, { door: 1, gap: 0.8 }); await this.voice('n3', d6, { door: 1, gap: 0.6 }); await this.voice('n4', d6, { door: 1 }); this.talking = false; st.t = 0; });
    await this.act({ x: 0, y: Y(3) + 0.5, z: 0.93, r: 1.9, size: 0.24, label: 'Tabureye çık', cond: () => !this.talking }); P.canMove = false; this.noBells = true; this.snd('stool', 0, Y(3) + 0.3, 0.93); P.stand = 1; await this.p(P.to({ x: 0, y: Y(3), z: 1.20, h: 2.02, yaw: 0, pitch: 0.93 }, 1.5)); P.canLook = false; view.handN = 1; live.handBulb.gu.uDead.value = 0; g.reachAt = { x: 0, y: Y(3) + SOCKET.T3, z: 0.86 };
    let dark = false, came = false, sq = 0; if (!lamps.on) { /* zaten karanlık */ }
    await this.act({ x: 0, y: Y(3) + SOCKET.T3, z: 0.86, r: 2, size: 0.6, any: true, hold: 7.2, keep: true, label: 'Ampulü tak', tick: (p, dt) => {
      g.reach = sm(p * 5); g.twist = (g.twist || 0) + dt; sq -= dt; if (sq <= 0) { sq = 0.72; audio.play('screw', { gain: 0.5, rate: 0.95 + Math.random() * 0.1 }); }
      if (!dark && p > 0.24) { dark = true; if (lamps.on) lamps.off(); lamps.dead = true; } if (!came && p > 0.36) { came = true; her.silent = false; her.place(4.35, -1); her.walk(3.30, { pace: 0.66 }); } } });
    audio.play('glass', { gain: 0.5 }); view.handN = 0; g.reach = 0; g.hands.empty = true; live.hang(live.bulbT, SOCKET.T3, 0, 3, 0.86); live.bulbT.on(0); lamps.broken.delete('A3'); this.each(() => { live.bulbT.on(g.b.A[3] ?? 0); }); await this.wait(0.35); P.canLook = true; await this.p(P.to({ z: 1.32, h: 1.62, pitch: -0.12 }, 1.3)); P.stand = 0; P.canMove = true; P.z = 1.36; lamps.dead = false; let lit = false, seen = false, at = 3; const home = () => g.world.inK;
    this.onLight = (was) => { if (was || seen) return; lit = true; at = Math.max(-1, Math.min(3, P.slot)); her.silent = true; her.place(at + 0.30, -1, 1); her.freeze = true; lamps.left = 30; }; // ışığı hangi katta yakarsa yaksın, bir kol yukarısında durur
    this.go(async () => { await this.wait(8); if (!lit) this.goal('Işığı yak.', 6); }); await this.until(() => lit || home()); this.goal('', 0); this.go(async () => { await this.wait(2.0); if (P.slot === 3) await this.voice('n5', d6, { door: 1 }); }); this.go(async () => { await this.wait(22); if (!seen) this.goal('Odana dön.', 7); });
    await this.until(() => (lamps.on && her.on && this.sees(her.pos.x, her.pos.y + 0.05, her.pos.z, 0.42, 6.5)) || home()); seen = true; this.onLight = null; if (home()) { her.off(); this.noBells = false; this.goal('', 0); await this.home(); await this.log(2); g.save(3); return this.start(3); } audio.swell(0.8); lamps.left = Math.max(lamps.left, 16); const shp = () => her.pos;
    const look = this.act({ get x() { return shp().x; }, get y() { return shp().y + 0.06; }, get z() { return shp().z; }, r: 2.5, size: 0.2, label: 'Bak' }); look.catch(() => {}); let looked = false; look.then(() => { looked = true; }, () => {}); await this.until(() => looked || (!lamps.on)); if (looked) { await this.think('Nebahat Hanım’ın ayakkabıları.'); lamps.left = Math.min(lamps.left, 5.5); await this.think('Kırk gündür kapısının önündeydi.'); } this.drop(this.lastSpot);
    await this.until(() => !lamps.on); await this.wait(1.1); her.silent = false; her.freeze = false; her.walk(at + 1.6, { pace: 0.5, done: () => her.off() }); this.goal('Odana dön.', 7); this.noBells = false; await this.home(); her.off(); await this.log(2); g.save(3); this.start(3);
  }

  // ================================================================ 3. zil
  async ch3({ sub }) {
    const g = this.g, { player: P, lamps, live, audio, her, world: W } = g; if (sub === 'loop') return this.loop(); this.dur = 13; live.hang(live.bulbT, SOCKET.T3, 0, 3, 0.86); this.each(() => { live.bulbT.on(g.b.A[3] ?? 0); }); const again = (s) => () => this.caught(3, s);
    this.matches(); if (sub) { g.inv.match = 1; W.K.parts.kibrit.visible = false; } if (sub !== 'stairs') { await this.wake('00.20'); await this.bell(9, 3); this.think('Dokuz numara.', 'Dokuz numarada oturan yok.', 'Nebahat Hanım öleli kırk gün oldu.'); await this.wait(2.0); await this.rise(); this.goal('Dokuz numaraya çık.', 7); }
    else { P.set(0, Y(2), 0.9, Math.PI, 0); audio.scene('stairs'); this.goal('Dokuz numaraya çık. Karanlıkta karşılaşırsan duvara çekil.', 7); await this.fade(0, 1); }
    if (!sub) this.go(async () => { await this.until(() => P.y > Y(0) + 0.9); this.snd('kbell', -0.88, Y(-1) + 1.8, -2, { gain: 2.6, far: 1 }); }); // çıkmış olsa da zil bir daha çalar: aşağıda, boş odada
    // ilk karşılaşma
    await this.until(() => P.y > Y(2) + 0.7); her.body = true; her.onCatch = again('stairs'); her.place(4.75, -1); her.walk(0.3, { pace: 0.74, lethal: true, done: () => her.off() }); let hint = false; this.each(() => { if (!hint && her.on && her.d < 5.2) { hint = true; this.think('Duvara çekil. Yol ver.'); audio.swell(0.5); } return !her.on; }); her.onPass = () => audio.play('breath', { ...her.pos, y: her.pos.y + 1.1, gain: 0.5, her: true }); her.onBlock = () => { audio.play('breath', { ...her.pos, y: her.pos.y + 1.1, gain: 0.6, her: true }); this.think('Yol ver.'); };
    await this.until(() => P.slot === 5 && P.z < 1.6); this.each(() => { if (her.on && P.slot === 5 && her.n < 3 * NP) her.off(); return !her.on; });
    const dust = this.act({ x: 0, y: Y(5), z: 0.36, r: 2.3, size: 0.28, label: 'Bak' }); dust.then(() => this.think('Ayakkabılar burada duruyordu.', 'Ölenin ayakkabısı kapının önüne konur.'), () => {});
    await this.act({ x: 0.36, y: Y(5) + 1.02, z: -0.05, r: 1.5, size: 0.2, label: 'Kapıyı dene' }); this.snd('locked', 0.36, Y(5) + 1.0, 0); await this.wait(0.7); await this.think('Kilitli.');
    await this.act({ x: 0, y: Y(5) + 1.47, z: -0.05, r: 1.5, size: 0.14, label: 'Delikten bak' }); await this.peep(); this.goal('Aşağı in.', 6); this.go(() => this.heard());
    await this.until(() => P.slot === 2 && P.y < Y(2) + 0.04 && P.z < 1.5); await this.loop(true);
  }
  async peep() { // kapı deliği
    const g = this.g, { player: P, lamps, audio, her, fx, world: W } = g; this.talking = true; g.noPick = true; P.canMove = false; her.off(); await this.p(P.to({ x: 0, z: 0.28, yaw: 0, pitch: -0.05, h: 1.47 }, 0.9)); await this.fade(1, 2.6); if (lamps.on) lamps.off(true); audio.timer(false); lamps.dead = true; const keep = { x: P.x, z: P.z }; P.canLook = false; const door = W.flatDoor; W.showFlat = true; for (const c of [door.node]) c.visible = false; P.set(0, Y(5), -0.34, 0, -0.03); P.h = 1.47; g.setSheet(0); g.man.on = false; fx.peep = 1; fx.cover = 0; g.fov = 60; g.setFov(); g.exp = 7; g.expBias = 1.7; g.moon = 2.6; audio.scene('flat'); await this.fade(0, 1.6);
    await this.wait(2.6); for (let i = 0; i < 3; i++) { this.snd('push', -0.7, Y(5) + 1.3, -0.5, { gain: 2.4 }); await this.wait(0.14); this.snd('kbell', -0.88, Y(-1) + 1.8, -2, { gain: 4, far: 1 }); await this.wait(1.5); }
    await this.wait(0.9); this.snd('cloth', 0, Y(5) + 1.3, -0.5, { gain: 0.7 }); let t = 0; await this.until((dt) => { t += dt / 0.55; fx.cover = sm(t); return t >= 1; }); await this.wait(0.7); this.snd('breath', 0.05, Y(5) + 1.45, -0.5, { gain: 0.9 }); await this.wait(0.9); await this.voice('w1', { x: 0.06, y: Y(5) + 1.45, z: -0.45 }, { who: null, gap: 0.5 }); await this.voice('w2', { x: 0.06, y: Y(5) + 1.45, z: -0.45 }, { who: null, gap: 0.2 }); g.fx.fade = g.fx.fadeT = 1; await this.wait(0.25);
    fx.peep = 0; fx.cover = 0; for (const c of [door.node]) c.visible = true; W.showFlat = false; g.man.on = true; g.moon = 1; g.expBias = 1; P.set(0, Y(5), 0.95, 0, -0.05); P.h = 1.62; P.shake = 1.5; g.fov = 72; g.setFov(); audio.scene('stairs'); audio.play('gasp', { gain: 0.5 }); await this.fade(0, 2.4); P.canMove = P.canLook = true; g.noPick = false; lamps.dead = false; this.talking = false; await this.wait(1.2); for (let i = 0; i < 2; i++) { this.snd('kbell', -0.88, Y(-1) + 1.8, -2, { gain: 4, far: 1 }); await this.wait(1.6); }
  }
  // sonsuz merdiven: hep ikinci kat. Zil yukarıda çalıyor.
  async loop(cont = false) {
    const g = this.g, { player: P, lamps, live, audio, her, world: W } = g; this.dur = 11; her.off(); her.body = true; if (cont) W.exitOn = false; /* yakalanınca çıkış yerinde kalır, baştan oynanınca aranır */ W.loop(2); if (!cont) { P.set(0.2, Y(2), 0.9, Math.PI, 0); audio.scene('stairs'); await this.fade(0, 1); } her.onCatch = () => this.caught(3, 'loop'); her.onPass = () => audio.play('breath', { ...her.pos, y: her.pos.y + 1.1, gain: 0.5, her: true }); her.onBlock = () => { audio.play('breath', { ...her.pos, y: her.pos.y + 1.1, gain: 0.6, her: true }); this.think('Yol ver.'); };
    const seen = new Set([2]); let down = 0, last = 2, bellT = 9, hint = 0, told = 0, done = false, sent = 0, st = null; this.noBells = false; const strip = live.strip(-0.88, -999, 0, 1), fer = live.strip(0.88, -999, 0, 1); const room = () => { const k = W.exit ? W.exit.slot : -1; live.bulbK.g.position.y = k * D.H + SOCKET.K; live.book.position.y = k * D.H + BOOK.p[1] + D.H; };
    this.each((dt) => { if (done) return true; const s = P.slot, land = P.z < 1.6 && P.y - Y(s) < 0.05; if (land && s !== last) { if (!seen.has(s)) { seen.add(s); down++; } last = s; if (this.bells) for (const k in this.bells) if (k.endsWith('d')) delete this.bells[k]; } if (land && down >= 2 && !W.exitOn) W.exitOn = true;
      // çıkış hep bir üst katta: oyuncu göremezken yerini değiştir
      if (W.exitOn && (P.z < 1.6 && P.y - Y(s) < 0.05) && W.exit?.slot !== s + 1 && W.exit?.slot !== s) { W.setExit(s + 1); room(); strip.gap.position.y = Y(s + 1) + 0.0345; strip.fl.position.y = Y(s + 1) + 0.0035; strip.t = 1; }
      bellT -= dt; if (bellT <= 0) { const ex = W.exit ? W.exit.slot : s + 1; this.snd('kbell', -0.6, Y(ex) + 1.9, -2.0, { gain: 1, door: 1 }); bellT = bellT < -50 ? 9 : 2.0; if (++sent % 3 === 0) bellT = 11; }
      // arkasından iner
      if (down >= 1 && !her.on && !lamps.on && P.slot === s) { her.place(P.y / D.H + 1.55, -1); her.walk(P.y / D.H - 6, { pace: 0.86, lethal: true }); } if (her.on && her.n / NP < P.y / D.H - 1.7) her.off(); if (her.on && her.n / NP > P.y / D.H + 2.4 && !lamps.on) { her.place(P.y / D.H + 1.55, -1); her.walk(P.y / D.H - 6, { pace: 0.86, lethal: true }); }
      if (land && down >= 5 && down % 3 === 2 && told !== down && !this.talking) { told = down; this.think('Zil yukarıda çalıyor.'); } // hâlâ iniyorsa
      // dört numara
      if (land && down >= 2 && hint < (down >= 3 ? 2 : 1) && P.x > -0.3 && !this.talking) { hint++; const id = hint === 1 ? 'f5' : 'f6'; this.go(async () => { this.talking = true; fer.gap.position.y = Y(s) + 0.0345; fer.fl.position.y = Y(s) + 0.0035; fer.t = 0.8; try { await this.wait(0.5); await this.voice(id, { x: 0.88, y: Y(s) + 1.35, z: -0.35 }, { door: 1, who: id === 'f5' ? undefined : null }); } finally { this.talking = false; fer.t = 0; } }); }
      return false; });
    this.goal('Odana dön.', 5); this.doorLabel = 'Gir';
    await this.until(() => W.inK && P.z < -1.15); done = true; her.off(); this.doorLock = true; this.closeRoom(3.6); await this.until(() => W.roomDoor.a < 0.002, 3); live.dropStrip(strip); live.dropStrip(fer);
    const dy = Y(-1) - Y(W.K.slot); W.normal(); room(); P.y += dy; P.cy += dy; for (let i = 1; i <= 9; i++) { const q = W.K.parts['z' + i]; q.rotation.set(0, 0, i === 9 ? 0 : -1.5); q.updateMatrixWorld(true); } lamps.off(true); audio.timer(false); audio.scene('room'); await this.wait(1.6); await this.think('Yukarı çıktım.', 'Kendi kapıma geldim.'); await this.log(3); g.save(4); this.start(4);
  }
  // yakalanınca bakış yere düşer, ışık yanar: onun ayakkabıları, senin lastiklerin, burun buruna
  async caught(ch, sub) {
    const g = this.g, { player: P, audio, fx, her, lamps, live } = g; this.stop(); this.onLight = this.onDark = this.onDead = null; this.go(async () => {
      g.noPick = true; P.canMove = P.canLook = false; her.freeze = true; g.ui.prompt(''); g.ui.clearSubs(); const q = her.pos, v = P.lookAt(q.x, q.y, q.z), y = this.tread(P.x, P.y, P.z); let a = P.z, b = P.z; while (a > P.z - 0.24 && Math.abs(this.tread(P.x, P.y, a - 0.02) - y) < 0.01) a -= 0.02; while (b < P.z + 0.24 && Math.abs(this.tread(P.x, P.y, b + 0.02) - y) < 0.01) b += 0.02;
      audio.duck(0.25, 0.15); audio.play('ring', { gain: 1.3 }); P.shake = 2; fx.cold = 0.5; this.go(() => P.to({ yaw: v.yaw, pitch: -1.24, h: 1.46 }, 0.42)); await this.wait(0.62); g.fov = 50; g.setFov();
      const ry = b - a < 0.42 ? (Math.cos(v.yaw) >= 0 ? 0 : Math.PI) : v.yaw; const c = b - a < 0.42 ? (a + b) / 2 : P.z; live.show(live.rubber, P.x + Math.sin(ry) * 0.13, y, c + Math.cos(ry) * 0.13, ry); g.expBias = 1.4; lamps.dead = false; lamps.broken.clear(); lamps.only = (L, s) => s === P.slot; lamps.press(20); audio.timer(false); audio.play('relay', { gain: 1 }); g.exp = Math.min(g.exp, 1.6); fx.cold = 0; await this.wait(0.55); audio.voice('w4', null, { gain: 1 }); await this.wait(1.35); g.fx.fade = g.fx.fadeT = 1; lamps.off(); audio.play('relay', { gain: 1 }); await this.wait(1.2); await this.card('Zil çaldı. Çıkmadın.', 2.6); her.off(); audio.duck(1, 1); this.start(ch, false, sub); });
  }

  // ================================================================ 03.10
  async ch4() {
    const g = this.g, { player: P, lamps, live, audio, her, world: W, fx } = g; lamps.dead = true; this.noBells = true; this.doorLock = true; const st = live.strip(-0.88, ROOMY, 0, -1); her.body = false;
    await this.wake('03.10'); audio.radio('tune', 0.7); g.dial = 1; await this.wait(2.2); this.radioLight(1); for (const id of ['r1', 'r2', 'r3', 'r4', 'r5']) { await this.voice(id, RADIO, { radio: 1, gap: id === 'r4' ? 1.5 : id === 'r1' ? 1.0 : 0.8 }); if (id === 'r2') this.brown(0.72); if (id === 'r4') this.brown(0.45); }
    audio.radio('off'); this.radioLight(0); await this.wait(1.0); audio.play('pop', { x: ROOM.lamp[0], y: ROOMY + 1.95, z: ROOM.lamp[2], gain: 0.9 }); g.roomOn = false; live.bulbK.gu.uDead.value = 1; await this.wait(0.8); this.go(() => this.rise()); g.fireK = 0.62;
    await this.wait(2.6); // beş kat iner
    const drops = [[5.0, 3, 1.05, 2.6], [3.95, 3, 0.98, 2.8], [2.9, 4, 0.92, 3.2], [1.9, 4, 0.86, 4.0], [0.8, 5, 0.82, 5.6]]; her.visible = false; for (const [f, n, pc, vol] of drops) { her.place(f, -1); her.vol = vol; const k = her.n; her.walk(0, { pace: pc, n: k - n }); await this.until(() => her.n <= k - n); await this.wait(1.0); } her.visible = true;
    // sahanlıkta ışık kendiliğinden yanar
    audio.play('relay', { x: 0, y: ROOMY + 1.2, z: 0.3, door: 1, gain: 1 }); lamps.dead = false; lamps.press(999); audio.timer(true, 0.3); st.t = 1; await this.wait(1.9); her.off();
    const S = st.u.uS.value; for (const [i, x] of [[0, -0.085], [1, 0.075]]) { audio.play(i ? 'heel2' : 'heel', { x: -0.88 + x, y: ROOMY + 0.05, z: 0.3, gain: 4.2, her: true }); let t = 0; await this.until((dt) => { t += dt / 0.3; S.setComponent(i * 2, x + (1 - sm(t)) * 0.16); S.setComponent(i * 2 + 1, sm(t) * 0.94); return t >= 1; }); await this.wait(0.42); } audio.duck(0.25, 1.2); await this.wait(3.6);
    audio.duck(1, 0.1); this.go(() => this.bell(9, 3)); await this.wait(1.2); await this.allNines(); await this.wait(2.6);
    audio.play('pop', { x: 0, y: ROOMY + 2.5, z: 0.9, door: 1, gain: 1 }); lamps.off(true); lamps.dead = true; audio.timer(false); st.t = 0; S.y = S.w = 0; await this.wait(1.6);
    // eşikte
    live.show(live.shoeL, -0.88 - 0.062, ROOMY, 0.33); live.show(live.shoeR, -0.88 + 0.062, ROOMY, 0.33); this.doorLock = false; this.doorLabel = 'Aç'; this.holdDoor = true; g.bulbSpare = true; this.sill(); this.goal('Kapıyı aç.', 6); await this.until(() => W.roomDoor.a > 0.8); audio.swell(0.7); this.doorLock = true; await this.until(() => this.sees(-0.88, ROOMY + 0.05, 0.28, 0.5, 5), 7); await this.wait(0.8); await this.think('Ayakkabılar eşikte.', 'Burunları içeriye dönük.'); this.choice();
  }
  // eşikteki ayakkabıların üstünden geçilmez: alınana kadar kapıyı tutarlar
  sill() { const W = this.g.world; if (!W.extra.includes(this.blk)) W.extra.push((this.blk = { y: ROOMY, box: [-0.98, 0.20, -0.78, 0.46] })); }
  async choice() {
    const g = this.g, { player: P, live, audio, view, world: W } = g; this.sill(); this.goal('Yukarı çık. Ya da yat.', 9); let end = false;
    const bed = this.spot({ x: -1.5, y: ROOMY + 0.45, z: -2.9, r: 2.3, size: 0.5, hold: 1.8, label: 'Yat', act: () => { if (end) return; end = true; this.stop(); this.go(() => this.bad()); } });
    const A = this.act({ x: 1.76, y: ROOMY + 1.40, z: -1.12, r: 1.8, size: 0.16, label: 'Son ampulü al' }), B = this.act({ x: -0.88, y: ROOMY + 0.06, z: 0.24, r: 2.0, size: 0.2, label: 'Ayakkabıları al' });
    A.then(() => { g.inv.bulb = 1; audio.play('glass'); view.handN = 1; }, () => {}); B.then(() => { W.extra.splice(W.extra.indexOf(this.blk), 1); live.hide(live.shoeL, live.shoeR); g.inv.shoes = 1; audio.play('shoe'); view.shoesN = 1; }, () => {});
    this.each(() => { if (g.inv.bulb || end) return true; if (P.z > 0.2) { this.think('Ampulsüz çıkılmaz.'); return true; } return false; });
    await this.p(A); await this.p(B); this.drop(bed); end = true; g.save(5); this.S = null; await this.climb();
  }
  radioLight(v) { const m = this.g.world.K.parts.kadran; let t = 0, a = this.rl || 0; this.rl = v; const M = []; m.traverse((o) => { if (o.isMesh) M.push(o.material); }); this.each((dt) => { t += dt / 1.2; for (const x of M) x.uniforms.uEm.value = (a + (v - a) * sm(t)) * 1.5; return t >= 1; }); }
  brown(v) { const g = this.g; let t = 0; this.each((dt) => { t += dt; g.brown = t < 1.4 ? 1 - (1 - v) * (0.5 + 0.5 * Math.sin(t * 31)) * Math.sin(Math.min(1, t / 1.4) * Math.PI) : 1; return t >= 1.4; }); this.g.audio.play('hum', { x: 0, y: ROOMY + 1.9, z: -2.2, gain: 0.5 }); }
  async allNines() { // kartlar birer birer düşer, hepsinde 9 yazar
    const g = this.g, L = g.live, K = g.world.K; L.nines.g.visible = true; L.nines.g.position.set(BOARD.x, ROOMY + BOARD.y, BOARD.z);
    for (const i of [1, 5, 8, 3, 7, 2, 6, 4]) { const q = K.parts['z' + i], m = L.nineM[i - 1]; if (m.parent !== q) { q.add(m); m.position.set(-0.0012, -0.038, 0); m.rotation.set(0, -Math.PI / 2, 0); } m.visible = true; this.flap(i); await this.wait(0.17); }
  }

  // ================================================================ son çıkış
  async ch5({ sub }) {
    const g = this.g, { player: P, live, view, world: W, lamps } = g; lamps.dead = true; g.roomOn = false; g.fireK = 0.62; live.bulbK.gu.uDead.value = 1; P.set(-0.5, ROOMY, -1.1, 0.4, -0.2); this.noBells = true; W.roomDoor.a = W.roomDoor.t = 1.62; W.roomDoor.node.rotation.y = -W.roomDoor.hinge * 1.62; W.roomDoor.node.updateMatrixWorld(true); this.holdDoor = true; this.doorLock = true; g.audio.scene('room'); live.show(live.shoeL, -0.88 - 0.062, ROOMY, 0.33); live.show(live.shoeR, -0.88 + 0.062, ROOMY, 0.33); this.flapsUp(); await this.wait(0.4); this.go(() => this.fade(0, 0.9)); await this.choice();
  }
  async climb() {
    const g = this.g, { player: P, live, audio, view, world: W, lamps, b } = g; this.noBells = true; this.doorLock = true; lamps.dead = true; let told = false; this.onDead = () => { if (!told) { told = true; this.think('Otomatik ölmüş.'); } };
    this.goal('Dokuz numaraya çık.', 7); audio.scene('climb'); await this.until(() => P.z > 0.25); await this.wait(0.7); audio.play('filament', { gain: 0.5 }); g.bulbT = 0.24; this.each(() => { const f = P.y / D.H; g.bulbT = Math.max(g.bulbT, Math.min(1, 0.26 + 0.74 * c01((f + 0.6) / 5.4))); return this.noGrow; }); this.each(() => { if (P.y > Y(0) - 0.3) { this.holdDoor = false; return true; } return false; });
    // arkadan gelen çıplak ayaklar
    this.follow(); const conf = [[1, 'R', 'c1'], [2, 'R', 'c2'], [3, 'R', 'c3'], [4, 'L', 'c4']];
    for (const [k, side, id] of conf) { const d = W.doors.get(k + side); d.a = d.t = 0.20; d.node.rotation.y = -d.hinge * d.a; d.node.updateMatrixWorld(true); W.dirty = true; }
    for (const [k, side, id] of conf) { const d = W.doors.get(k + side), x = d.x; await this.until(() => this.at(x * 0.5, Y(k), 0.9, 1.5) || P.y > Y(k) + 0.8); if (P.y > Y(k) + 0.8) continue; this.go(async () => { await this.voice(id, { x, y: Y(k) + 1.35, z: -0.3 }, { door: 0.5 }); d.t = 0; d.v = 0.42; d.done = () => this.snd('latch', x, Y(k) + 1.0, 0, { gain: 0.7 }); this.snd('creak', x, Y(k) + 1.2, 0, { gain: 0.5 }); }); await this.until(() => P.y > Y(k) + 0.3, 60); }
    await this.until(() => P.slot === 5 && P.z < 2.2); await this.wait(0.5); const d9 = W.flatDoor; d9.t = 1.5; d9.v = 0.62; this.snd('creak', 0, Y(5) + 1.1, 0, { gain: 1 }); g.setSheet(1); await this.flat();
  }
  follow() { const g = this.g, P = g.player, path = [[P.x, P.y, P.z, 0]]; let L = 0, at = 0, n = 0; g.tail = { on: true }; this.each((dt) => { if (!g.tail?.on) return true; const e = path[path.length - 1], d = Math.hypot(P.x - e[0], P.z - e[2]); if (d > 0.04) { L += d; path.push([P.x, P.y, P.z, L]); if (path.length > 900) path.splice(0, 300); } const want = L - (P.still > 0.45 ? 1.25 : 1.85); if (want > at + 0.52 && P.y > ROOMY + 0.5) { at += 0.52; n++; let i = path.findIndex((q) => q[3] >= at); if (i < 1) return false; const a = path[i], b = path[i - 1], yaw = Math.atan2(-(a[0] - b[0]), -(a[2] - b[2])), s = n % 2 ? 1 : -1, y = this.tread(a[0], a[1], a[2]); g.audio.play('bare', { x: a[0], y: a[1] + 0.05, z: a[2], gain: 0.8, rate: 0.94 + Math.random() * 0.12 }); g.live.print(a[0] + Math.cos(yaw) * s * 0.07, y, a[2] - Math.sin(yaw) * s * 0.07, yaw, s < 0); } return false; }); }
  tread(x, y, z) { return this.g.treadY(x, y, z); }

  // ---------------------------------------------------------------- dokuz numaranın içi
  async flat() {
    const g = this.g, { player: P, live, audio, view, world: W, b, fx } = g, F = FLAT, Y5 = Y(5); g.moon = 1.35; await this.until(() => W.inN && P.z < -0.9); audio.scene('flat'); g.tail.on = false; this.goal('Ampulü tak.', 6); const ch = b.inst.find((m) => m.name === 'N9').parts.sandalye;
    await this.act({ x: 0.42, y: Y5 + 0.25, z: -4.30, r: 2.2, size: 0.35, label: 'Sandalyeyi kaldır' }); P.canMove = false; ch.visible = false; for (const c of ch.shadows || []) c.visible = false; const C = live.chair; live.show(C, 0.42, Y5 + 0.204, -4.30, 0.75); C.g.rotation.set(0, 0.75, Math.PI / 2, 'YXZ'); this.snd('chair', 0.3, Y5 + 0.1, -4.4); let t = 0; const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.75, Math.PI / 2, 'YXZ')), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), p0 = C.g.position.clone(), p1 = new THREE.Vector3(0, Y5, -4.52); await this.until((dt) => { t += dt / 1.5; const e = sm(t); C.g.position.lerpVectors(p0, p1, e); C.g.position.y += Math.sin(e * Math.PI) * 0.12; C.g.quaternion.slerpQuaternions(q0, q1, e); return t >= 1; }); this.snd('chair_set', 0, Y5, -4.5); W.extra.push({ y: Y5, box: [-0.2, -4.74, 0.2, -4.30] }); P.canMove = true;
    await this.act({ x: 0, y: Y5 + 0.5, z: -4.5, r: 2.1, size: 0.3, label: 'Sandalyeye çık' }); P.canMove = false; g.noPick = false; P.stand = 1; this.snd('chair_set', 0, Y5, -4.5, { gain: 0.5 }); await this.p(P.to({ x: 0, y: Y5, z: -4.22, h: 1.60, yaw: 0, pitch: 0.72 }, 1.7)); P.canLook = false; this.noGrow = true; view.shoesN = 0; g.reachAt = { x: 0, y: Y5 + SOCKET.N9, z: -4.6 }; let out = false, st = 0, sq = 0;
    await this.act({ x: 0, y: Y5 + SOCKET.N9, z: -4.6, r: 3, size: 1, any: true, hold: 11, keep: true, label: 'Ampulü tak', tick: (p, dt) => { g.reach = sm(p * 7); g.twist = (g.twist || 0) + dt; sq -= dt; if (sq <= 0) { sq = 0.8; audio.play('screw', { gain: 0.45, rate: 0.92 + Math.random() * 0.1 }); } if (!out && p > 0.13) { out = true; g.bulbT = 0; g.bulbPow *= 0.35; audio.play('filament', { gain: 0.9, rate: 0.7 }); audio.stopMusic('climb', 0.9); /* müzik de söner: yalnız çıplak ayaklar kalır */ this.go(() => this.enters()); } } });
    audio.play('glass', { gain: 0.4 }); await this.until(() => this.seated, 14); await this.wait(0.9); live.hang(live.bulbN, SOCKET.N9, 0, 5, -4.6); view.handN = 0; g.reach = 0; g.hands.empty = true; audio.play('filament', { gain: 0.8 }); g.expK = 1.6; let k = 0; this.each((dt) => { k += dt; const w = k < 0.9 ? (Math.sin(k * 23) > 0.2 ? 0.25 + k * 0.4 : 0.04) : 1; b.flat.bulb = b.flat.bulb + (w - b.flat.bulb) * (1 - Math.exp(-dt * 22)); if (this.bulbFade !== undefined) b.flat.bulb *= this.bulbFade; live.bulbN.on(b.flat.bulb); return false; }); audio.scene('lit'); await this.wait(1.5); P.canLook = true; await this.wait(0.4); await this.p(P.to({ z: -3.95, h: 1.62, pitch: -0.05 }, 1.5)); P.stand = 0; P.canMove = true;
    await this.until(() => this.sees(F.chair[0], Y5 + 0.9, F.chair[2], 0.40, 6)); audio.swell(0.45); view.shoesN = 1; await this.wait(1.6);
    await this.act({ x: F.feet[0], y: Y5 + 0.1, z: F.feet[2], r: 2.3, size: 0.45, label: 'Ayakkabılarını ver' }); P.canMove = false; const yon = (x, z, tx, tz) => Math.atan2(x - tx, z - tz); await this.p(P.to({ x: 0.30, z: -4.10, h: 0.92, yaw: yon(0.30, -4.10, F.feet[0] - 0.03, F.feet[2] + 0.05), pitch: -0.86 }, 2.1)); /* baş önde, göz ayakkabılarda */ view.shoesN = 0; const fy = F.chair[3] + Math.PI, fx0 = F.feet[0], fz0 = F.feet[2]; for (const [i, it] of [[-1, live.shoeL], [1, live.shoeR]]) live.show(it, fx0 + Math.cos(fy) * i * 0.062, Y5, fz0 - Math.sin(fy) * i * 0.062, fy); this.snd('shoe', fx0, Y5 + 0.05, fz0); await this.wait(1.4);
    g.ui.say('Hakkını helal et, Nebahat Hanım.', { dur: 3.6 }); await this.wait(3.3); await this.p(P.to({ yaw: yon(0.30, -4.10, 1.10, -5.45), pitch: -0.16 }, 3.1)); /* bakış ağır ağır kalkar */ await this.wait(0.8); await this.voice('w3', { x: F.chair[0], y: Y5 + 1.05, z: F.chair[2] }, { who: null, gap: 0.6 });
    audio.play('exhale', { x: F.chair[0], y: Y5 + 0.9, z: F.chair[2], gain: 0.8 }); this.snd('cloth', F.chair[0], Y5 + 0.7, F.chair[2], { gain: 0.8 }); t = 0; await this.until((dt) => { t += dt / 3.4; g.setSheet(1 - Math.pow(1 - c01(t), 1.7)); return t >= 1; }); await this.wait(2.2); // sabah
    audio.scene('dawn'); t = 0; this.bulbFade = 1; this.go(async () => { await this.wait(1.6); await this.p(P.to({ x: 0.10, z: -3.58, h: 1.27, yaw: yon(0.10, -3.58, 0.98, -5.30), pitch: -0.34 }, 9)); }); /* bir adım geri: boş koltuk, önünde ayakkabıları */ await this.until((dt) => { t += dt / 11; const e = sm(t); b.flat.sun = e; G.uDawn.value = e; live.sunK = sm((t - 0.25) / 0.75); g.moon = 1.35 + e * 1.3; g.dawnTint = e; return t >= 1; }); this.goal('', 0); await this.wait(3.0); await this.fade(1, 0.5); this.bulbFade = undefined; await this.good();
  }
  async enters() { // içeri giren çıplak ayaklar, koltuğun yayları
    const g = this.g, a = g.audio, Y5 = Y(5); this.seated = false; await this.wait(0.7); const pts = [[0, 0.5], [0.05, -0.1], [0.0, -0.75], [-0.05, -1.4], [0.05, -2.0], [0.0, -2.65], [0.35, -3.2], [0.75, -3.65], [1.05, -4.15], [1.12, -4.7]]; for (const [x, z] of pts) { a.play('bare', { x, y: Y5 + 0.05, z, gain: 1.5, rate: 0.88 + Math.random() * 0.08 }); await this.wait(0.78 + Math.random() * 0.12); } await this.wait(0.5); g.setSheet(0); this.snd('armchair', FLAT.chair[0], Y5 + 0.5, FLAT.chair[2], { gain: 1.1 }); await this.wait(0.5); this.snd('cloth', FLAT.chair[0], Y5 + 0.8, FLAT.chair[2], { gain: 0.6 }); await this.wait(1.3); this.seated = true;
  }

  // ================================================================ sonlar
  async good() { // sabah: gece yarım kalan satır tamamlanır, sonra kırk gündür boş duran yere çentik
    const g = this.g, { player: P, live, audio, world: W } = g, T = INK[6]; this.tasks.length = 0; g.resetScene(); W.normal(); this.flapsUp(); live.page(5); g.noPick = true; P.canMove = P.canLook = false; g.in.enabled = true; g.roomOn = false; g.b.room.bulb = 0; g.roomLv = 0; this.goal('', 0); g.moon = 9; G.uMoon.value.setRGB(0.95, 0.97, 0.92); g.fireK = g.fireLv = 0.35; g.expBias = 1.75; g.fx.day = 0.4; P.stand = 1; P.set(DESK.x - 0.02, ROOMY, DESK.z, -Math.PI / 2, -1.02); P.h = DESK.h + 0.05; g.fov = 48; g.setFov(); g.exp = 1.6; audio.scene('morning'); W.K.parts.kalem.visible = false; live.handW.g.visible = true; this.penAt = null; this.pen(...OFF, 0, 0.06); await this.wait(0.8); await this.fade(0, 0.7);
    await this.wait(1.2); await this.ink(5); await this.wait(0.3); this.go(() => P.to({ x: DESK.x + 0.045, h: DESK.h - 0.075, pitch: -1.10 }, 6)); await this.pen(T[1] + 7, T[2] + 2, 1.5, 0.008); await this.wait(1.9); await this.ink(6, 1.7); await this.wait(0.5); await this.pen(...OFF, 1.7, 0.06); await this.wait(3.2); await this.fade(1, 0.6); G.uMoon.value.setRGB(0.10, 0.17, 0.30); g.fov = 72; g.setFov(); await this.wait(0.6); await this.friday();
  }
  // mevlit: dokuz numaranın önünde bütün apartmanın ayakkabıları. Kapı önündeki ayakkabı bu kez yokluk değil, içeride insan demek
  async friday() {
    const g = this.g, { player: P, live, audio, world: W, b, fx } = g, Y5 = Y(5); this.tasks.length = 0; /* dokuz numaranın ampulü gündüze sızmasın */ g.resetScene(); this.goal('', 0); W.last(); { const u = W.N9.u; u.uWin.value[0].set(0, 0.5, Y5 + 1.03, 1.03); u.uWin.value[1].w = 0; u.uWinZ.value.x = -2.655; u.uWinK.value = 0.07; } // kapıda yansıyan, arkadaki pencere değil tülün kendisi
    this.common(); this.noBells = this.doorLock = true; g.noPick = true; g.man.on = false; g.moon = 3.4; G.uMoon.value.setRGB(0.96, 0.99, 1.09); G.uDawn.value = 1; b.day = 3.4; b.door9 = 2.1; b.flat.sun = 1; b.flat.moon = 26; fx.day = 1; g.expBias = 1.55; live.veil.visible = true; for (const k of ['sandalye', 'ortu']) { const q = W.N9.parts[k]; q.visible = false; for (const c of q.shadows || []) c.visible = false; }
    P.set(-0.90, Y(4) + D.HH, 4.72, 0, 0.16); P.canMove = P.canLook = false; g.exp = 1.3; audio.scene('friday'); await this.card('Cuma, ikindiden sonra.', 2.6); { let a = 1.2, b = 0.8; this.each((dt) => { if (fx.white > 0.9 || fx.fade > 0.5) return false; if ((a -= dt) <= 0) { a = 1.1 + Math.random() * 3.2; this.snd('spoon', (Math.random() - 0.5) * 2.4, Y5 + 0.7, -3.6 - Math.random() * 2, { gain: 0.5 + Math.random() * 0.5 }); } if ((b -= dt) <= 0) { b = 0.5 + Math.random() * 1.9; this.snd('drip', (Math.random() - 0.5) * 1.2, Y(4) + D.HH + 0.6, D.ZD - 0.05, { gain: 0.4 + Math.random() * 0.6 }); } return false; }); } await this.fade(0, 0.55); await this.wait(0.6); P.canMove = P.canLook = true; P.slow = 0.82; g.noPick = false; W.extra.push({ y: Y(4) + D.HH, box: [D.G, 3.70, D.X, 3.98] }); let said = false; this.each(() => { if (!said && P.x > 0.35 && P.z < 4.25 && P.y < Y(4) + D.HH + 0.1) { said = true; this.think('Başlamak üzereler.'); } return said; });
    await this.until(() => P.y > Y5 - 0.02 && P.z < 1.5); const off = this.act({ x: GAP[0], y: Y5 + 0.05, z: GAP[1], r: 2.1, size: 0.34, label: 'Ayakkabılarını çıkar' }); this.each(() => { if (this.bare) return true; if (P.z < 0.16) { P.z = 0.16; P.vz = 0; } return false; }); this.bare = false; // ayakkabıyla girilmez
    await off; this.bare = true; P.canMove = false; const lk = P.lookAt(GAP[0], Y5, GAP[1] - 0.1); P.stand = 1; await this.p(P.to({ x: 0.16, z: 1.02, h: 1.02, yaw: lk.yaw, pitch: -0.95 }, 1.2)); audio.play('shoe', { x: GAP[0], y: Y5 + 0.05, z: GAP[1], gain: 1 }); live.show(live.rubber, GAP[0], Y5, GAP[1], Math.PI); await this.wait(1.3); await this.p(P.to({ h: 1.62, yaw: 0, pitch: -0.03 }, 1.3)); P.stand = 0; P.canMove = true; audio.socks = true; audio.music('esik', { fade: 0.4 });
    await this.until(() => P.z < -0.06); P.canMove = false; P.stand = 1; this.go(() => P.to({ x: 0, z: -1.5, yaw: 0, pitch: 0 }, 3.4)); let t = 0; await this.until((dt) => { t += dt / 2.6; g.fx.white = sm(t); return t >= 1; }); audio.duck(0, 2.4); await this.wait(1.4); fx.fade = fx.fadeT = 1; g.fx.white = 0; await this.wait(1.0);
    G.uMoon.value.setRGB(0.10, 0.17, 0.30); audio.duck(1, 0.3); await this.card('Zil çaldı. Çıktın.', 5, 'end'); g.S.done |= 1; g.saveAll(); await this.credits(true);
  }
  async bad() {
    const g = this.g, { player: P, live, audio, world: W, lamps } = g; g.noPick = true; P.canMove = false; P.stand = 1; this.goal('', 0); await this.p(P.to({ x: -1.2, z: -2.6, h: 0.72, yaw: Math.PI * 1.035, pitch: 0.27 }, 2.4)); /* kapı ortada, askıdaki palto kenarda */ await this.wait(0.8); await this.think('Sabah çıkarım.'); await this.fade(1, 0.5); await this.wait(1.2); const B = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 3; i++) { audio.play('kbell', { gain: 0.55 }); await this.wait(2.0); } await this.wait(1.0); g.her.visible = false; for (let i = 0; i < 9; i++) { audio.play(i % 2 ? 'heel2' : 'heel', { x: -0.6, y: P.y + 1.4 + i * 0.75, z: 2.6, gain: 1.8 + i * 0.25, her: true }); await this.wait(i % 2 ? 0.72 : 0.42); } await this.wait(1.6);
    g.resetScene(); W.normal(); P.canMove = P.canLook = false; P.set(-0.40, ROOMY, 1.52, 0.30, -0.36); P.h = 1.30; this.noBells = true; g.man.on = false; live.show(live.rubber, -0.88, ROOMY, 0.40); const W2 = this.hideSlip(); lamps.press(999); g.exp = 1.1; audio.scene('stairs'); await this.card('Sabah.', 2.2); await this.fade(0, 0.7); await this.wait(1.4); this.go(() => this.zoom(50, 6.5)); await this.p(P.to({ x: -0.68, z: 1.14, h: 1.0, yaw: 0.26, pitch: -0.74 }, 6.5)); /* kendi kapısının önünde, kendi lastikleri */ await this.wait(1.0); lamps.off(); await this.wait(1.4); g.fx.fade = g.fx.fadeT = 1; g.fov = 72; g.setFov(); await this.wait(0.8); await this.card('Zil çaldı. Çıkmadın.', 5, 'end'); g.S.done |= 2; g.saveAll(); await this.credits(false);
  }
  hideSlip() { /* kapı önündeki terlikler B modülünde sabit; rahatsız etmez */ }
  async credits(good) {
    const g = this.g, ui = g.ui, R = ui.el('roll'); g.in.enabled = true; g.noPick = true; const page = async (h, s = 4.4) => { R.innerHTML = h; void R.offsetWidth; R.classList.add('on'); let sk = false; await this.until((dt, k) => { if (k > 0.8 && g.in.useEdge) sk = true; return sk; }, s); R.classList.remove('on'); await this.wait(sk ? 0.6 : 1.3); }; ui.on('credits', true);
    await page('<small>EŞİK</small>kırkıncı gece'); await page('<small>Merdiven, ışık, ses, söz</small>Hepsi bu oyun için sıfırdan yapıldı.<br>Görüntü Three.js ile çiziliyor.', 4.6); await page('<small>Sesler</small>Piper, Fahrettin ve Fettah (CC0)<small style="margin-top:1em">Yazı karakterleri</small>Jost, Spectral (OFL)', 4.6); if (!good) await page('Başka bir son daha var.', 3.6); await page('<b>Bu gece, yan&nbsp;dairenin zilini&nbsp;çalın.</b>', 6); g.S.ch = good ? 1 : 5; g.saveAll(); ui.on('credits', false); g.title();
  }
}
