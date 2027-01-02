// Merdiven otomatiği: bas, yanar; süre dolar, söner. Lambalar akkor: söner sönmez kızarır.
import * as THREE from 'three';
import { G } from '../render/surface.js';

export const LAMP = new THREE.Color(1.0, 0.66, 0.34), LAMP_POWER = 3.2;
export class Lamps {
  constructor(b) { this.b = b; this.on = false; this.left = 0; this.dur = 24; this.dead = false; this.broken = new Set(); this.lev = {}; this.warm = 0; this.heat = 0; this.dip = 0; this.only = null; this.t = 0; this.events = {}; this.range = [-3, 8]; G.uLampS.value.copy(LAMP).multiplyScalar(LAMP_POWER); }
  key(t, s) { return t + s; }
  press(dur = this.dur) { if (this.dead) { this.events.dead?.(); return false; } const was = this.on; this.on = true; this.left = dur; this.events.on?.(was); return true; }
  off(silent) { if (!this.on) return; this.on = false; this.left = 0; if (!silent) this.events.off?.(); }
  reset() { this.on = false; this.left = 0; this.dead = false; this.dip = 0; this.only = null; this.lev = {}; this.warm = this.heat = 0; }
  update(dt, slot, loop) {
    this.t += dt; if (this.on && Number.isFinite(this.left)) { this.left -= dt; if (this.left <= 0) this.off(); }
    this.heat = this.heat + ((this.on ? 1 : 0) - this.heat) * (1 - Math.exp(-dt / (this.on ? 0.07 : 0.16))); this.dip = Math.max(0, this.dip - dt * 1.7);
    const t = this.t, b = this.b, hum = 1 + 0.012 * Math.sin(t * 61) + 0.02 * (Math.sin(t * 2.3) * Math.sin(t * 5.1)) - this.dip * (0.55 + 0.35 * Math.sin(t * 53)), lo = Math.min(this.range[0], slot - 4), hi = Math.max(this.range[1], slot + 4);
    b.A = {}; b.B = {};
    for (let s = lo; s <= hi; s++) for (const L of ['A', 'B']) { const k = L + s, tg = this.on && !this.broken.has(loop ? L : k) && (!this.only || this.only(L, s)) ? 1 : 0; let v = this.lev[k] ?? 0; v += (tg - v) * (1 - Math.exp(-dt / (tg > v ? 0.06 + 0.03 * ((((s * 7 + (L === 'A' ? 0 : 3)) % 4) + 4) % 4) : 0.13))); if (v < 0.0008 && !tg) v = 0; this.lev[k] = v; const q = v * hum; b[L][s] = Math.max(0, q * q * (1.4 - 0.4 * q)); b.neon[s] = this.dead ? 0 : 1 - 0.94 * (this.lev['A' + s] ?? 0); }
    const w = this.heat; this.warm = w; G.uLamp.value.copy(LAMP); if (!this.on && w > 0.001) { G.uLamp.value.g *= 0.62 + 0.38 * w; G.uLamp.value.b *= 0.25 + 0.75 * w; } G.uLamp.value.multiplyScalar(LAMP_POWER);
  }
}
