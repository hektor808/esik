// Apartman: modülleri kurar, lightmap'leri açar, lamba durumlarını shader'lara dağıtır.
import * as THREE from 'three';
import * as D from '../world/dims.js';
import { build, fixtures, probes, PAINT } from '../world/modules.js';
import { loadProps } from '../world/props.js';
import { unpack } from '../world/paket.js';
import { matOf } from '../world/mats.js';
import { surface, white, G, EMAX } from './surface.js';
import { globeMat, neonMat, brickMat, frostMat, skyMat, glowMat, voidMat } from './special.js';

export const BASE = globalThis.__ASSETS || new URL('../../assets/', import.meta.url).href;
const UNPACK = `precision highp float; precision highp sampler2D; uniform sampler2D t; uniform int row; uniform int S; layout(location=0) out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=vec4(texelFetch(t,p+ivec2(0,row*S),0).r,texelFetch(t,p+ivec2(S,row*S),0).r,texelFetch(t,p+ivec2(2*S,row*S),0).r,1.); }`;

// Renk ve saydamlığı ayrı dosyada duran dokular (tools/tex/ayir.py): WebKit saydam pikselin rengini siler, boya kalkığı kararır, lekelerin çevresi saçaklanır
const ALFA = new Set(['signs', 'paint_c', 'tulle']), MERGE = `precision highp float; precision highp sampler2D; uniform sampler2D t,a; layout(location=0) out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=vec4(texelFetch(t,p,0).rgb,texelFetch(a,p,0).r); }`;

// Tek dosyalık sürümde varlıklar sayfaya gömülüdür; aynı arayüzden okunur.
export async function asset(path, kind) {
  const em = globalThis.__EMBED?.[path];
  if (em) { const b = Uint8Array.from(atob(em), (c) => c.charCodeAt(0)); return kind === 'blob' ? new Blob([b]) : b.buffer; }
  for (let i = 0; ; i++) { try { const r = await fetch(BASE + path); if (!r.ok) throw new Error(path + ' ' + r.status); return await (kind === 'blob' ? r.blob() : r.arrayBuffer()); } catch (e) { if (i >= 2) throw e; await new Promise((k) => setTimeout(k, 400 * (i + 1))); } }
}
export const bitmap = async (path) => { const b = await asset(path, 'blob'); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { return createImageBitmap(b); } }; // seçenekleri tanımayan eski Safari

export const TEX = { color: ['terrazzo_c', 'paint_c', 'plaster_c', 'wood_c', 'parquet_c', 'roller_c', 'weave_c', 'knit_c', 'signs', 'rugs', 'tulle'], data: ['terrazzo_n', 'paint_n', 'plaster_n', 'wood_n', 'parquet_n', 'weave_n', 'knit_n', 'grunge', 'sky'] };
const SKIP = new Set(['decal', 'sign', 'dial', 'glow', 'globe', 'neon', 'frost', 'sky', 'tulle', 'void', 'brick']); // elde ampul gölgesine girmeyenler

export class Building {
  constructor(renderer) { this.r = renderer; this.tex = {}; this.lm = {}; this.vl = {}; this.geo = {}; this.inst = []; this.group = new THREE.Group(); this.casters = new THREE.Group(); this.A = {}; this.B = {}; this.moon = 1; this.neon = {}; this.room = { bulb: 1, fire: 1 }; this.spill = 0; this.flat = { bulb: 0, sun: 0 }; this.day = this.door9 = 0; }

  async texture(name, { srgb = true, aniso = 8 } = {}) {
    const [im, al] = await Promise.all([bitmap('tex/' + name + '.webp'), ALFA.has(name) ? bitmap('tex/' + name + '_a.webp') : null]), space = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, wrap = name !== 'signs' && name !== 'rugs' && name !== 'sky' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, an = Math.min(aniso, this.r.capabilities.getMaxAnisotropy());
    const raw = (b, c, mip) => { const t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = c; if (mip) { t.wrapS = t.wrapT = wrap; t.anisotropy = an; t.minFilter = THREE.LinearMipmapLinearFilter; } else t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = mip; t.needsUpdate = true; return t; };
    if (al) { const t = raw(im, space, false), a = raw(al, THREE.NoColorSpace, false), m = this.quad('merge', MERGE, { t: { value: null }, a: { value: null } }), rt = new THREE.WebGLRenderTarget(im.width, im.height, { depthBuffer: false, colorSpace: space, wrapS: wrap, wrapT: wrap, anisotropy: an, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); m.uniforms.t.value = t; m.uniforms.a.value = a; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); this.r.setRenderTarget(null); for (const q of [t, a]) q.dispose(); im.close?.(); al.close?.(); return (this.tex[name] = rt.texture); }
    const t = raw(im, space, true); this.r.initTexture(t); return (this.tex[name] = t);
  }
  // tam ekran üçgeni: açılışta dokuları kartta açmak için
  quad(id, fs, uniforms) {
    if (!this.q) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.qc = new THREE.Camera(); this.qm = {}; }
    return (this.q.material = this.qm[id] ||= new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs, uniforms, depthTest: false, depthWrite: false }));
  }
  async textures(tick = () => {}) { await Promise.all([...TEX.color.map((n) => this.texture(n).then(tick)), ...TEX.data.map((n) => this.texture(n, { srgb: false }).then(tick))]); G.tGrunge.value = this.tex.grunge; }
  async lightmap(name) {
    const [bmp, js] = await Promise.all([bitmap('lm/' + name + '.webp'), asset('lm/' + name + '.bin', 'buffer').then(unpack)]);
    const S = js.size, t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    const m = this.quad('unpack', UNPACK, { t: { value: null }, row: { value: 0 }, S: { value: S } });
    m.uniforms.t.value = t; m.uniforms.S.value = S; const out = [];
    for (let row = 0; row < 3; row++) { m.uniforms.row.value = row; const rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); out.push(rt.texture); }
    this.r.setRenderTarget(null); t.dispose(); bmp.close?.();
    this.lm[name] = { t: out, S }; this.vl[name] = js.vl; if (name === 'N9') this.vlDown = (await unpack(await asset('lm/N9s.bin', 'buffer'))).vl; // örtünün inmiş hâlinin ışığı
  }
  async loadProps(names) { return loadProps((f) => asset(f, 'buffer'), names); }

  // Geo -> three geometrileri (malzeme başına)
  geometry(name) {
    if (this.geo[name]) return this.geo[name];
    const { geo: g } = build(name); g.pack(this.lm[name].S);
    const F = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
    const at = { position: F(g.pos, 3), normal: F(g.nrm, 3), uv: F(g.uv, 2), uv1: F(g.uv1, 2), color: F(g.col, 4) };
    const n = g.cid.length, a0 = new Uint8Array(n * 3), a1 = new Uint8Array(n * 3), a2 = new Uint8Array(n * 3), v = this.vl[name]; let k = 0;
    for (let i = 0; i < n; i++) if (g.cid[i] < 0) { for (let c = 0; c < 3; c++) { a0[i * 3 + c] = v[k * 9 + c]; a1[i * 3 + c] = v[k * 9 + 3 + c]; a2[i * 3 + c] = v[k * 9 + 6 + c]; } k++; }
    const U = (a) => new THREE.BufferAttribute(a, 3, true); at.aV0 = U(a0); at.aV1 = U(a1); at.aV2 = U(a2);
    // sondalar
    const pp = probes(name), pr = pp.map((p, i) => { const f = new Float32Array(54); for (let d = 0; d < 6; d++) for (let c = 0; c < 9; c++) { const e = (v[(k + i * 6 + d) * 9 + c] ?? 0) / 255; f[d * 9 + c] = c < 6 ? e * e * e * EMAX : e; } return { p, f }; });
    { const t = (q) => q.f.reduce((s, x, i) => s + (i % 9 < 6 ? x : 0), 0), M = pr.map(t).sort((a, b) => a - b)[pr.length >> 1]; for (let i = pr.length; i--;) if (t(pr[i]) < M * 0.14) pr.splice(i, 1); } // örtünün altında kalan kör sonda: önündeki ayakkabıyı karartmasın
    const list = [], stat = [], mov = [], cloth = [];
    for (const [key, idx] of g.groups) {
      const mat = matOf(key), part = key.split('@')[1] || '', own = part && g.parts.get(part)?.own; if (!SKIP.has(mat) && !own) { if (part) mov.push([part, idx]); else for (const i of idx) stat.push(i); }
      const split = [[], [], [], []], iki = name === 'B' && !part && (mat === 'frame' || mat === 'marble'); for (let i = 0; i < idx.length; i += 3) split[(g.cid[idx[i]] < 0 ? 1 : 0) + (iki && g.pos[idx[i] * 3] > 0 ? 2 : 0)].push(idx[i], idx[i + 1], idx[i + 2]); // bodrumda sağdaki kömürlük kapısının kasası ayrı parça: kapıcı odasından çizilmez
      split.forEach((ix, q) => { if (!ix.length) return; const vlit = q & 1; let A = at, I = ix; let src = null; if (own) { [A, I, src] = compact(at, ix); } const b = new THREE.BufferGeometry(); if (src) { b.userData.src = src; if (name === 'N9') b.userData.vl = [0, 1, 2].map((q) => { const a = A['aV' + q].array.slice(), d = new Uint8Array(a.length); src.forEach((o, k) => { for (let c = 0; c < 3; c++) d[k * 3 + c] = this.vlDown[o * 9 + q * 3 + c]; }); return [a, d]; }); } for (const q in A) { if (!vlit && q[0] === 'a') continue; b.setAttribute(q, A[q]); } b.setIndex(I); const c = bounds(A.position.array, I); b.boundingBox = c.box; b.boundingSphere = c.sphere; list.push({ key, mat, part, vlit: !!vlit, b, sag: q > 1 }); if (own && !SKIP.has(mat)) cloth.push([part, b]); }); // şekil değiştiren kumaşın gölgesi de onunla değişir
    }
    const caster = (ix) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', at.position); b.setIndex(ix); const c = bounds(g.pos, ix); b.boundingBox = c.box; b.boundingSphere = c.sphere; return b; };
    return (this.geo[name] = { list, parts: g.parts, probes: pr, fix: fixtures(name), shadow: stat.length ? caster(stat) : null, shadowParts: [...mov.map(([p, ix]) => [p, caster(ix)]), ...cloth] });
  }

  material(mat, modU, vlit, name) {
    const T = this.tex, o = { vlit }, paint = PAINT[name] || [0.27, 0.37, 0.295], warm = name === 'N9';
    switch (mat) {
      case 'wall': return surface(modU, { ...o, wall: 1, map: T.paint_c, nrm: T.paint_n, map2: T.plaster_c, nrm2: T.plaster_n, scale: 0.5, scale2: 0.5, tint: paint, tint2: [1.00, 0.93, 0.79], bump: 0.7 });
      case 'ceil': return surface(modU, { ...o, map: T.plaster_c, nrm: T.plaster_n, scale: 0.5, tint: [1.02, 0.94, 0.79] });
      case 'side': return surface(modU, { ...o, map: T.plaster_c, nrm: T.plaster_n, scale: 0.7, tint: [0.92, 0.85, 0.70] });
      case 'floor': return surface(modU, { ...o, floor: 1, map: T.terrazzo_c, nrm: T.terrazzo_n, scale: 1.0, tint: [1.12, 1.06, 0.94], rough: 0.95 });
      case 'step': return surface(modU, { ...o, floor: 1, map: T.terrazzo_c, nrm: T.terrazzo_n, scale: 1.0, tint: [1.02, 0.95, 0.83], rough: 1.0 });
      case 'parquet': return surface(modU, { ...o, floor: 1, map: T.parquet_c, nrm: T.parquet_n, scale: 1.0, tint: [0.86, 0.80, 0.74], rough: 1.05, bump: 0.8, f0: 0.045 });
      case 'roller': return surface(modU, { ...o, map: T.roller_c, nrm: T.plaster_n, nuv: 1, scale: 1.25, scale2: 0.5, tint: [1.0, 0.95, 0.88], bump: 0.6 });
      case 'skirt': return surface(modU, { ...o, map: T.terrazzo_c, nrm: T.terrazzo_n, scale: 1.3, tint: [0.36, 0.33, 0.29], rough: 0.9 });
      case 'marble': return surface(modU, { ...o, map: T.plaster_c, nrm: T.plaster_n, scale: 1.1, tint: [0.98, 0.93, 0.84], rough: 0.42, bump: 0.35 });
      case 'wood': return surface(modU, { ...o, map: T.wood_c, nrm: T.wood_n, scale: 1.0, tint: [0.50, 0.50, 0.56], rough: 0.85, bump: 0.7, f0: 0.045 });
      case 'frame': return surface(modU, { ...o, map: T.wood_c, nrm: T.wood_n, scale: 1.0, tint: warm ? [1.25, 1.25, 1.25] : [0.56, 0.57, 0.62], rough: 0.95, bump: 0.7, f0: 0.045 });
      case 'rug': return surface(modU, { ...o, map: T.rugs, nrm: T.weave_n, wuv: 1, scale: 1, scale2: 3.2, rough: 1, bump: 0.9, f0: 0.02, soft: 1 });
      case 'cloth': return surface(modU, { ...o, map: T.weave_c, nrm: T.weave_n, scale: 7, tint: [1.2, 1.2, 1.2], rough: 1, bump: 0.30, f0: 0.02, double: 1, soft: 1 });
      case 'iron': return surface(modU, { ...o, tint: [0.030, 0.042, 0.036], rough: 0.42, f0: 0.05 });
      case 'rail': return surface(modU, { ...o, tint: [0.085, 0.026, 0.018], rough: 0.30, f0: 0.05 });
      case 'metal': return surface(modU, { ...o, tint: [1, 1, 1], rough: 0.32, metal: 0.85 });
      case 'leaf': return surface(modU, { ...o, tint: [1, 1, 1], rough: 0.5, double: 1 });
      case 'decal': return surface(modU, { ...o, decal: 1, map: T.signs, rough: 0.7 });
      case 'sign': return surface(modU, { ...o, decal: 1, solid: 1, map: T.signs, rough: 0.72 });
      case 'dial': return surface(modU, { ...o, decal: 1, solid: 1, map: T.signs, rough: 0.35, em: 0 });
      case 'tulle': return surface(modU, { ...o, decal: 1, tulle: 1, double: 1, map: T.tulle, rough: 1, em: 0.42, tint: [0.9, 0.9, 0.86] });
      case 'globe': return globeMat(modU, name);
      case 'neon': return neonMat(modU);
      case 'brick': return brickMat(modU);
      case 'frost': return name === 'K' ? frostMat(modU, 0.52, [3.9, 9]) : frostMat(modU, 1.02, [0.42, 2.0]);
      case 'sky': return skyMat(modU, T.sky);
      case 'glow': return glowMat(modU);
      case 'void': return (this.voidM ||= voidMat());
      default: return surface(modU, { ...o, tint: [1, 1, 1], rough: 0.5 });
    }
  }

  // Prova: gölgelendiricinin derlenmesi dokuya, geometriye bağlı değil ve ilk açılışın en ağır işi. Varlıklar inerken boş bir üçgenle hepsi bir kez çizilir; derleme beklemeyle örtüşür.
  // Listede eksik kalan tür zarar vermez, ısınma karesinde derlenir (denetleyen: prova sahnesi)
  async rehearse(post) {
    const g = new THREE.BufferGeometry(), F = (n, k, a) => g.setAttribute(n, new THREE.BufferAttribute(a || new Float32Array(3 * k).fill(0.5), k, !!a && n[0] === 'a')); F('position', 3, new Float32Array([-9, -9, -2, 9, -9, -2, 0, 9, -2])); F('normal', 3, new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1])); F('uv', 2); F('uv1', 2); F('color', 4); for (const n of ['aV0', 'aV1', 'aV2']) F(n, 3, new Uint8Array(9));
    const s = new THREE.Scene(), u = lightUniforms(), pu = lightUniforms(true), tex = this.tex, M = [], W = { map: white, nrm: white }; for (const q of [u, pu]) for (const k of ['tLM0', 'tLM1', 'tLM2']) q[k] = { value: white }; this.tex = new Proxy({}, { get: () => white });
    for (const k of ['wall', 'ceil', 'floor', 'roller', 'rug', 'decal', 'globe', 'neon', 'brick', 'frost', 'sky', 'glow', 'void']) M.push(this.material(k, u, false, 'T1')); for (const k of ['iron', 'leaf', 'rug', 'cloth', 'decal', 'sign', 'tulle']) M.push(this.material(k, u, true, 'T1')); this.tex = tex;
    for (const o of [{}, { skin: 1 }, { ...W, soft: 1 }, { ...W, soft: 1, double: 1 }, { ...W, decal: 1 }, { ...W, decal: 1, solid: 1 }, { viewm: 1 }, { viewm: 1, skin: 1 }, { ...W, viewm: 1, soft: 1 }]) M.push(surface(pu, { probe: 1, ...o }));
    for (const m of M) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; s.add(q); } const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 9); cam.updateMatrixWorld(true); try { await this.r.compileAsync(s, cam); post.size(64, 36); post.render(s, cam); } catch { /* ısınma karesi halleder */ } this.known = new Set(this.r.info.programs.map((p) => p.cacheKey));
    return () => { for (const m of M) if (m !== this.voidM) m.dispose(); g.dispose(); }; // gerçekleri kurulduktan sonra bırakılır
  }

  // name: modül, slot: kat yuvası (sonsuz merdivende aynı modül birden çok yuvada olabilir)
  add(name, slot) {
    const g = this.geometry(name), lm = this.lm[name], v = (x) => ({ value: x }), u = { ...lightUniforms(), tLM0: v(lm.t[0]), tLM1: v(lm.t[1]), tLM2: v(lm.t[2]), uLmSize: v(lm.S) };
    if (name === 'K' || name === 'N9') u.uLamp = G.uLampS; if (name === 'B') u.uT2 = v(new THREE.Color(1, 1, 1)); // merdiven lambası kızarırken odanınki kızarmaz
    if (name === 'K') u.uT1 = v(new THREE.Color(1, 0.40, 0.17)); if (name === 'N9') u.uT1 = v(new THREE.Color(1, 1.12, 1.55)); if (name === 'SON' || name === 'T4S') { u.uT1 = v(new THREE.Color(0.30, 0.47, 1.0)); u.uMoon = v(new THREE.Color(1, 0.90, 0.72)); }
    const m = { name, slot, u, g, group: new THREE.Group(), parts: {}, mats: {}, casters: new THREE.Group() };
    if (name === 'T4S') m.gun = { ...u, uI0: v(new THREE.Vector3()), uI1: v(new THREE.Vector3()) }; // camın ve sönük kürenin ışığı gökyüzünden, kapıdan değil
    for (const e of g.list) {
      const key = e.mat + (e.vlit ? 'v' : ''), mt = (m.mats[key] ||= this.material(e.mat, m.gun && (e.mat === 'brick' || e.mat === 'globe') ? m.gun : u, e.vlit, name)), me = new THREE.Mesh(e.b, mt); me.matrixAutoUpdate = false; me.userData.mat = e.mat; me.userData.sag = e.sag;
      if (mt.transparent) me.renderOrder = e.mat === 'tulle' ? 3 : 1;
      if (e.part) this.part(m, e.part).inner.add(me); else m.group.add(me);
    }
    if (g.shadow) { const c = new THREE.Mesh(g.shadow); c.matrixAutoUpdate = false; m.casters.add(c); }
    for (const [p, b] of g.shadowParts) { const c = new THREE.Mesh(b); c.matrixAutoUpdate = false; const P = this.part(m, p); (P.shadows ||= []).push(c); m.casters.add(c); }
    this.place(m, slot); this.group.add(m.group); this.casters.add(m.casters); this.inst.push(m); return m;
  }
  part(m, name) {
    if (m.parts[name]) return m.parts[name]; const d = m.g.parts.get(name), p = new THREE.Group(), i = new THREE.Group(); i.position.set(-d.pivot[0], -d.pivot[1], -d.pivot[2]); p.position.set(...d.pivot); p.add(i); p.inner = i; p.def = d; p.home = p.position.clone(); m.group.add(p); return (m.parts[name] = p);
  }
  place(m, slot) {
    m.slot = slot; const y = slot * D.H, f = m.g.fix; m.y = y; m.group.position.y = y; m.casters.position.y = y; m.group.updateMatrixWorld(true);
    f.lp.forEach((a, i) => m.u.uLP.value[i].set(a[0], a[1] + (a[1] > 90 ? 0 : y), a[2])); f.win.forEach((w, i) => { m.u.uWin.value[i].set(w[0], w[1], w[2] + y, w[3]); m.u.uWinZ.value.setComponent(i, w[4]); }); m.u.uWinK.value = m.name === 'SON' ? -1 : 1; // eksi: yalnız önündekilere yansır (açık kapının kanadı arkada kalır)
    if (f.neon) m.u.uNeon.value.set(f.neon[0], f.neon[1] + y, f.neon[2] + 0.02, 1); else m.u.uNeon.value.set(0, 999, 0, 0);
  }
  remove(m) { this.group.remove(m.group); this.casters.remove(m.casters); this.inst.splice(this.inst.indexOf(m), 1); for (const k in m.mats) if (m.mats[k] !== this.voidM) m.mats[k].dispose(); }
  // her karede: lamba şiddetleri
  update() {
    const A = (i) => this.A[i] ?? 0, B = (i) => this.B[i] ?? 0;
    const a = G.uLamp.value, c = G.uLampS.value;
    for (const m of this.inst) {
      const n = m.slot, u = m.u; if (u.uT2) u.uT2.value.setRGB(c.r / a.r, c.g / a.g, c.b / a.b);
      if (m.name === 'K') { u.uI0.value.set(this.room.bulb, this.room.fire, 0); u.uI1.value.set(0, 0, this.moon); } else if (m.name === 'N9') { u.uI0.value.set(this.flat.bulb, this.flat.sun, 0); u.uI1.value.set(0, 0, this.flat.moon || this.moon); }
      else if (m.name === 'SON' || m.name === 'T4S') { u.uI0.value.set(A(n), this.day, 0); u.uI1.value.set(0, 0, this.door9); m.gun?.uI1.value.set(0, 0, this.moon); }
      else { u.uI0.value.set(A(n), B(n), A(n + 1)); u.uI1.value.set(B(n - 1), m.name === 'G' ? A(n) : m.name === 'B' ? Math.max(this.room.bulb, this.room.fire * 0.34) * this.spill * (n === -1 ? 1 : 0) : A(n - 1), this.moon); u.uNeon.value.w = this.neon[n] ?? 1; }
    }
  }
  syncCasters() { for (const m of this.inst) { m.casters.visible = m.group.visible; for (const k in m.parts) { const p = m.parts[k]; if (!p.shadows) continue; p.updateMatrix(); p.inner.updateMatrix(); for (const c of p.shadows) { c.visible = p.visible; c.matrix.multiplyMatrices(p.matrix, p.inner.matrix); } } m.casters.updateMatrixWorld(true); } }

  // hareketli nesneye ışık: bulunduğu modülün lambaları + en yakın sondalar
  moduleAt(x, y, z) {
    const k = Math.floor((y + 0.05) / D.H); let st = null, rm = null; for (const i of this.inst) { if (i.slot !== k || i.partial) continue; if (i.name === 'K' || i.name === 'N9') rm = i; else if (!st || i.g.list.length > st.g.list.length) st = i; } return z < -0.13 && st?.name !== 'G' && rm ? rm : st || rm;
  }
  light(u, x, y, z) {
    const m = this.moduleAt(x, y, z);
    if (!m) return null; const s = m.u; u.uI0.value.copy(s.uI0.value); u.uI1.value.copy(s.uI1.value); for (let i = 0; i < 5; i++) u.uLP.value[i].copy(s.uLP.value[i]); for (let i = 0; i < 2; i++) u.uWin.value[i].copy(s.uWin.value[i]); u.uWinZ.value.copy(s.uWinZ.value); u.uWinK.value = s.uWinK.value; u.uNeon.value.copy(s.uNeon.value); if (s.uT1) u.uT1.value.copy(s.uT1.value); else u.uT1.value.setRGB(1, 1, 1); if (s.uT2) u.uT2.value.copy(s.uT2.value); else u.uT2.value.setRGB(1, 1, 1); u.uLamp.value.copy((s.uLamp || G.uLamp).value);
    const near = []; for (const p of m.g.probes) { const a = p.p[0] - x, b = (p.p[1] + m.y - y) * 1.4, c = p.p[2] - z, d = a * a + b * b + c * c; if (near.length < 4) { near.push([d, p]); near.sort((i, j) => i[0] - j[0]); } else if (d < near[3][0]) { near[3] = [d, p]; near.sort((i, j) => i[0] - j[0]); } }
    let W = 0; const f = (this.pf ||= new Float32Array(54)); f.fill(0); for (const [d, p] of near) { const w = 1 / (d * d + 0.002); W += w; for (let i = 0; i < 54; i++) f[i] += p.f[i] * w; }
    for (let d = 0; d < 6; d++) { const k = d * 9; u.uPr0.value[d].set(f[k] / W, f[k + 1] / W, f[k + 2] / W); u.uPr1.value[d].set(f[k + 3] / W, f[k + 4] / W, f[k + 5] / W); u.uPr2.value[d].set(f[k + 6] / W, f[k + 7] / W, 1); }
    return m;
  }
}

const V3 = (n) => Array.from({ length: n }, () => new THREE.Vector3());
export const lightUniforms = (probe = false) => { const v = (x) => ({ value: x }); const u = { uLmSize: v(1), uI0: v(new THREE.Vector3()), uI1: v(new THREE.Vector3()), uLP: v(V3(5)), uWin: v([new THREE.Vector4(), new THREE.Vector4()]), uWinZ: v(new THREE.Vector2()), uWinK: v(1), uNeon: v(new THREE.Vector4(0, 999, 0, 0)) }; if (probe) { u.uT1 = v(new THREE.Color(1, 1, 1)); u.uT2 = v(new THREE.Color(1, 1, 1)); u.uLamp = v(new THREE.Color().copy(G.uLampS.value)); u.uPr0 = v(V3(6)); u.uPr1 = v(V3(6)); u.uPr2 = v(V3(6)); u.tLM0 = v(null); u.tLM1 = v(null); u.tLM2 = v(null); } return u; };

function compact(at, ix) { // yalnız kullanılan köşelerle ayrı tamponlar (şekil değiştiren kumaş)
  const map = new Map(), I = []; for (const i of ix) { let k = map.get(i); if (k === undefined) map.set(i, k = map.size); I.push(k); } const A = {};
  for (const q in at) { const s = at[q], a = new s.array.constructor(map.size * s.itemSize); for (const [o, k] of map) for (let c = 0; c < s.itemSize; c++) a[k * s.itemSize + c] = s.array[o * s.itemSize + c]; A[q] = new THREE.BufferAttribute(a, s.itemSize, s.normalized); } for (const q of ['position', 'normal', 'aV0', 'aV1', 'aV2']) A[q]?.setUsage(THREE.DynamicDrawUsage); const o = [...map.keys()]; let lo = Infinity; for (const i of o) lo = Math.min(lo, i); return [A, I, Uint32Array.from(o, (i) => i - lo)];
}
function bounds(pos, ix) {
  const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of ix) box.expandByPoint(v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
  return { box, sphere: box.getBoundingSphere(new THREE.Sphere()) };
}
