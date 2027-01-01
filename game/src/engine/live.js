// Oyunda yer değiştiren her şey: ayakkabılar, çöp torbası, ampul, el, tabure, kapı altı ışığı, ıslak izler.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { Geo } from '../world/kernel.js';
import * as F from '../world/decor.js';
import { PROPS, mirror } from '../world/props.js';
import { ROOM, FLAT } from '../world/rooms.js';
import { surface, G } from '../render/surface.js';
import { bulbGlass } from '../render/special.js';
import { lightUniforms } from '../render/building.js';

const fromProp = (d) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3)); b.setAttribute('color', new THREE.BufferAttribute(d.col, 4)); b.setAttribute('uv', new THREE.BufferAttribute(d.uv || new Float32Array(d.n * 2), 2)); b.setIndex(new THREE.BufferAttribute(d.idx, 1)); b.computeBoundingSphere(); return b; };
function fromGeo(g) { // malzeme -> geometri
  const A = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), p = A(g.pos, 3), n = A(g.nrm, 3), c = A(g.col, 4), u = A(g.uv, 2), by = {};
  for (const [k, ix] of g.groups) { const m = k.split('@')[0]; (by[m] ||= []).push(...ix); } return Object.entries(by).map(([m, ix]) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', p); b.setAttribute('normal', n); b.setAttribute('color', c); b.setAttribute('uv', u); b.setIndex(ix); b.computeBoundingSphere(); return [m, b]; });
}
const round = (p, k) => { const o = [], at = (i) => p[Math.min(p.length - 1, Math.max(0, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(p[p.length - 1]); return o; }; // kesiti Catmull-Rom ile sıklaştır
export const SOCKET = { T3: D.LAMP_A[1] + 0.045 + 0.016, K: ROOM.lamp[1] + 0.085 + 0.016, N9: FLAT.lamp[1] + 0.085 + 0.016 };

export class Live {
  constructor(building) { this.b = building; this.group = new THREE.Group(); this.items = []; this.prints = []; this.T = building.tex; }
  // ışığını sondalardan alan nesne
  item(parts, { at = null, mat = {} } = {}) {
    const u = lightUniforms(true), g = new THREE.Group(); for (const [kind, b, over] of parts) { let m;
      if (kind === 'glass') m = bulbGlass(); else if (kind === 'ten') m = surface(u, { probe: 1, skin: 1, rough: 0.60, f0: 0.030, ...mat, ...over }); else if (kind === 'orgu') m = surface(u, { probe: 1, map: this.T.knit_c, nrm: this.T.knit_n, scale: 6.13, rough: 1, f0: 0.02, soft: 1, ...mat, ...over }); else if (kind === 'kol') m = surface(u, { probe: 1, map: this.T.weave_c, nrm: this.T.weave_n, scale: 1.9, rough: 1, bump: 0.7, f0: 0.02, soft: 1, ...mat, ...over }); else if (kind === 'cloth') m = surface(u, { probe: 1, map: this.T.weave_c, nrm: this.T.weave_n, scale: 7, rough: 1, bump: 0.3, f0: 0.02, soft: 1, double: 1, ...mat, ...over }); else if (kind === 'decal' || kind === 'sign') m = surface(u, { probe: 1, decal: 1, solid: kind === 'sign', map: this.T.signs, rough: 0.7, ...mat, ...over }); else m = surface(u, { probe: 1, tint: [1, 1, 1], rough: 0.5, ...mat, ...over });
      const me = new THREE.Mesh(b, m); if (m.transparent) me.renderOrder = kind === 'glass' ? 6 : 2; g.add(me); }
    const it = { g, u, parts: g.children, at, lit: null }; g.visible = false; this.group.add(g); this.items.push(it); return it;
  }
  build() {
    const P = PROPS; this.shoeL = this.item([['misc', fromProp(mirror(P.shoe_lady))]], { mat: { rough: 0.42 } }); this.shoeR = this.item([['misc', fromProp(P.shoe_lady)]], { mat: { rough: 0.42 } });
    this.bag = this.item([['misc', fromProp(P.bag)]], { mat: { rough: 0.34 } });
    { const r = P.shoe_rubber, a = this.rubber = this.item([['misc', fromProp(r)], ['misc', fromProp(mirror(r))]], { mat: { rough: 0.4 } }); a.parts[0].position.x = 0.058; a.parts[1].position.x = -0.058; }
    { const g = new Geo('x'); F.stool(g, 0, 0, 0.46, 0); this.stool = this.item(fromGeo(g)); } { const g = new Geo('x'); F.chair(g); this.chair = this.item(fromGeo(g)); }
    this.bulb = this.makeBulb(); this.bulbK = this.makeBulb(); this.bulbT = this.makeBulb(); this.bulbN = this.makeBulb();
    // el ve çöp: bakışa bağlı, küçültülüp yaklaştırılmış
    const el = (n, f = (d) => d) => ['ten', 'orgu', 'kol'].map((k) => [k, fromProp(f(P['el_' + n][k]))]), vm = { viewm: 1, bulb: 0.05 };
    this.view = new THREE.Group(); this.hand = this.item(el('hold'), { mat: vm }); this.handS = this.item(el('screw'), { mat: vm }); this.handP = this.item(el('press'), { mat: vm }); this.handBulb = this.makeBulb(0.02); this.bagV = this.item([['misc', fromProp(P.bag)]], { mat: { rough: 0.34, viewm: 1 } }); this.bagV.parts[0].position.y = -0.515; this.shoesV = this.item([['misc', fromProp(P.shoe_lady)], ['misc', fromProp(mirror(P.shoe_lady))], ...el('hook', mirror)], { mat: { bulb: 0.5, viewm: 1 } });
    { const [a, b] = this.shoesV.parts; for (const q of [a, b]) { q.rotation.order = 'YXZ'; q.material.uniforms.uRough.value = 0.40; } a.position.set(0.026, 0.030, 0.006); a.rotation.set(-Math.PI / 2 + 0.10, Math.PI + 0.10, 0.03); b.position.set(-0.026, 0.028, 0.000); b.rotation.set(-Math.PI / 2 + 0.16, Math.PI - 0.14, -0.05); } // ökçelerinden tutulmuş, burunları aşağıda
    this.handW = this.item(el('pen')); // yazan el: dünyada durur
    for (const i of [this.hand, this.handS, this.handP, this.handBulb, this.bagV, this.shoesV]) { i.view = true; this.view.add(i.g); } this.group.add(this.view);
    // zil tablosunda 9'a dönen kartlar, defterdeki çentik
    { const g = new Geo('x'); F.decal(g, 'zil9', 0, 0, { s: 1.22, z: 0, mat: 'sign' }); const [[, geo]] = fromGeo(g); this.nines = this.item(Array.from({ length: 8 }, () => ['sign', geo])); this.nineM = [...this.nines.parts]; }
    { const g = new Geo('x'); F.decal(g, 'tik', 0, 0, { s: 1, z: 0 }); this.tick = this.item(fromGeo(g)); }
    { const g = new Geo('x'); F.decal(g, 'ayak', 0, 0, { s: 1, z: 0 }); const [[, geo]] = fromGeo(g); this.printG = geo; const u = this.printU = lightUniforms(true); this.printM = surface(u, { probe: 1, decal: 1, map: this.T.signs, rough: 0.16, f0: 0.03, tint: [0.55, 0.52, 0.48], alpha: 0.9 }); this.printL = new THREE.Group(); this.group.add(this.printL); }
    this.strips = []; this.glow = this.makeGlow();
  }
  makeBulb(k = 1) {
    const g = new Geo('x'); g.color(0.56, 0.42, 0.19, 1.3); g.lathe('metal', [0, 0, 0], [[0.0005, 0], [0.005, 0.0005], [0.009, 0.004], [0.0130, 0.006], [0.0122, 0.0085], [0.0132, 0.011], [0.0122, 0.0135], [0.0132, 0.016], [0.0122, 0.0185], [0.0132, 0.021], [0.0124, 0.0265]], { seg: 22, smooth: 50 });
    g.color(0.25, 0.25, 0.25, 1); g.lathe('misc', [0, 0.030, 0], [[0.0045, 0], [0.0035, 0.020], [0.0022, 0.030], [0.0005, 0.031]], { seg: 10 }); const fil = new Geo('y'), p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30 - 0.5) * 4.6; p.push([Math.sin(a) * 0.0115, 0.0685 + Math.cos(i * 1.57) * 0.0011, Math.cos(a) * 0.0115]); } fil.sweep('fil', p, [[-0.00045, -0.00045], [0.00045, -0.00045], [0.00045, 0.00045], [-0.00045, 0.00045]], { caps: false });
    const gl = new Geo('z'), pr = [[0.0124, 0.025], [0.0134, 0.032], [0.0165, 0.041], [0.0222, 0.051], [0.0278, 0.0615], [0.0300, 0.073], [0.0285, 0.0850], [0.0238, 0.0945], [0.0160, 0.1012], [0.0080, 0.1040], [0.0005, 0.1046]]; gl.lathe('glass', [0, 0, 0], round(pr, 3), { seg: 48, smooth: 80 });
    const it = this.item([...fromGeo(g).map(([m, b]) => [m, b, m === 'metal' ? { rough: 0.35, metal: 0.8, bulb: 0.02 * k } : { bulb: 0.02 * k }]), ...fromGeo(gl)]);
    const fm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; uniform vec3 uLamp; uniform float uOn; layout(location=0) out vec4 o; void main(){ float k=clamp(uOn,0.,4.); o=vec4(vec3(.05,.045,.04)+uLamp*vec3(1.,min(1.,.35+k),min(1.,.1+k))*k*34.,1.); }', uniforms: { uLamp: G.uLamp, uOn: { value: 0 } } });
    const fe = new THREE.Mesh(fromGeo(fil)[0][1], fm); it.g.add(fe); it.gu = it.parts.find((m) => m.material.uniforms.uDead).material.uniforms; it.fu = fm.uniforms; it.on = (v) => { it.gu.uOn.value = v; it.fu.uOn.value = v; }; return it;
  }
  // kapı altından sızan ışık: aralık + yerdeki yelpaze; iki ayak gölgesi olabilir
  strip(x, y, z, side, col = [1, 0.62, 0.30]) { // side +1: sahanlıktan bakınca, -1: daireden bakınca
    const u = { uI: { value: 0 }, uC: { value: new THREE.Color(...col) }, uS: { value: new THREE.Vector4(-9, 0, -9, 0) } }, w = 0.89;
    const vs = 'out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', H = 'precision highp float; in vec2 vU; layout(location=0) out vec4 o; uniform float uI; uniform vec3 uC; uniform vec4 uS; uniform float uM; float ft(float x,float w){ float a=0.; for(int i=0;i<2;i++){ float c=i==0?uS.x:uS.z,k=i==0?uS.y:uS.w; a=max(a,k*(1.-smoothstep(.040,.040+w,abs(x-c)))); } return a; }';
    const gap = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: H + 'void main(){ float x=(vU.x-.5)*.89; float v=vU.y; float a=(1.-ft(x,.012))*(.55+.45*smoothstep(0.,.6,v))*(1.-.35*abs(vU.x-.5)*2.); o=vec4(uC*uI*a*1.5,1.); }', uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    gap.scale.set(w, 0.011, 1); gap.position.set(x, y + 0.0345, z + (side > 0 ? -0.052 : -0.100)); gap.renderOrder = 4;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: H + 'void main(){ float d=vU.y*.85; float x=(vU.x-.5)*1.7*uM; float e=.03+d*.55; float a=smoothstep(.445+e*.6,.445-e,abs(x)); float s=1.-ft(x/(1.+d*.5),.015+d*.16); a*=s*exp(-d*5.2)*(1.-smoothstep(.55,.85,d)); o=vec4(uC*uI*a*.085,1.); }', uniforms: { ...u, uM: { value: side > 0 ? -1 : 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    fl.scale.set(1.7, 0.85, 1); fl.rotation.x = -Math.PI / 2; if (side > 0) { fl.rotation.z = Math.PI; fl.position.set(x, y + 0.0035, z + 0.055 + 0.425); } else fl.position.set(x, y + 0.0035, z - 0.25 - 0.425 + 0.15); fl.renderOrder = 3; // v=0 kapı dibi
    const s = { gap, fl, u, I: 0, t: 0, k: 5 }; this.group.add(gap, fl); this.strips.push(s); return s;
  }
  dropStrip(s) { this.group.remove(s.gap, s.fl); const i = this.strips.indexOf(s); if (i >= 0) this.strips.splice(i, 1); }
  makeGlow() { // ampulün çevresindeki sıcak pus
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vU; void main(){ vU=uv*2.-1.; vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*.5; gl_Position=projectionMatrix*c; }', fragmentShader: 'precision highp float; in vec2 vU; layout(location=0) out vec4 o; uniform vec3 uLamp; uniform float uI; void main(){ float r=length(vU); float a=exp(-r*r*6.)*.35+exp(-r*8.); a*=1.-smoothstep(.7,1.,r); o=vec4(uLamp*uI*a*.018,1.); }', uniforms: { uLamp: G.uLamp, uI: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); g.frustumCulled = false; g.renderOrder = 7; g.visible = false; this.group.add(g); return g;
  }
  print(x, y, z, yaw, left) { // ıslak çıplak ayak izi
    const m = new THREE.Mesh(this.printG, this.printM); m.rotation.set(-Math.PI / 2, 0, yaw, 'YXZ'); m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.z = 0; m.scale.set(left ? -1 : 1, 1, 1); m.position.set(x, y + 0.004, z); m.renderOrder = 2; this.printL.add(m); this.prints.push(m); if (this.prints.length > 70) this.printL.remove(this.prints.shift()); this.printAt = [x, y, z];
  }
  clearPrints() { for (const m of this.prints) this.printL.remove(m); this.prints.length = 0; }
  show(it, x, y, z, ry = 0) { it.g.visible = true; it.g.position.set(x, y, z); it.g.rotation.set(0, ry, 0); return it; }
  hide(...its) { for (const i of its) i.g.visible = false; }
  hang(it, socketY, x, slot, z) { it.g.visible = true; it.g.position.set(x, slot * D.H + socketY, z); it.g.rotation.set(Math.PI, 0.6, 0); }

  update(dt, t, cam, player) {
    const b = this.b; for (const i of this.items) { if (!i.g.visible) continue; if (i.view) b.light(i.u, player.x, player.y + 1.0, player.z); else { const p = i.g.position; b.light(i.u, p.x, p.y + (i.dy || 0.06), p.z); } }
    if (this.prints.length && this.printAt) b.light(this.printU, this.printAt[0], this.printAt[1] + 0.05, this.printAt[2]);
    for (const s of this.strips) { s.I += (s.t - s.I) * (1 - Math.exp(-dt * s.k)); s.u.uI.value = s.I * (1 + 0.03 * Math.sin(t * 9 + s.gap.position.x)); s.gap.visible = s.fl.visible = s.I > 0.003; }
  }
}
