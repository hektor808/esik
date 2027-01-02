// Rıza Efendi'nin elleri: çöp torbası, ampul, ayakkabı taşır; duya uzanır, düğmeye basar, deftere yazar.
// Her poz ayrı bir ağdır ve kavradığı nesnenin uzayında durur (tools/blender/hands.py). Poz değişimi hep görüş dışında olur.
import * as THREE from 'three';
import { G } from '../render/surface.js';
import { LAMP } from './lamps.js';
import { damp } from './player.js';

const K = 0.5; // taşınanlar yarı ölçekte ve yarı uzaklıkta çizilir: duvara girmezler
const c01 = (v) => Math.min(1, Math.max(0, v)), sm = (v) => { v = c01(v); return v * v * (3 - 2 * v); };
const BULB = 1.05;    // eldeki ampulün gücü (merdiven lambası 1)
const SWAP = 0.28; // uzanışın bu noktasında taşıma pozu görüşten çıkmış, takma pozu alttan girmek üzeredir
const TAP = { in: 0.10, hold: 0.08, out: 0.34 };
export class Hands {
  constructor(g) {
    this.g = g; this.m = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()]; this.v = Array.from({ length: 6 }, () => new THREE.Vector3()); this.q = [new THREE.Quaternion(), new THREE.Quaternion()]; this.e = new THREE.Euler(); this.one = new THREE.Vector3(); this.lit = new THREE.Vector3(); this.glow = new THREE.Vector3(); this.cols = []; this.reset();
  }
  reset() { this.r = 0; this.tap = null; this.empty = false; this.clamp = 1; }
  // düğmeye, zile, kapıya uzanan parmak. Sağ el doluysa yalnızca sesi duyulur
  press(x, y, z) { const V = this.g.view; if (V.hand > 0.05 || V.handN) return; this.tap = { t: 0, p: new THREE.Vector3(x, y, z) }; }

  update(dt, t) {
    const g = this.g, L = g.live, V = g.view, c = g.cam, P = g.player; L.view.position.copy(c.position); L.view.quaternion.copy(c.quaternion);
    const sx = P.sway[0], sy = P.sway[1], bo = Math.sin(P.bob) * 0.011 * P.amp, bo2 = -Math.abs(Math.sin(P.bob)) * 0.014 * P.amp, br = Math.sin(t * 1.3) * 0.0025;
    const put = (name, it, x, y, z, rx, ry, rz, drop = 0) => { V[name] = damp(V[name], V[name + 'N'] || 0, 5, dt); const on = V[name] > 0.01 && drop < 1; it.g.visible = on; if (!on) return false; const d = (1 - V[name]) * 0.34 + drop * 0.46; it.g.position.set((x + bo - sx * 0.02) * K, (y + bo2 + br + sy * 0.014 - d) * K, z * K); it.g.scale.setScalar(K); it.g.rotation.set(rx + sy * 0.04, ry - sx * 0.05, rz - sx * 0.05 + bo * 1.5, 'YXZ'); return true; };
    put('bag', L.bagV, -0.33, -0.34, -0.60, 0.05, 0.4, 0.04 + Math.sin(P.bob) * 0.05 * P.amp); put('shoes', L.shoesV, -0.265, -0.165, -0.50, 0.04, 0.16, 0.05);
    // --- ampul: taşı ya da duya tak. g.reach hikâyeden gelir; iş bitince el kendi hızıyla çekilir
    const want = g.reach || 0; this.r = want > 0.001 ? want : Math.max(0, this.r - dt * 2.4); const R = this.r, hg = L.hand.g, sg = L.handS.g, hb = L.handBulb.g;
    const h = put('hand', L.hand, 0.225, -0.250, -0.46, 0.06, 0.06, -0.06, sm(R / SWAP)), near = R >= SWAP; if (near) hg.visible = false; sg.visible = near; hb.visible = (h || near) && !this.empty;
    if (near) this.screw(sg, hb, sm((R - SWAP) / (1 - SWAP)), c); else if (h) { hb.position.copy(hg.position); hb.quaternion.copy(hg.quaternion); hb.scale.setScalar(K); }
    if (V.handN && !want && !near) this.empty = false;
    for (const [it, k] of [[L.hand, 0.30], [L.handS, 0.16], [L.shoesV, 0.5], [L.bagV, 0.5]]) { const s = it.g.scale.x; for (const m of it.parts) m.material.uniforms.uBK.value = k * s * s; }
    this.bulb(dt, t, hb, h || near, near ? sm((R - SWAP) / (1 - SWAP)) : 0, bo, bo2); this.finger(dt, c);
  }
  // duya uzan, çevir, parmakları gevşetip geri al, yine çevir
  screw(sg, hb, e, c) {
    const g = this.g, S = g.reachAt, [M0, M1] = this.m, [p, one, a] = this.v, [q, q0] = this.q; if (!S) return;
    const c0 = (g.twist || 0) / 0.72, f = c0 % 1, turn = sm(f / 0.62), back = sm((f - 0.62) / 0.38), ins = 0.020 * (1 - Math.min(1, g.hold * 1.05)), slip = Math.sin(back * Math.PI) * 0.007; M0.copy(c.matrixWorld).invert();
    const go = (o, dy, rx, ry, from) => { M1.makeRotationFromEuler(this.e.set(rx, ry, 0, 'YXZ')).setPosition(S.x, S.y - ins - dy, S.z).premultiply(M0); M1.decompose(p, q, one); a.copy(from).lerp(p, e); a.y += Math.sin(e * Math.PI) * 0.03; o.position.copy(a); o.quaternion.copy(q0.setFromEuler(this.e.set(0.35 + rx, 0.25, -0.30, 'YXZ'))).slerp(q, e); o.scale.setScalar(1); };
    const from = this.v[3].set(0.24, -0.44, -0.44); go(sg, slip, 0, 0.30 - (turn - back) * 0.62, from); go(hb, 0, Math.PI, (Math.floor(c0) + turn) * 0.85, from);
  }
  // eldeki ampulün ışığı: dünya tam ölçekteki yerinden aydınlanır, eller çizildikleri yerdekinden
  bulb(dt, t, hb, held, e, bo, bo2) {
    const g = this.g, L = g.live, c = g.cam; if (held) { hb.updateWorldMatrix(true, false); G.uBulbPosV.value.set(0, 0.073, 0).applyMatrix4(hb.matrixWorld); }
    g.bulbPow = damp(g.bulbPow, g.bulbT, 1.6, dt); if (g.bulbPow < 0.002 && !g.bulbT) g.bulbPow = 0; const on = held ? g.bulbPow : 0; L.handBulb.on(on * 0.9);
    G.uBulbOn.value = on * (1 + 0.03 * Math.sin(t * 13) * Math.sin(t * 5.3) + 0.012 * Math.sin(t * 61)); L.glow.visible = on > 0.01; if (on <= 0.001) return;
    const p = this.lit, q = this.glow; { q.copy(G.uBulbPosV.value); const o = this.v[4].set(0.225 + bo, -0.178 + bo2, -0.46).applyQuaternion(c.quaternion); this.clamp = damp(this.clamp, this.free(c.position, o), 9, dt); p.copy(c.position).addScaledVector(o, this.clamp); if (e > 0) p.lerp(q, e); }
    G.uBulbPos.value.copy(p); G.uBulbCol.value.copy(LAMP).multiplyScalar(BULB); L.glow.position.copy(q); L.glow.scale.setScalar(0.20 + 0.20 * e); L.glow.material.uniforms.uI.value = on;
  }
  // duvara burun buruna gelince ışık duvarın içinde kalmasın: kolu geri çek
  free(a, o) { const C = this.g.world.colliders(a.x, this.g.player.y, a.z, this.cols), m = 0.09; for (let k = 1; k > 0.15; k -= 0.12) { const x = a.x + o.x * k, z = a.z + o.z * k; if (!C.some((b) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m)) return k; } return 0.15; }
  // parmak: hedef kol boyundan uzaksa bakış doğrusu üzerinde yaklaştırılır, ekranda yine düğmenin üstüne düşer
  finger(dt, c) {
    const T = this.tap, o = this.g.live.handP.g; o.visible = !!T; if (!T) return; T.t += dt; const a = T.t / TAP.in, b = (T.t - TAP.in - TAP.hold) / TAP.out; if (b >= 1) { this.tap = null; o.visible = false; return; }
    const k = b > 0 ? 1 - sm(b) : 1 - (1 - c01(a)) ** 2.4, p = this.v[5].copy(T.p).applyMatrix4(this.m[2].copy(c.matrixWorld).invert()), d = p.length() || 1; p.multiplyScalar(Math.min(1, 0.60 / d)); const q = 1 - k, push = a >= 1 && b <= 0 ? 0.003 : 0;
    o.position.set(p.x + q * 0.16, p.y - q * 0.40, p.z + q * 0.10 - push + 0.004); o.rotation.set(Math.atan2(p.y, -p.z) * 0.55 - q * 0.35, Math.atan2(-p.x, -p.z) * 0.6 + q * 0.10, -q * 0.12, 'YXZ'); o.scale.setScalar(1);
  }
}
