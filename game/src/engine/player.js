// Birinci şahıs gövde: yürüme, çarpışma, basamak hissi, ayak sesi.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { ground, onStairs, slotOf } from './world.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)); export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export class Player {
  constructor(cam, world, input) {
    this.cam = cam; this.w = world; this.in = input; this.x = 0; this.y = 0; this.z = 1; this.vx = this.vz = 0; this.yaw = 0; this.pitch = 0; this.eye = 1.62; this.h = 1.62; this.cy = 0; this.r = 0.22; this.bob = 0; this.bobK = 1; this.amp = 0; this.dist = 0; this.still = 0; this.speed = 0;
    this.canMove = true; this.canLook = true; this.slow = 1; this.cols = []; this.roll = 0; this.lean = 0; this.fovK = 0; this.shake = 0; this.foot = 1; this.sway = [0, 0]; this.breath = 0; this.stand = 0;
  }
  set(x, y, z, yaw = this.yaw, pitch = 0) { this.x = x; this.y = y; this.z = z; this.cy = y; this.yaw = yaw; this.pitch = pitch; this.vx = this.vz = 0; this.tw = null; }
  // belirli bir duruşa yumuşakça geç (sahne içi)
  to(o, T = 1) { const old = this.tw; this.tw = null; old?.res(); /* yarıda kesilen hareketi bekleyen akış asılı kalmasın */ return new Promise((res) => { this.tw = { a: { x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, h: this.h }, b: { x: this.x, y: this.y, z: this.z, pitch: this.pitch, h: this.h, ...o, yaw: o.yaw === undefined ? this.yaw : this.yaw + angDiff(this.yaw, o.yaw) }, t: 0, T, res }; }); }
  lookAt(x, y, z) { const dx = x - this.x, dz = z - this.z, dy = y - (this.y + this.h); return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; }
  dir(o = new THREE.Vector3()) { const c = Math.cos(this.pitch); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }

  update(dt, t) {
    const i = this.in;
    if (this.canLook && !this.tw) { this.yaw -= i.lookX; this.pitch = clamp(this.pitch - i.lookY, -1.42, 1.42); }
    this.sway[0] = damp(this.sway[0], clamp(i.lookX * 6, -1, 1), 7, dt); this.sway[1] = damp(this.sway[1], clamp(i.lookY * 6, -1, 1), 7, dt);
    if (this.tw) {
      const w = this.tw; w.t += dt / w.T; const q = clamp(w.t, 0, 1), e = q * q * (3 - 2 * q); for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'h']) this[k] = w.a[k] + (w.b[k] - w.a[k]) * e; this.cy = this.y; this.speed = 0; this.vx = this.vz = 0; if (q >= 1) { this.tw = null; w.res(); }
    } else {
      const st = onStairs(this.z) && Math.abs(this.x) > D.G * 0.5, run = i.run ? 1.5 : 1, max = (st ? 1.42 : 2.0) * run * this.slow; let wx = 0, wz = 0;
      if (this.canMove) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); wx = (i.mx * c - i.my * s) * max; wz = (-i.mx * s - i.my * c) * max; }
      const k = wx || wz ? 9 : 12; this.vx = damp(this.vx, wx, k, dt); this.vz = damp(this.vz, wz, k, dt); const x0 = this.x, z0 = this.z; this.move(this.vx * dt, this.vz * dt);
      const dx = this.x - x0, dz = this.z - z0, d = Math.hypot(dx, dz); this.speed = damp(this.speed, d / Math.max(dt, 1e-4), 14, dt); if (d / Math.max(dt, 1e-4) < Math.hypot(this.vx, this.vz) * 0.6) { this.vx = dx / dt; this.vz = dz / dt; }
      if (!this.stand) this.y = ground(this.x, this.y, this.z); this.dist += d;
      const stride = (st ? 0.58 : 0.74) * (i.run ? 1.18 : 1); this.bob += d / stride * Math.PI; if (this.dist > stride) { this.dist -= stride; this.foot = -this.foot; this.onStep?.(this.foot, st, i.run && this.speed > 2.1); } if (this.speed < 0.15) this.dist = Math.min(this.dist, stride * 0.55);
    }
    this.still = this.speed < 0.25 ? this.still + dt : 0;
    // baş: basamak, nefes, sarsıntı
    this.cy = damp(this.cy, this.y, 13, dt); if (Math.abs(this.cy - this.y) > 1) this.cy = this.y; this.amp = damp(this.amp, clamp(this.speed / 2, 0, 1.3), 8, dt); this.breath += dt;
    const b = this.amp * this.bobK, st = onStairs(this.z) ? 1.5 : 1, by = -Math.abs(Math.sin(this.bob)) * 0.034 * b * st + 0.017 * b, bx = Math.sin(this.bob) * 0.016 * b, br = Math.sin(this.breath * 1.35) * 0.0035;
    this.shake = damp(this.shake, 0, 2.2, dt); const sh = this.shake, sx = Math.sin(t * 37) * sh * 0.006, sy = Math.sin(t * 43 + 1) * sh * 0.006; const c = this.cam, cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    c.position.set(this.x + (bx + this.lean) * cs, this.cy + this.h + by + br + sy, this.z - (bx + this.lean) * sn); c.rotation.set(0, 0, 0); c.rotation.order = 'YXZ'; c.rotation.y = this.yaw + sx; c.rotation.x = this.pitch + br * 0.6 + Math.sin(this.bob * 2) * 0.0022 * b; c.rotation.z = this.roll - this.sway[0] * 0.006 + Math.sin(this.bob) * 0.0028 * b; c.updateMatrixWorld(true);
  }
  move(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.06)); for (let s = 0; s < n; s++) { this.x += dx / n; this.z += dz / n; this.resolve(); }
  }
  resolve() { if (this.stand) return; // sahne duruşu: çarpışma yok
    const c = this.w.colliders(this.x, this.y, this.z, this.cols), r = this.r;
    for (let it = 0; it < 3; it++) { let hit = false; for (const [x0, z0, x1, z1] of c) {
      const px = clamp(this.x, x0, x1), pz = clamp(this.z, z0, z1); let ex = this.x - px, ez = this.z - pz; const d2 = ex * ex + ez * ez;
      if (d2 > r * r) continue; hit = true; if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; this.x += ex * k; this.z += ez * k; } else { const a = this.x - x0, b = x1 - this.x, e = this.z - z0, f = z1 - this.z, m = Math.min(a, b, e, f); if (m === a) this.x = x0 - r; else if (m === b) this.x = x1 + r; else if (m === e) this.z = z0 - r; else this.z = z1 + r; } } if (!hit) break; }
  }
  get slot() { return slotOf(this.y); }
}
