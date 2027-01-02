// Oyunda yer değiştiren her şey: ayakkabılar, çöp torbası, ampul, el, tabure, kapı altı ışığı, ıslak izler.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { Geo } from '../world/kernel.js';
import * as F from '../world/decor.js';
import { PROPS, mirror } from '../world/props.js';
import { ATLAS, SIZE } from '../world/atlas.js';
import { ROOM, FLAT } from '../world/rooms.js';
import { SUN } from '../world/modules.js';
import { surface, G } from '../render/surface.js';
import { bulbGlass } from '../render/special.js';
import { lightUniforms } from '../render/building.js';
import { beam, motes } from '../render/huzme.js';

const c01 = (v) => Math.min(1, Math.max(0, v));
const fromProp = (d) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3)); b.setAttribute('color', new THREE.BufferAttribute(d.col, 4)); b.setAttribute('uv', new THREE.BufferAttribute(d.uv || new Float32Array(d.n * 2), 2)); b.setIndex(new THREE.BufferAttribute(d.idx, 1)); b.computeBoundingSphere(); return b; };
function fromGeo(g) { // malzeme -> geometri
  const A = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), p = A(g.pos, 3), n = A(g.nrm, 3), c = A(g.col, 4), u = A(g.uv, 2), by = {};
  for (const [k, ix] of g.groups) { const m = k.split('@')[0]; (by[m] ||= []).push(...ix); } return Object.entries(by).map(([m, ix]) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', p); b.setAttribute('normal', n); b.setAttribute('color', c); b.setAttribute('uv', u); b.setIndex(ix); b.computeBoundingSphere(); return [m, b]; });
}
// zil defteri (rooms.js'teki yerle aynı). Parçalar sayfadaki piksel yeriyle: ad, sol, satırın ortası, [yazılan aralıklar]
export const BOOK = { p: [1.49, 0.7425 - D.H, -2.36], rz: 0.05, px: 0.20 / 520 };
const row = (i) => 89 + 50 * i + 24.5;
export const INK = [['def1', 84, row(8), [[0, 78], [112, 172], [190, 236]]], ['tik', 468, row(8) - 3, [[6, 36]]], ['def2', 84, row(9), [[0, 78], [112, 172], [190, 262]]], ['tik', 470, row(9) - 3, [[6, 36]]], ['def3', 84, row(10), [[0, 80], [112, 172]]], ['def4', 274, row(10), [[4, 84]]], ['tik', 469, row(7) - 4, [[6, 36]]]];
function inkGeo(name, px, py, n = 56) { // sütun sütun açılabilen şerit: çizim aralığı büyüdükçe yazı belirir
  const [ax, ay, w, h] = ATLAS[name], k = BOOK.px, X = -0.10 + px * k, Y = 0.1346 - py * k, p = [], u = [], ix = [], q = 1 / SIZE; for (let i = 0; i <= n; i++) for (const j of [0, 1]) { p.push(X + w * k * i / n, Y + (j - 0.5) * h * k, 0); u.push((ax + w * i / n) * q, (ay + (j ? 0.5 : h - 0.5)) * q); if (i < n && !j) { const a = i * 2; ix.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
  const b = new THREE.BufferGeometry(), m = p.length / 3, A = (v, s) => new THREE.BufferAttribute(new Float32Array(v), s); b.setAttribute('position', A(p, 3)); b.setAttribute('normal', A(Array.from({ length: m }, () => [0, 0, 1]).flat(), 3)); b.setAttribute('color', A(new Array(m * 4).fill(1), 4)); b.setAttribute('uv', A(u, 2)); b.setIndex(ix); b.computeBoundingSphere(); return b;
}
const round = (p, k) => { const o = [], at = (i) => p[Math.min(p.length - 1, Math.max(0, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(p[p.length - 1]); return o; }; // kesiti Catmull-Rom ile sıklaştır
export const SOCKET = { T3: D.LAMP_A[1] + 0.045 + 0.016, K: ROOM.lamp[1] + 0.085 + 0.016, N9: FLAT.lamp[1] + 0.085 + 0.016 };

export class Live {
  constructor(building) { this.b = building; this.group = new THREE.Group(); this.items = []; this.prints = []; this.T = building.tex; }
  // ışığını sondalardan alan nesne
  item(parts, { at = null, mat = {}, lamp = null } = {}) {
    const u = lightUniforms(true), g = new THREE.Group(); for (const [kind, b, over] of parts) { let m;
      if (kind === 'glass') m = bulbGlass(lamp || u.uLamp); else if (kind === 'ten') m = surface(u, { probe: 1, skin: 1, rough: 0.60, f0: 0.030, ...mat, ...over }); else if (kind === 'orgu') m = surface(u, { probe: 1, map: this.T.knit_c, nrm: this.T.knit_n, scale: 6.13, rough: 1, f0: 0.02, soft: 1, ...mat, ...over }); else if (kind === 'kol') m = surface(u, { probe: 1, map: this.T.weave_c, nrm: this.T.weave_n, scale: 1.9, rough: 1, bump: 0.7, f0: 0.02, soft: 1, ...mat, ...over }); else if (kind === 'cloth') m = surface(u, { probe: 1, map: this.T.weave_c, nrm: this.T.weave_n, scale: 7, rough: 1, bump: 0.3, f0: 0.02, soft: 1, double: 1, ...mat, ...over }); else if (kind === 'decal' || kind === 'sign') m = surface(u, { probe: 1, decal: 1, solid: kind === 'sign', map: this.T.signs, rough: 0.7, ...mat, ...over }); else m = surface(u, { probe: 1, tint: [1, 1, 1], rough: 0.5, ...mat, ...over });
      const me = new THREE.Mesh(b, m); if (m.transparent) me.renderOrder = kind === 'glass' ? 6 : 2; g.add(me); }
    const it = { g, u, parts: g.children, at, lit: null }; g.visible = false; this.group.add(g); this.items.push(it); return it;
  }
  build() {
    const P = PROPS; this.shoeL = this.item([['misc', fromProp(mirror(P.nebahat))]], { mat: { rough: 0.42 } }); this.shoeR = this.item([['misc', fromProp(P.nebahat)]], { mat: { rough: 0.42 } });
    this.bag = this.item([['misc', fromProp(P.bag)]], { mat: { rough: 0.34 } }); for (const it of [this.shoeL, this.shoeR]) this.contact(it, [[0, -0.022, 0, -0.205, 0.030]]); this.contact(this.bag, [[0, 0, 0, 0.001, 0.125]], 0.08);
    { const r = P.shoe_rubber, a = this.rubber = this.item([['misc', fromProp(r)], ['misc', fromProp(mirror(r))]], { mat: { rough: 0.4 } }); a.parts[0].position.x = 0.058; a.parts[1].position.x = -0.058; this.contact(a, [[0.058, -0.030, 0.058, -0.245, 0.040], [-0.058, -0.030, -0.058, -0.245, 0.040]]); }
    { const g = new Geo('x'); F.stool(g, 0, 0, 0.46, 0); this.stool = this.item(fromGeo(g)); } { const g = new Geo('x'); F.chair(g); this.chair = this.item(fromGeo(g)); }
    { const g = new Geo('x'); g.color(0.46, 0.31, 0.15, 0.5); g.box('misc', [0, 0, 0.021], [0.0024, 0.0024, 0.042], { vl: true }); g.color(0.34, 0.035, 0.02, 0.5); g.box('misc', [0, 0, 0.0435], [0.0036, 0.0036, 0.006], { bevel: 0.001, vl: true }); this.stick = this.item(fromGeo(g)); } // düğmeye sıkıştırılan kibrit çöpü
    this.bulb = this.makeBulb(); this.bulbK = this.makeBulb(); this.bulbT = this.makeBulb(); this.bulbN = this.makeBulb();
    // el ve çöp: bakışa bağlı, küçültülüp yaklaştırılmış
    const el = (n, f = (d) => d) => ['ten', 'orgu', 'kol'].map((k) => [k, fromProp(f(P['el_' + n][k]))]), vm = { viewm: 1, bulb: 0.05 };
    this.view = new THREE.Group(); this.hand = this.item(el('hold'), { mat: vm }); this.handS = this.item(el('screw'), { mat: vm }); this.handP = this.item(el('press'), { mat: vm }); this.handBulb = this.makeBulb(0.02, G.uLampS); this.bagV = this.item([['misc', fromProp(P.bag)]], { mat: { rough: 0.34, viewm: 1 } }); this.bagV.parts[0].position.y = -0.515; this.shoesV = this.item([['misc', fromProp(P.nebahat)], ['misc', fromProp(mirror(P.nebahat))], ...el('hook', mirror)], { mat: { bulb: 0.5, viewm: 1 } });
    { const [a, b] = this.shoesV.parts; for (const q of [a, b]) { q.rotation.order = 'YXZ'; q.material.uniforms.uRough.value = 0.40; } a.position.set(0.026, 0.030, 0.006); a.rotation.set(-Math.PI / 2 + 0.10, Math.PI + 0.10, 0.03); b.position.set(-0.026, 0.028, 0.000); b.rotation.set(-Math.PI / 2 + 0.16, Math.PI - 0.14, -0.05); } // ökçelerinden tutulmuş, burunları aşağıda
    { // yazan el ve kalemi; defter düzlemine asılı durur
      const a = [0.44, 0.70, 0.56], l = Math.hypot(...a), g = new Geo('x'); F.pen(g, [0, 0, 0], a.map((v) => v / l * 0.138)); this.handW = this.item([...el('pen'), ...fromGeo(g)], { at: BOOK.p }); this.penCast = new THREE.Group(); this.penCast.matrixAutoUpdate = false; for (const m of this.handW.parts) { const q = new THREE.Mesh(m.geometry); q.frustumCulled = false; this.penCast.add(q); }
      const B = this.book = new THREE.Group(); B.position.set(...BOOK.p); B.rotation.set(-Math.PI / 2, -Math.PI / 2, BOOK.rz, 'YXZ'); this.group.add(B); this.ink = this.item(INK.map(([n, x, y]) => ['decal', inkGeo(n, x, y)]), { at: BOOK.p }); B.add(this.ink.g); this.ink.g.position.z = 0.0042; this.handW.g.rotation.set(Math.PI / 2, 0, 0); B.add(this.handW.g); // elin y'si sayfanın dışına, z'si sayfanın altına bakar
    }
    for (const i of [this.hand, this.handS, this.handP, this.handBulb, this.bagV, this.shoesV]) { i.view = true; this.view.add(i.g); } this.group.add(this.view);
    // zil tablosunda 9'a dönen kartlar
    { const g = new Geo('x'); F.decal(g, 'zil9', 0, 0, { s: 1.22, z: 0, mat: 'sign' }); const [[, geo]] = fromGeo(g); this.nines = this.item(Array.from({ length: 8 }, () => ['sign', geo])); this.nineM = [...this.nines.parts]; }
    { const g = new Geo('x'); F.decal(g, 'ayak', 0, 0, { s: 1, z: 0 }); const [[, geo]] = fromGeo(g); this.printG = geo; const u = this.printU = lightUniforms(true); this.printM = surface(u, { probe: 1, decal: 1, map: this.T.signs, rough: 0.16, f0: 0.03, tint: [0.55, 0.52, 0.48], alpha: 0.9 }); this.printL = new THREE.Group(); this.group.add(this.printL); }
    this.sunK = 0; this.strips = []; this.glow = this.makeGlow(); this.veil = this.makeVeil();
    { // şafak: dokuz numaranın iki penceresi; güneşin yeri ışık haritasındakiyle aynı (modules.js SUN)
      const A = FLAT, y = 5 * D.H, cy = (A.wy[0] + A.wy[1]) / 2, h = (A.wy[1] - A.wy[0]) / 2; this.sun = A.win.map(([x, w]) => beam({ win: [x, cy + y, w - 0.06, h - 0.06], z0: A.z1, dir: [(x - SUN[0]) / (A.z1 - SUN[2]), (cy - SUN[1]) / (A.z1 - SUN[2])], len: 4.2, room: [-A.x, y, A.x, y + A.h], col: [1, 0.66, 0.36], k: 0.36 })); const Z = A.z1 + 0.1; this.sun.push(motes(this.sun[0], 260, [-1.6, y + 0.05, Z], [2.3, y + 2.1, Z + 2.9]), motes(this.sun[1], 90, [0.7, y + 0.4, Z], [2.6, y + 2.1, Z + 1.4])); this.group.add(...this.sun); }
    this.ray = beam({ win: [0, 5 * D.H + 1.03, 0.43, 0.98], z0: -0.30, dir: [0, -0.10], len: 2.0, room: [-D.X, 5 * D.H, D.X, 5 * D.H + D.CEIL], col: [1, 0.90, 0.72], k: 0.16, fall: 1.1, bars: 0 }); this.group.add(this.ray);
  }
  // zemine değen eşyanın altındaki karartı: kapsül izleri [x0, z0, x1, z1, yarıçap], dışa doğru yumuşar
  contact(it, caps, soft = 0.048, k = 0.74) {
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uC: { value: [0, 1].map((i) => new THREE.Vector4(...(caps[i] || [99, 99, 99, 99]))) }, uR: { value: new THREE.Vector3(caps[0][4], caps[1]?.[4] ?? 0, soft) }, uK: { value: k } },
      vertexShader: 'out vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'precision highp float; in vec2 vP; layout(location=0) out vec4 o; uniform vec4 uC[2]; uniform vec3 uR; uniform float uK; float cap(vec2 p,vec4 c){ vec2 d=c.zw-c.xy,q=p-c.xy; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-6),0.,1.)); } void main(){ float d=min(cap(vP,uC[0])-uR.x,cap(vP,uC[1])-uR.y); float a=1.-smoothstep(-.010,uR.z,d); o=vec4(0.,0.,0.,uK*pow(a,1.5)); }' });
    const x = caps.flatMap((c) => [c[0] - c[4], c[0] + c[4], c[2] - c[4], c[2] + c[4]]), z = caps.flatMap((c) => [c[1] - c[4], c[1] + c[4], c[3] - c[4], c[3] + c[4]]), x0 = Math.min(...x) - soft, x1 = Math.max(...x) + soft, z0 = Math.min(...z) - soft, z1 = Math.max(...z) + soft, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, 0.0015, z1, x1, 0.0015, z1, x1, 0.0015, z0, x0, 0.0015, z0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeBoundingSphere();
    const q = new THREE.Mesh(g, m); q.renderOrder = 1; it.g.add(q); it.base = (v) => { m.uniforms.uK.value = k * v; };
  }
  makeBulb(k = 1, lamp = null) { // lamp: bulunduğu yerin lamba rengi yerine kendi rengi (eldeki ampul)
    const g = new Geo('x'); g.color(0.56, 0.42, 0.19, 1.3); g.lathe('metal', [0, 0, 0], [[0.0005, 0], [0.005, 0.0005], [0.009, 0.004], [0.0130, 0.006], [0.0122, 0.0085], [0.0132, 0.011], [0.0122, 0.0135], [0.0132, 0.016], [0.0122, 0.0185], [0.0132, 0.021], [0.0124, 0.0265]], { seg: 22, smooth: 50 });
    g.color(0.25, 0.25, 0.25, 1); g.lathe('misc', [0, 0.030, 0], [[0.0045, 0], [0.0035, 0.020], [0.0022, 0.030], [0.0005, 0.031]], { seg: 10 }); const fil = new Geo('y'), p = []; for (let i = 0; i <= 30; i++) { const a = (i / 30 - 0.5) * 4.6; p.push([Math.sin(a) * 0.0115, 0.0685 + Math.cos(i * 1.57) * 0.0011, Math.cos(a) * 0.0115]); } fil.sweep('fil', p, [[-0.00045, -0.00045], [0.00045, -0.00045], [0.00045, 0.00045], [-0.00045, 0.00045]], { caps: false });
    const gl = new Geo('z'), pr = [[0.0124, 0.025], [0.0134, 0.032], [0.0165, 0.041], [0.0222, 0.051], [0.0278, 0.0615], [0.0300, 0.073], [0.0285, 0.0850], [0.0238, 0.0945], [0.0160, 0.1012], [0.0080, 0.1040], [0.0005, 0.1046]]; gl.lathe('glass', [0, 0, 0], round(pr, 3), { seg: 48, smooth: 80 });
    const it = this.item([...fromGeo(g).map(([m, b]) => [m, b, m === 'metal' ? { rough: 0.35, metal: 0.8, bulb: 0.02 * k } : { bulb: 0.02 * k }]), ...fromGeo(gl)], { lamp });
    const fm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; uniform vec3 uLamp; uniform float uOn; layout(location=0) out vec4 o; void main(){ float k=clamp(uOn,0.,4.); o=vec4(vec3(.05,.045,.04)+uLamp*vec3(1.,min(1.,.35+k),min(1.,.1+k))*k*34.,1.); }', uniforms: { uLamp: lamp || it.u.uLamp, uOn: { value: 0 } } });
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
  makeVeil() { // son sahne: iç kapıdaki tül; arkası güneş, üstünde içeridekilerin gölgeleri gezinir
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: 'out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; in vec2 vU; layout(location=0) out vec4 o; uniform sampler2D tMap; uniform float uTime,uI;
float who(vec2 p,float x,float h,float s){ p.x-=x; float a=length(vec2(p.x,(p.y-h)*.86))-.085*s; float b=length(vec2(p.x*.62,max(p.y-h+.24*s,0.)))-.115*s; b=max(b,p.y-h+.02); return 1.-smoothstep(-.015,.11,min(a,b)); }
void main(){ vec2 p=vec2((vU.x-.5)*1.04,vU.y*2.06); float t=uTime; float f=.5+.5*sin(p.x*58.+1.4*sin(p.x*9.+.25*sin(t*.5))+.2*sin(p.y*3.)); vec4 k=texture(tMap,p*3.1); float th=mix(.80,1.06,f)*mix(1.,.72,k.a*.6);
 float d=0.; d=max(d,who(p,-.9+mod(t*.105,2.6),1.60,1.)*.85); d=max(d,who(p,.95-mod(t*.072+.9,2.9),1.47,.95)*.7); d=max(d,who(p,-.24+.05*sin(t*.31),1.16,1.05)*.6); d=max(d,who(p,.30+.04*sin(t*.23+2.),1.10,1.)*.55); d=max(d,who(p,-1.1+mod(t*.19+1.3,3.1),.92,.72)*.6);
 float sun=.72+.42*smoothstep(-.6,.7,p.x+.35*(p.y-1.)); vec3 c=vec3(1.,.90,.72)*uI*th*sun*(1.-.62*d); o=vec4(c*(.86+.14*smoothstep(0.,.15,vU.y)),1.); }`, uniforms: { tMap: { value: this.T.tulle }, uTime: G.uTime, uI: { value: 2 } } });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.06), m); g.position.set(0, 5 * D.H + 1.03, -2.655); g.visible = false; this.group.add(g); return g;
  }
  makeGlow() { // ampulün çevresindeki sıcak pus
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vU; void main(){ vU=uv*2.-1.; vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); c.xy+=position.xy*.5; gl_Position=projectionMatrix*c; }', fragmentShader: 'precision highp float; in vec2 vU; layout(location=0) out vec4 o; uniform vec3 uLamp; uniform float uI; void main(){ float r=length(vU); float a=exp(-r*r*6.)*.35+exp(-r*8.); a*=1.-smoothstep(.7,1.,r); o=vec4(uLamp*uI*a*.018,1.); }', uniforms: { uLamp: G.uLampS, uI: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); g.frustumCulled = false; g.renderOrder = 7; g.visible = false; this.group.add(g); return g;
  }
  print(x, y, z, yaw, left) { // ıslak çıplak ayak izi
    const m = new THREE.Mesh(this.printG, this.printM); m.rotation.set(-Math.PI / 2, 0, yaw, 'YXZ'); m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.z = 0; m.scale.set(left ? -1 : 1, 1, 1); m.position.set(x, y + 0.004, z); m.renderOrder = 2; this.printL.add(m); this.prints.push(m); if (this.prints.length > 70) this.printL.remove(this.prints.shift()); this.printAt = [x, y, z];
  }
  clearPrints() { for (const m of this.prints) this.printL.remove(m); this.prints.length = 0; }
  // defterde yazılı olanlar: o zile gelene kadar yazılmış parçalar; part(i, k): i. parçanın k kadarı
  page(ch) { const n = [0, 0, 2, 4, 5, 5][ch] ?? 7; this.ink.g.visible = true; INK.forEach((_, i) => this.part(i, i < n ? 1 : 0)); }
  part(i, k) { const m = this.ink.parts[i], n = m.geometry.index.count / 6; m.visible = k > 0; m.geometry.setDrawRange(0, Math.ceil(c01(k) * n) * 6); }
  show(it, x, y, z, ry = 0) { it.g.visible = true; it.base?.(1); it.g.position.set(x, y, z); it.g.rotation.set(0, ry, 0); return it; }
  hide(...its) { for (const i of its) i.g.visible = false; }
  hang(it, socketY, x, slot, z) { it.g.visible = true; it.g.position.set(x, slot * D.H + socketY, z); it.g.rotation.set(Math.PI, 0.6, 0); }

  update(dt, t, cam, player) {
    const b = this.b, sun = this.sunK; for (const q of this.sun) { if (q.power) q.power(sun); else { q.visible = sun > 0.01; q.material.uniforms.uPx.value = this.px || 900; } } { const q = c01((Math.hypot(cam.position.x, cam.position.z + 0.3) - 0.9) / 2.6); this.ray.power(b.door9 * (0.07 + 0.30 * q * q * (3 - 2 * q))); } // uzaktan eşik ışır, içine girince renkler geri gelir
    for (const i of this.items) { if (!i.g.visible) continue; if (i.view) b.light(i.u, player.x, player.y + 1.0, player.z); else if (i.at) b.light(i.u, i.at[0], i.at[1] + 0.06, i.at[2]); else { const p = i.g.position; b.light(i.u, p.x, p.y + (i.dy || 0.06), p.z); } }
    if (this.prints.length && this.printAt) b.light(this.printU, this.printAt[0], this.printAt[1] + 0.05, this.printAt[2]);
    for (const s of this.strips) { s.I += (s.t - s.I) * (1 - Math.exp(-dt * s.k)); s.u.uI.value = s.I * (s.tv ? 0.55 + 0.45 * Math.abs(Math.sin(Math.floor(t * 2.6 + Math.sin(t * 1.3)) * 12.9898) * 43758.5453 % 1) + 0.06 * Math.sin(t * 23) : 1 + 0.03 * Math.sin(t * 9 + s.gap.position.x)); s.gap.visible = s.fl.visible = s.I > 0.003; }
  }
}
