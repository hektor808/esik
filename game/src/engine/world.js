// Apartmanın oynanan hâli: hangi kat nerede, hangi kapı açık, nereye basılır, neye çarpılır.
import * as D from '../world/dims.js';
import { ORDER, SLOT, solids } from '../world/modules.js';

const { H, HH, X, Z0, Z1, ZA, ZB } = D;
export const slotOf = (y) => Math.floor((y + 0.05) / H);
export function ground(x, y, z) { const b = z < ZA ? 0 : x >= 0 ? D.rampUp(z) : D.rampDown(z); return Math.round((y - b) / H) * H + b; }
export const onStairs = (z) => z > ZA + 0.05 && z < ZB - 0.05;

const cache = {}; const solidsOf = (n) => (cache[n] ||= solids(n));

export class World {
  constructor(building) { this.b = building; this.stair = new Map(); this.K = this.N9 = this.exit = null; this.doors = new Map(); this.mode = 'normal'; this.extra = []; this.slot = 99; }

  // iki takım kat baştan kurulur, sonra yalnızca değiştirilir
  prepare() {
    const b = this.b, N = { stair: new Map(), doors: new Map(), inst: [] }, L = { stair: new Map(), doors: new Map(), inst: [] };
    const put = (S, name, slot) => { const m = b.add(name, slot); S.stair.set(slot, m); S.inst.push(m); for (const p of ['L', 'R', 'C']) if (m.parts[p]) S.doors.set(slot + p, this.door(slot, p, m)); return m; };
    for (const n of ORDER) put(N, n, SLOT[n]); this.K = b.add('K', -1); this.N9 = b.add('N9', 5); N.inst.push(this.K, this.N9);
    for (let i = -2; i <= 2; i++) put(L, 'T2', 60 + i); L.inst.push(this.K);
    const e = b.add('B', 60); e.partial = true; for (const c of [...e.group.children]) if (c !== e.parts.L && c !== e.parts.PL && c !== e.parts.kasa) e.group.remove(c); for (const c of [...e.casters.children]) if (!e.parts.L.shadows?.includes(c)) e.casters.remove(c); this.exitB = { e, d: this.door(60, 'L', e) }; L.inst.push(e);
    const low = [1, 2, 3], E = { stair: new Map(low.map((k) => [k, N.stair.get(k)])), doors: new Map(), inst: [...low.map((k) => N.stair.get(k)), this.N9] }; put(E, 'T4S', 4); put(E, 'SON', 5); // son sahne: gündüz, kapı açık; korkuluktan aşağı bakınca alt katlar yerinde
    this.sets = { normal: N, loop: L, son: E }; this.use('normal');
  }
  door(slot, p, m) { return { m, part: p, node: m.parts[p], hinge: m.parts[p].def.hinge, a: 0, t: 0, v: 2.2, slot, x: p === 'L' ? -D.DOOR.x : p === 'R' ? D.DOOR.x : 0, get y() { return m.y; } }; }
  use(mode) {
    const S = this.sets[mode], b = this.b; for (const q of Object.values(this.sets)) for (const m of q.inst) { b.group.remove(m.group); b.casters.remove(m.casters); } for (const m of S.inst) { b.group.add(m.group); b.casters.add(m.casters); } b.inst = S.inst; this.stair = S.stair; this.doors = S.doors; this.mode = mode; this.slot = 99; this.dirty = true;
    for (const d of this.doors.values()) { d.a = d.t = 0; d.done = d.pre = null; d.node.rotation.y = 0; } const x = this.exitB.d; x.pre = null; x.a = x.t = 0; x.node.rotation.y = 0;
  }
  normal() { this.setExit(null); this.use('normal'); this.b.place(this.K, -1); this.b.place(this.N9, 5); for (const d of this.doors.values()) d.node.updateMatrixWorld(true); }
  // son sahne: dokuz numaranın önü, kapı ardına kadar açık
  last() { this.setExit(null); this.use('son'); this.b.place(this.N9, 5); this.b.place(this.K, -99); const d = this.flatDoor; d.a = d.t = 1.5; d.node.rotation.y = -d.hinge * d.a; d.node.updateMatrixWorld(true); }
  // sonsuz merdiven: oyuncunun çevresindeki her kat ikinci kat
  loop(slot) { this.use('loop'); this.exit = null; this.exitB.e.group.visible = false; this.b.place(this.K, -99); this.b.place(this.exitB.e, -99); this.follow(slot, true); }
  follow(slot) { // kopyaları oyuncuyla taşı
    if (this.mode !== 'loop') return;
    for (const [s, m] of [...this.stair]) if (Math.abs(s - slot) > 2) {
      let t = slot + ((((s - slot + 2) % 5) + 5) % 5) - 2; if (this.stair.has(t)) { for (t = slot - 2; t <= slot + 2 && this.stair.has(t); t++); if (t > slot + 2) continue; }
      if (this.exit?.slot === s) this.setExit(null);
      this.stair.delete(s); this.stair.set(t, m); this.b.place(m, t);
      for (const p of ['L', 'R']) { const d = this.doors.get(s + p); if (!d) continue; this.doors.delete(s + p); d.slot = t; d.a = d.t = 0; d.node.rotation.y = 0; this.doors.set(t + p, d); }
    }
  }
  // çıkış: kapıcı dairesinin kapısı, üst katta, sol kapının yerinde
  setExit(slot) {
    if ((this.exit?.slot ?? null) === slot) return; const B = this.exitB;
    if (this.exit) { const { m, old, slot: s } = this.exit; m.parts.L.visible = m.parts.PL.visible = true; for (const c of m.group.children) if (c.userData.mat === 'void') c.visible = true; this.doors.set(s + 'L', old); this.exit = null; B.e.group.visible = false; this.b.place(this.K, -99); this.b.place(B.e, -99); }
    if (slot === null) return; const m = this.stair.get(slot); if (!m) return;
    const old = this.doors.get(slot + 'L'); m.parts.L.visible = m.parts.PL.visible = false; for (const c of m.group.children) if (c.userData.mat === 'void') c.visible = false;
    B.d.slot = slot; B.d.a = B.d.t = 0; B.d.node.rotation.y = 0; this.b.place(B.e, slot); B.e.group.visible = true; this.doors.set(slot + 'L', B.d); this.b.place(this.K, slot); this.exit = { slot, m, e: B.e, old };
  }

  get roomDoor() { return this.K && this.doors.get(this.K.slot + 'L'); }
  get flatDoor() { return this.mode === 'loop' ? null : this.doors.get('5C'); }

  // oyuncu çevresindeki engeller
  colliders(x, y, z, out) {
    out.length = 0; const s = slotOf(y), m = this.stair.get(s), inRoom = z < -0.13;
    if (inRoom && this.K && this.K.slot === s && m?.name !== 'G') out.push(...solidsOf('K')); else if (inRoom && this.mode !== 'loop' && this.N9.slot === s) out.push(...solidsOf('N9'));
    if (m) {
      if (this.exit?.slot === s) { for (const c of solidsOf(m.name)) if (!(c[1] === -0.25 && c[0] === -X)) out.push(c); out.push([-X, -0.25, -1.33, 0.02], [-0.43, -0.25, X, 0.02]); } else out.push(...solidsOf(m.name));
      for (const p of ['L', 'R', 'C']) { const d = this.doors.get(s + p); if (!d) continue; const w = D.DOOR.w / 2; if (d.a < 0.9) out.push([d.x - w, -0.25, d.x + w, 0.0]); else { const h = d.x + d.hinge * w; out.push([h - 0.06, -0.95, h + 0.06, 0]); } }
    }
    for (const e of this.extra) if (Math.abs(e.y - y) < 1.2) out.push(e.box);
    for (let i = out.length - 1; i >= 0; i--) if (out[i].length > 4 && y - s * H > out[i][4]) out.splice(i, 1);
    return out;
  }

  // Hareket eden kanadın yolundaki oyuncu yumuşakça kenara çekilir. Kapının engeli belirli bir açıda bir karede belirir; bu olmadan eşikte duranı yarım adım sıçratıyordu.
  aside(d, v, dt, p) {
    if (p.stand || p.tw || slotOf(p.y) !== d.slot) return; const r = p.r + 0.005, w = D.DOOR.w / 2, step = (to, q) => (to - q) * Math.min(1, dt / Math.max(dt, Math.abs(d.a - 0.9) / v - 0.02));
    if (d.t < d.a && d.a > 0.9) { if (Math.abs(p.x - d.x) < w + r && p.z > -0.25 - r && p.z < r) p.z += step(p.z > -0.125 ? r : -0.25 - r, p.z); } // kapanıyor: eşikten
    else if (d.t > d.a && d.a < 0.9 && p.z < -0.25 && p.z > -0.95 - r) { const h = d.x + d.hinge * w, k = p.x < h ? -1 : 1; if (Math.abs(p.x - h) < 0.06 + r) p.x += step(h + k * (0.06 + r), p.x); } // açılıyor: kanadın yaslanacağı yerden
  }
  update(dt, p, audio) {
    // kapılar
    for (const d of this.doors.values()) {
      if (d.a === d.t) continue; const dir = Math.sign(d.t - d.a), rem = Math.abs(d.t - d.a), v = d.v * (0.25 + 0.75 * Math.min(1, rem * 1.6)) * (d.t === 0 && rem < 0.12 ? 1.5 : 1);
      if (d.pre && d.t === 0 && rem < d.pre[0]) { const f = d.pre[1]; d.pre = null; f(); } // çarpma sesi, kanat değmeden kalkar ki tam değdiği anda duyulsun
      d.a += dir * v * dt; if ((d.t - d.a) * dir <= 0) { d.a = d.t; d.done?.(); d.done = null; } d.node.rotation.y = -d.hinge * d.a; d.node.updateMatrixWorld(true); this.dirty = true; this.aside(d, v, dt, p);
    }
    { const q = this.K?.parts.kapi, d = this.roomDoor; if (q && d && q.rotation.y !== d.node.rotation.y) { q.rotation.y = d.node.rotation.y; q.updateMatrixWorld(true); } } // odanın içinden görünen yüz
    // görünürlük
    const s = slotOf(p.y), rd = this.roomDoor, fd = this.flatDoor, inK = this.K && p.z < -0.2 && this.K.slot === s && this.stair.get(s)?.name !== 'G', inN = this.mode !== 'loop' && p.z < -0.2 && this.N9.slot === s;
    if (this.K) this.K.group.visible = inK || (rd ? rd.a > 0.002 : false); if (this.N9 && this.mode !== 'loop') this.N9.group.visible = !!(inN || (fd && fd.a > 0.002) || this.showFlat);
    const shut = (inK && rd && rd.a < 0.002) || (inN && fd && fd.a < 0.002); this.inK = inK; this.inN = inN; this.shut = shut;
    for (const [k, m] of this.stair) { const dist = Math.abs(k - s); m.group.visible = shut ? k === s : dist <= 3 || this.seeAll || Math.abs(p.pitch) > 0.6; /* dik bakınca kuyunun dibi, tepesi görünür */ if (m.ro !== dist) { m.ro = dist; m.group.traverse((o) => { if (o.isMesh && !o.material.transparent) o.renderOrder = dist; }); } }
    // odadayken sahanlığın kapı arkası boşluğu, kapı kapalıyken çerçeve ve eşikten başka her şeyi çizilmez: duvarın hemen gerisinde kenarından görünen yüzeyler yumuşatmada duvardan sızıyordu
    const m = this.stair.get(s), az = shut ? 2 : inK || inN ? 1 : 0; if (m !== this.az?.[0] || az !== this.az?.[1]) { for (const [q, k] of [this.az || [], [m, az]]) if (q) for (const c of q.group.children) if (c.isMesh) { const { mat: t, sag } = c.userData, bos = t === 'void' && this.exit?.m === q; c.visible = !bos && (q !== m || !az || (!sag && t !== 'void' && (az < 2 || t === 'frame' || t === 'marble'))); } this.az = [m, az]; }
    if (this.exit) this.exit.e.group.visible = this.exit.m.group.visible;
    if (s !== this.slot) { this.slot = s; this.follow(s); this.onSlot?.(s); }
  }
}

// --- onun yolu: tırabzan boyunca, tek boyutlu. Birim: kat. 0 = n. katın sahanlığı, 0.5 = ara sahanlık
const R = 0.60, pts = [];
{
  const P = (x, z) => pts.push([x, z]); const arc = (cz, a0, a1, rz) => { for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; P(Math.cos(a) * R, cz + Math.sin(a) * rz); } };
  P(0, 1.18); arc(1.52, -Math.PI / 2 + 0.2, 0, 0.34); P(R, ZA); P(R, ZB); arc(4.24, 0, Math.PI, 0.36); P(-R, ZB); P(-R, ZA); arc(1.52, Math.PI, Math.PI * 1.5 - 0.2, 0.34); P(0, 1.18);
}
const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
export const PATH_LEN = cum[cum.length - 1];
// s: kat cinsinden konum (örn. 3.25). dönen: konum, yukarı yönü (birim, xz)
export function pathAt(s, out = {}) {
  const k = Math.floor(s), t = (s - k) * PATH_LEN; let i = 1; while (i < cum.length - 1 && cum[i] < t) i++;
  const f = (t - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = pts[i - 1], b = pts[i], x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  out.x = x; out.z = z; out.dx = (b[0] - a[0]) / l; out.dz = (b[1] - a[1]) / l; out.y = k * H + (x >= 0 ? D.rampUp(z) : H + D.rampDown(z)); if (x >= 0 && f >= 0 && z < ZA) out.y = k * H; return out;
}
// basamak ortalarına oturan ayak yerleri (bir kat için s değerleri, artan)
export const PLANTS = (() => {
  const L = [], at = (x, z) => { let best = 0, bd = 1e9; for (let i = 0; i <= 2000; i++) { const p = pathAt(i / 2001); const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i / 2001; } } return best; };
  L.push(0.0); L.push(at(0.48, 1.34)); for (let i = 0; i < D.STEPS - 1; i++) L.push(at(R, Z0 + (i + 0.5) * D.TREAD)); L.push(at(0.52, 4.42)); L.push(0.5); L.push(at(-0.52, 4.42)); for (let i = D.STEPS - 2; i >= 0; i--) L.push(at(-R, Z0 - D.TREAD + (i + 0.5) * D.TREAD + D.TREAD)); L.push(at(-0.48, 1.34)); return L;
})();
// basamak yüksekliği: ayakkabının bastığı düz yüzey
export function treadY(x, y, z) {
  if (z <= Z0 - (x < 0 ? D.TREAD : 0) || z >= Z1 + (x > 0 ? D.TREAD : 0)) return Math.round(y / HH) * HH;
  const k = Math.round((y - (x >= 0 ? D.rampUp(z) : D.rampDown(z))) / H) * H;
  if (x >= 0) { const i = Math.min(D.STEPS - 1, Math.floor((z - Z0) / D.TREAD) + 1); return k + i * D.RISE; }
  const i = Math.min(D.STEPS - 1, Math.floor((z - (Z0 - D.TREAD)) / D.TREAD)); return k - i * D.RISE;
}
