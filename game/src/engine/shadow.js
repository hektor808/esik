// Hareketli gövdelerin lamba gölgesi (2 karo) ve eldeki ampulün altı yüzlü gölge haritası.
import * as THREE from 'three';
import { G } from '../render/surface.js';

const depthMat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision lowp float; layout(location=0) out vec4 o; void main(){ o=vec4(1.); }' });
const target = (w, h) => { const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(w, h, { depthTexture: d, depthBuffer: true, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); };
export class Shadows {
  constructor(r) {
    this.r = r; this.mat = depthMat(); this.size = 1024; this.rt = target(this.size * 3, this.size); G.tSh.value = this.rt.depthTexture; this.cam = [0, 1, 2].map(() => new THREE.PerspectiveCamera(60, 1, 0.05, 14)); this.scene = [0, 1, 2].map(() => { const s = new THREE.Scene(); s.overrideMaterial = this.mat; s.matrixWorldAutoUpdate = true; return s; }); this.cur = [0, 1, 2].map(() => ({ id: '', k: 0, l: null })); this.dt = 1 / 60; this.v = new THREE.Vector3(); this.m = new THREE.Matrix4();
    this.face = 512; this.cube = target(this.face * 3, this.face * 2); G.tBulbSh.value = this.cube.depthTexture; this.cs = new THREE.Scene(); this.cs.overrideMaterial = this.mat; this.cs.matrixWorldAutoUpdate = false; this.cc = new THREE.PerspectiveCamera(90, 1, 0.02, 9);
    // shader'daki karo düzeni: +x -x +y / -y +z -z ; her yüzün sağ ve üst ekseni
    this.axes = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
    this.first = true; for (const t of [this.rt, this.cube]) { r.setRenderTarget(t); r.clear(true, true, false); } r.setRenderTarget(null);
  }
  // lamps: [{x,y,z,I}] ; gövdeyi en çok aydınlatan lambayı seç
  cast(i, group, center, rad, lamps, k = 1, skip = null) { // dönüş: seçilen lamba; skip: başka karonun aldığı lamba
    let best = null, bw = 0; if (group.visible !== false && k > 0.01) for (const l of lamps) { if (l.I < 0.02 || l.y < center.y + 0.35 - (skip !== null ? 0.45 : 0) || (skip && skip.x === l.x && skip.y === l.y && skip.z === l.z)) continue; const d = Math.hypot(l.x - center.x, l.y - center.y, l.z - center.z), w = l.I / (d * d + 0.3); if (d < 6 && w > bw) { bw = w; best = l; } } // alttaki lambanın arasında döşeme var
    // lamba değişirken gölge söner, yenisinden doğar
    const inf = G.uShInfo.value[i], c0 = this.cur[i], id = best ? best.x + '|' + best.y.toFixed(2) + '|' + best.z : ''; if (c0.id !== id) { c0.k -= this.dt * 7; if (c0.k <= 0 || !c0.id) { c0.id = id; c0.l = best && { ...best }; c0.k = 0; } } else c0.k = Math.min(1, c0.k + this.dt * 5); best = c0.l;
    if (!best) { inf.w = 0; c0.k = 0; return null; } G.uShK.value.setComponent(i, c0.k * Math.min(1, k));
    const cam = this.cam[i], d = Math.hypot(best.x - center.x, best.y - center.y, best.z - center.z), half = Math.min(1.25, Math.asin(Math.min(0.96, rad / Math.max(d, rad * 1.04))) + 0.04); cam.fov = half * 2 * 180 / Math.PI; cam.position.set(best.x, best.y, best.z); const up = Math.abs(best.y - center.y) / d > 0.97 ? [0, 0, 1] : [0, 1, 0]; cam.up.set(...up); cam.lookAt(center); cam.near = 0.10; cam.far = 14; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const s = this.scene[i === 1 ? 0 : i]; if (group.parent !== s) s.add(group); const r = this.r, S = this.size; this.rt.viewport.set(i * S, 0, S, S); this.rt.scissor.set(i * S, 0, S, S); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(s, cam); r.setRenderTarget(null);
    G.uShMat.value[i].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inf.set(best.x, best.y, best.z, Math.min(2.2, 0.75 / Math.tan(half))); return best;
  }
  off(i) { G.uShInfo.value[i].w = 0; const c = this.cur[i]; c.id = ''; c.l = null; c.k = 0; }
  // eldeki ampul
  bulb(casters, pos, cam, view) {
    const r = this.r, F = this.face, c = this.cc, f = new THREE.Vector3(0, 0, -1).applyQuaternion(view.quaternion); if (casters.parent !== this.cs) this.cs.add(casters);
    for (let i = 0; i < 6; i++) {
      const [z, x, y] = this.axes[i]; if (!this.first && f.x * z[0] + f.y * z[1] + f.z * z[2] < -0.42) continue;
      c.matrixWorld.set(x[0], y[0], -z[0], pos.x, x[1], y[1], -z[1], pos.y, x[2], y[2], -z[2], pos.z, 0, 0, 0, 1); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; const ox = (i % 3) * F, oy = Math.floor(i / 3) * F; this.cube.viewport.set(ox, oy, F, F); this.cube.scissor.set(ox, oy, F, F); this.cube.scissorTest = true; r.setRenderTarget(this.cube); r.clear(true, true, false); r.render(this.cs, c);
    }
    r.setRenderTarget(null); this.first = false;
  }
}
