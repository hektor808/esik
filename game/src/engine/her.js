// Nebahat Hanım. Karanlıkta iner, tırabzanı bırakmaz, yüzüğü demire değer. Işıkta durur; yalnızca ayakkabıları görünür.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { PROPS } from '../world/props.js';
import { PLANTS, pathAt, treadY } from './world.js';

export const NP = PLANTS.length; // kat başına ayak yeri
const plant = (n) => { const k = Math.floor(n / NP), i = ((n % NP) + NP) % NP; return k + PLANTS[i]; };
export const nAt = (floor) => { let best = 0, bd = 9; const k = Math.floor(floor), f = floor - k; PLANTS.forEach((s, i) => { if (Math.abs(s - f) < bd) { bd = Math.abs(s - f); best = i; } }); if (1 - f < bd) return (k + 1) * NP; return k * NP + best; };
export class Her {
  constructor(g) {
    this.g = g; this.on = false; this.feet = [{ x: 0, y: 0, z: 0, yaw: 0, up: 0 }, { x: 0, y: 0, z: 0, yaw: 0, up: 0 }]; this.n = 0; this.goal = 0; this.pace = 1.1; this.t = 0; this.ph = 0; this.lethal = false; this.body = false; this.tmp = {}; this.freeze = false; this.linger = 0; this.passed = false; this.near = 0; this.silent = false; this.visible = true; this.grace = 0; this.ring = 0; this.vol = 1; this.block = 0;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(PROPS.lady_body.pos, 3)); geo.setIndex(new THREE.BufferAttribute(PROPS.lady_body.idx, 1)); this.cast = new THREE.Group(); this.mesh = new THREE.Mesh(geo); this.mesh.frustumCulled = false; this.cast.add(this.mesh); this.cast.visible = false; this.center = new THREE.Vector3(); this.alpha = 0;
  }
  target(n, dir, side, o) { const p = pathAt(plant(n), this.tmp), lx = dir * p.dz, lz = -dir * p.dx, w = side * 0.062; o.x = p.x - lx * w; o.z = p.z - lz * w; o.y = treadY(p.x, p.y, p.z); o.yaw = Math.atan2(-p.dx * dir, -p.dz * dir) + side * 0.07; return o; }
  place(floor, dir = -1, split = 0) { // split: bir ayak sonraki basamakta
    this.n = nAt(floor); this.dir = dir; this.ph = 0; this.t = 0; this.goal = this.n; for (const i of [0, 1]) this.target(this.n + (split && i === 0 ? dir : 0), dir, i ? 1 : -1, this.feet[i]); this.feet[0].up = this.feet[1].up = 0; this.on = true; this.passed = false; this.linger = this.block = 0; this.cy = this.feet[1].y; this.update(0, 0); return this;
  }
  walk(floor, { pace = 1.1, lethal = false, done = null, wait = 0, n = null } = {}) { this.goal = n ?? nAt(floor); // n: doğrudan ayak yeri sırası
    this.pace = pace; this.lethal = lethal; this.done = done; this.dir = this.goal < this.n ? -1 : 1; this.t = -wait; this.on = true; return new Promise((r) => { this.res = r; }); }
  off() { this.on = this.silent = false; this.visible = true; this.vol = 1; this.lethal = false; this.body = false; this.cast.visible = false; this.g.live.hide(this.g.live.shoeL, this.g.live.shoeR); this.near = 0; this.res = null; this.freeze = false; this.g.shadows?.off(0); this.g.shadows?.off(1); }
  get pos() { const a = this.feet[0], b = this.feet[1]; return { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y), z: (a.z + b.z) / 2 }; }
  lit() { const b = this.g.b, s = Math.floor((this.pos.y + 0.05) / D.H), z = this.pos.z, half = this.pos.y - s * D.H > D.HH * 0.5; const v = half ? Math.max(b.B[s] ?? 0, (b.A[s + 1] ?? 0) * 0.35) : Math.max(b.A[s] ?? 0, z > 2 ? (b.B[s] ?? 0) * 0.8 : 0, z > 2 ? (b.B[s - 1] ?? 0) * 0.6 : 0); return v; }

  update(dt, t) {
    const L = this.g.live; if (!this.on) return; const P = this.g.player, lit = this.lit(), au = this.g.audio, held = this.freeze || lit > 0.12; this.held = held;
    // adım: önce sağ, sonra sol ayak aynı basamağa (yaşlı inişi)
    const moving = this.n !== this.goal; if (moving) {
      if (this.linger > 0 && !held) { this.linger -= dt; if (this.linger <= 0) { this.passed = true; this.onPass?.(); } } else if ((!held && !this.block) || this.ph === 1 || this.ph === 3) {
        this.t += dt; const pc = this.pace, seg = [0.364, 0.257, 0.171, 0.257][this.ph] * pc; if (this.t > 0) { const q = Math.min(1, this.t / seg);
          if (this.ph === 1 || this.ph === 3) { const f = this.feet[this.ph === 1 ? 0 : 1], a = this.from, b = this.tgt, e = q * q * (3 - 2 * q); f.x = a.x + (b.x - a.x) * e; f.z = a.z + (b.z - a.z) * e; const hi = Math.max(a.y, b.y); f.y = (a.y + (b.y - a.y) * e) + Math.sin(q * Math.PI) * (0.045 + Math.abs(b.y - a.y) * 0.35) + (hi - a.y) * 0; f.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * e; f.up = Math.sin(q * Math.PI) * 0.16; }
          if (q >= 1) { const ph = this.ph; if (ph === 1 || ph === 3) { const f = this.feet[ph === 1 ? 0 : 1]; Object.assign(f, this.tgt); f.up = 0; if (!this.silent) this.step(f, ph === 1); if (ph === 3) { this.n += this.dir; if (this.n === this.goal) { const d = this.done, r = this.res; this.done = this.res = null; d?.(); r?.(); } } }
            this.t = Math.min(this.t - seg, 0.1); /* artan süre sonraki evreye: yürüyüşü ekranın kare hızına bağlı olmasın */ this.ph = (ph + 1) % 4; if (this.ph === 1 || this.ph === 3) { const f = this.feet[this.ph === 1 ? 0 : 1]; this.from = { ...f }; this.tgt = this.target(this.n + this.dir, this.dir, this.ph === 1 ? -1 : 1, {}); } } }
      }
    }
    const p = this.pos; this.cy = this.cy + (p.y - this.cy) * (1 - Math.exp(-dt * 6)); if (Math.abs(this.cy - p.y) > 1) this.cy = p.y;
    // oyuncuya yakınlık
    const dx = P.x - p.x, dz = P.z - p.z, dy = P.y - p.y, h = Math.hypot(dx, dz), same = Math.abs(dy) < 1.0; this.d = same ? h : Math.hypot(h, dy * 1.6) + 1; this.near = Math.max(0, 1 - this.d / 3.2) * (held ? 0.25 : 1);
    if (this.lethal && same && !held && !this.g.safe) {
      const wall = Math.abs(P.x) > 1.06 || P.z > 4.9 || P.z < 0.42, easy = this.g.S.easy;
      if (easy && !P.tw && !P.stand) { // yakalanma kapalı: yolundaysan önünde durur, çekilmezsen omzuyla kenara iter
        if (!wall && !this.passed && h < (this.block ? 1.15 : 0.85) && dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) < 0.05) { if (!this.block) this.onBlock?.(); this.block += dt; if (this.block > 2.6) { const v = 0.6 * dt; if (P.z > 4.3) P.move(0, v); else if (P.z < 1.6) P.move(0, -v); else P.move(Math.sign(P.x || 1) * v, 0); } } else this.block = 0;
        if (h < 0.48 && h > 1e-3) { const k = (0.48 - h) / h; P.move(dx * k, dz * k); }
      }
      if (h < 0.5 && !easy) this.caught(); else if (h < 1.05) { if (P.speed > 0.4 && !easy) { this.grace += dt; if (this.grace > 0.28) this.caught(); } else if (wall && !this.passed && this.linger <= 0 && h < 0.86) this.linger = 1.7; } else this.grace = Math.max(0, this.grace - dt * 2); if (this.passed && h > 1.6) this.passed = false;
    } else this.block = 0;
    // ayakkabılar
    for (const [i, it] of [[0, L.shoeL], [1, L.shoeR]]) { const f = this.feet[i], g = it.g; g.visible = this.visible; const c = Math.cos(f.yaw), s = Math.sin(f.yaw); g.position.set(f.x + s * 0.12, f.y, f.z + c * 0.12); g.rotation.set(-f.up, f.yaw, 0, 'YXZ'); g.rotation.order = 'YXZ'; it.base(Math.max(0, 1 - f.up / 0.05)); }
    // gölge gövdesi
    const want = this.body && this.visible ? 1 : 0; this.alpha += (want - this.alpha) * (1 - Math.exp(-dt * 8)); this.cast.visible = this.alpha > 0.02; const yaw = Math.atan2(Math.sin(this.feet[0].yaw) + Math.sin(this.feet[1].yaw), Math.cos(this.feet[0].yaw) + Math.cos(this.feet[1].yaw)); this.yaw = yaw; this.cast.position.set(p.x, this.cy, p.z); this.cast.rotation.y = yaw; this.cast.scale.set(this.dir > 0 ? -1 : 1, 1, 1); this.center.set(p.x, this.cy + 0.80, p.z);
  }
  step(f, lead) {
    const au = this.g.audio; au.play(lead ? 'heel' : 'heel2', { x: f.x, y: f.y + 0.05, z: f.z, gain: (lead ? 1 : 0.72) * this.vol, rate: 0.96 + Math.random() * 0.08, her: true }); this.onStep?.(f);
    if (lead && Math.random() < 0.82) { const rx = Math.sign(f.x || 1) * (D.G + 0.03); au.play('ring', { x: Math.abs(f.x) < 0.3 ? 0 : rx, y: f.y + 0.92, z: f.z, gain: (0.55 + Math.random() * 0.45) * this.vol, rate: 0.95 + Math.random() * 0.1, delay: 0.10 + Math.random() * 0.08, her: true }); }
  }
  caught() { if (!this.lethal) return; this.lethal = false; this.onCatch?.(); }
}
