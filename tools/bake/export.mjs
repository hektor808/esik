// node export.mjs <modül> <boyut> <çıktı.bin>
import fs from 'node:fs';
import { build, lights, neighbours, load, probes, PAINT } from '../../game/src/world/modules.js';
import { MATS, matOf } from '../../game/src/world/mats.js';
import { PROPS } from '../../game/src/world/props.js';
import { iz } from './iz.mjs';
const [name, size, out] = [process.argv[2], +process.argv[3], process.argv[4]];
if (load) await load((f) => fs.readFileSync(new URL('../../game/assets/' + f, import.meta.url)));
const names = Object.keys(MATS);
const SPILL = process.env.SPILL && name === 'B'; // kapıcı dairesinin kapısı açık: içeriden taşan ışık (kanal 4)
const main = build(name), nb = (process.env.ALONE ? [] : SPILL ? [...neighbours(name), 'K'] : neighbours(name)).map((m) => build(m));
main.geo.pack(size); fs.writeFileSync(out + '.iz', String(iz(main.geo))); // encode.py okur
// açık duran kapı: parçayı menteşesinden çevirip öyle pişir
const open = (part, ang, g = main.geo) => { const { pivot: p, hinge } = g.parts.get(part), a = -hinge * ang, c = Math.cos(a), s = Math.sin(a), done = new Set(); for (const [k, idx] of g.groups) if (k.endsWith('@' + part)) for (const i of idx) if (!done.has(i)) { done.add(i); const x = g.pos[i * 3] - p[0], z = g.pos[i * 3 + 2] - p[2], nx = g.nrm[i * 3], nz = g.nrm[i * 3 + 2]; g.pos[i * 3] = p[0] + x * c + z * s; g.pos[i * 3 + 2] = p[2] - x * s + z * c; g.nrm[i * 3] = nx * c + nz * s; g.nrm[i * 3 + 2] = -nx * s + nz * c; } };
if (SPILL) for (const m of nb) for (const k of [...m.geo.groups.keys()]) if (k.endsWith('@kapi')) m.geo.groups.delete(k); // kanadın oda yüzü de onunla açılır: boşlukta durup ışığı kesmesin
if (SPILL) open('L', 1.66); if (name === 'SON') open('C', 1.5); if (name === 'T4S') open('C', 1.5, nb[1].geo);
// SHEET=1 (N9): örtü inmiş hâlde; yalnız örtünün köşeleri pişer, oyun iki hâl arasında geçer
let only = null; if (process.env.SHEET) { const g = main.geo, { r, s, t } = g.parts.get('ortu').xf, d = PROPS.sheet_chair, F = d.frames[d.frames.length - 1], lo = Math.min(...[...g.groups].filter(([k]) => k.endsWith('@ortu')).flatMap(([, ix]) => [ix.reduce((a, b) => Math.min(a, b), Infinity)])); only = [lo, lo + d.n]; const M = (v, k, tr) => [0, 1, 2].map((c) => (r[c * 3] * v[0] + r[c * 3 + 1] * v[1] + r[c * 3 + 2] * v[2]) * k + (tr ? t[c] : 0)); for (let i = 0; i < d.n; i++) { const a = M(F.pos.subarray(i * 3, i * 3 + 3), s, 1), n = M(F.nrm.subarray(i * 3, i * 3 + 3), 1, 0); for (let c = 0; c < 3; c++) { g.pos[(lo + i) * 3 + c] = a[c]; g.nrm[(lo + i) * 3 + c] = n[c]; } } }
const P = [], N = [], C = [], U = [], T = [], VL = [];
let base = 0;
const put = (m, target) => {
  const g = m.geo, dy = m.y - main.y, n = g.cid.length;
  for (let i = 0; i < n; i++) { P.push(g.pos[i * 3] + (m.dx || 0), g.pos[i * 3 + 1] + dy, g.pos[i * 3 + 2]); U.push(target ? g.uv1[i * 2] : -1, target ? g.uv1[i * 2 + 1] : -1); }
  for (const v of g.nrm) N.push(v); for (const v of g.col) C.push(v);
  for (const [key, idx] of g.groups) {
    const mt = MATS[matOf(key)], id = names.indexOf(matOf(key)); if (!mt) throw new Error('malzeme yok: ' + key);
    for (let i = 0; i < idx.length; i += 3) {
      const lm = g.cid[idx[i]] >= 0;
      T.push(idx[i] + base, idx[i + 1] + base, idx[i + 2] + base, id, target && mt.bake && !only ? (lm ? 1 : 2) : 0);
    }
  }
  if (target) for (let i = only ? only[0] : 0; i < (only ? only[1] : n); i++) if (g.cid[i] < 0) VL.push(i);
  base += n;
};
const AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
put(main, true); for (const m of nb) put(m, false);
const PR = only ? [] : probes(name); for (const q of PR) for (const n of AX) { VL.push(base++); P.push(...q); N.push(...n); C.push(1, 1, 1, 1); U.push(-1, -1); } // 6 yönlü ışık sondaları
const L = SPILL ? lights('K').filter((l) => l.ch === 0).map((l) => ({ ...l, ch: 4 })) : lights(name), nv = P.length / 3, nt = T.length / 5;
const LA = new Float32Array(L.length * 16);
L.forEach((l, i) => LA.set([l.type, l.ch, ...l.p, l.rad || 0, ...(l.u || [0, 0, 0]), ...(l.v || [0, 0, 0]), l.I, 0, 0, 0], i * 16));
const MA = new Float32Array(names.length * 8);
names.forEach((k, i) => { const m = k === 'wall' && PAINT[name] ? { ...MATS[k], paint: PAINT[name] } : MATS[k]; MA.set([...m.alb, m.type || 0, m.occ, ...(m.paint || [0, 0, 0])], i * 8); });
const fd = fs.openSync(out, 'w'), w = (a) => fs.writeSync(fd, Buffer.from(a.buffer, a.byteOffset, a.byteLength));
w(new Int32Array([0x45534b31, nv, nt, names.length, L.length, size, VL.length, 0]));
w(new Float32Array(P)); w(new Float32Array(N)); w(new Float32Array(C)); w(new Float32Array(U)); w(new Int32Array(T)); w(MA); w(LA); w(new Int32Array(VL));
fs.closeSync(fd);
console.log(name, 'sonda', PR.length, 'köşe', nv, 'üçgen', nt, 'VL', VL.length, 'yoğunluk', main.geo.density.toFixed(1), 'tx/m', 'parça', main.geo.charts.length);
