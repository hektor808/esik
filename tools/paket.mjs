// Geometri ve köşe ışığını paketler: node tools/paket.mjs            → game/assets/{geo,lm} içindeki bütün .json'ları .bin yapar, .json'u siler
//                                     node tools/paket.mjs a.json …     → yalnız bunlar
//                                     node tools/paket.mjs --yenile     → var olan .bin'leri açıp yeniden paketler (kodlayıcı değişince)
// Kayıpsızdır: yazılan her paket hemen geri açılıp kaynağıyla bayt bayt karşılaştırılır. Açan: game/src/world/paket.js
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { gzipSync } from 'node:zlib';
import { unpack, normals } from '../game/src/world/paket.js';
const A = join(dirname(fileURLToPath(import.meta.url)), '..', 'game', 'assets'), B64 = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
// json'daki base64 alanlar -> yazılı dizi
export const typed = (d) => { const f = (o) => { if (Array.isArray(o)) return o.map(f); if (!o || typeof o !== 'object') return o; const r = {}; for (const k in o) r[k] = typeof o[k] !== 'string' ? f(o[k]) : B64(o[k], k === 'pos' || k === 'uv' ? Uint16Array : k === 'nrm' ? Int8Array : k === 'idx' ? (o.i32 ? Uint32Array : Uint16Array) : Uint8Array); return r; }; return f(d); };
// Üçgenleri komşudan komşuya dizer, köşeleri ilk göründükleri sırayla numaralar: ardışık köşeler uzayda da yan yana durur, öngörü tutar.
// Köşe sırası değişir; modüllere pişen eşyada bu, modülün yeniden pişirilmesi demektir.
export function sirala(d) {
  const T = d.idx.length / 3, E = new Map(), key = (a, b) => a < b ? a * 65536 + b : b * 65536 + a; for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const k = key(d.idx[t * 3 + e], d.idx[t * 3 + (e + 1) % 3]); (E.get(k) || E.set(k, []).get(k)).push(t); }
  const nb = (t) => { const r = []; for (let e = 0; e < 3; e++) for (const u of E.get(key(d.idx[t * 3 + e], d.idx[t * 3 + (e + 1) % 3]))) if (u !== t && !done[u]) r.push(u); return r; }, done = new Uint8Array(T), num = new Int32Array(d.n).fill(-1), order = [], out = []; let seed = 0, n = 0;
  const open = (t) => (num[d.idx[t * 3]] < 0) + (num[d.idx[t * 3 + 1]] < 0) + (num[d.idx[t * 3 + 2]] < 0), stack = [];
  const emit = (t) => { done[t] = 1; let r = 0; const v = [0, 1, 2].map((e) => d.idx[t * 3 + e]); for (let e = 0; e < 3; e++) if (num[v[e]] < 0) r = (e + 1) % 3; if (open(t) !== 1) r = 0; for (let e = 0; e < 3; e++) { const w = v[(r + e) % 3]; if (num[w] < 0) { num[w] = n++; order.push(w); } out.push(num[w]); } stack.push(t); };
  while (out.length < T * 3) { // önce yeni köşe açmayan komşu, sonra en son açılan kenar
    let next = -1; while (stack.length) { const c = nb(stack[stack.length - 1]); if (!c.length) { stack.pop(); continue; } c.sort((a, b) => open(a) - open(b)); next = c[0]; break; } if (next < 0) { while (done[seed]) seed++; next = seed; } emit(next); }
  for (let v = 0; v < d.n; v++) if (num[v] < 0) { num[v] = n++; order.push(v); }
  const r = { ...d, idx: new d.idx.constructor(out) }; for (const [k, w] of [['pos', 3], ['nrm', 3], ['col', 4], ['uv', 2]]) if (d[k]) { r[k] = new d[k].constructor(d[k].length); order.forEach((o, i) => { for (let c = 0; c < w; c++) r[k][i * w + c] = d[k][o * w + c]; }); } r.order = order; return r;
}
// konumu b bite indirir (yalnız oyunda hareket eden, modüle pişmeyen eşya): 10 cm'lik elde 13 bit = 0,012 mm
export const incelt = (d, b) => { const s = 2 ** (16 - b), pos = d.pos.map((v) => Math.min(65535, Math.round(v / s) * s)); return { ...d, pos }; };
const gz = (b) => gzipSync(b, { level: 9, memLevel: 9 }), cost = (r) => { let s = 0; for (let i = 0; i < r.length; i++) s += Math.log2(1 + Math.abs(r[i])); return s; };
export function pack(obj) {
  const arr = [], P = [], G = []; let body = [];
  const wrap = (v, M) => { v &= M; return v > M >> 1 ? v - M - 1 : v; };
  const res = (a, n, w, c, [k, W, x], M) => { const o = new Int32Array(n), at = (i) => a[i * w + c] - (x ? a[i * w + c - 1] : 0); for (let i = 0; i < n; i++) o[i] = wrap(at(i) - (k && i >= k ? at(i - k) + (W && i > W ? at(i - W) - at(i - W - k) : 0) : 0), M); return o; };
  const planes = (r, t) => { const n = r.length; if (t < 2) return [Uint8Array.from(r, (v) => v & 255)]; const z = Int32Array.from(r, (v) => ((v << 1) ^ (v >> 31)) & 0xffff); return [Uint8Array.from(z, (v) => v & 255), Uint8Array.from(z, (v) => v >> 8)].map((q) => q.subarray(0, n)); };
  const best = (a, n, w, c, t) => { // ucuz ölçüyle eleme, sonra gerçek boyla seçim
    const M = t > 1 ? 0xffff : 0xff, K = [[0, 0, 0]]; for (let k = 1; k < 9; k++) K.push([k, 0, 0]); for (let W = 2; W < Math.min(400, n >> 1); W++) K.push([1, W, 0]); if (c && t < 2) K.push([0, 0, 1], [1, 0, 1], [2, 0, 1], [4, 0, 1]);
    const S = K.map((p) => [cost(res(a, n, w, c, p, M)), p]).sort((p, q) => p[0] - q[0]).slice(0, 7).map(([, p]) => p); for (const p of [[0, 0, 0], [1, 0, 0]]) if (!S.includes(p)) S.push(p);
    let m = null; for (const p of S) { const q = planes(res(a, n, w, c, p, M), t), z = gz(Buffer.concat(q)).length; if (!m || z < m.z) m = { z, p, q }; } return m; };
  const coded = (a, n, w, t) => { const C = [...Array(w)].map((_, c) => best(a, n, w, c, t)); return { z: C.reduce((s, q) => s + q.z, 0), p: C.map((q) => q.p), q: C.flatMap((q) => q.q) }; };
  const add = (a, k, near) => { // near: aynı biçimli önceki dizinin sırası, geom: normal öngörüsü için [konum, üçgen, lo, sz]
    const t = a instanceof Uint8Array ? 0 : a instanceof Int8Array ? 1 : a instanceof Uint16Array ? 2 : 3, id = arr.length; arr.push(a);
    if (k === 'idx') { // ya görülen en büyük köşeye göre ya da önceki üçgenin aynı köşesine göre
      if (Math.max(...Array.from({ length: Math.ceil(a.length / 5e4) }, (_, i) => Math.max(...a.subarray(i * 5e4, i * 5e4 + 5e4)))) > 65535) throw new Error('köşe sayısı'); let hi = 0; const r = Int32Array.from(a, (v) => { const d = hi - v; if (v >= hi) hi = v + 1; return d; }), q = planes(r, 2), z = gz(Buffer.concat(q)).length, m = coded(Int32Array.from(a), a.length / 3, 3, 2), q3 = planes(Int32Array.from({ length: a.length }, (_, i) => r[(i % (a.length / 3)) * 3 + Math.floor(i / (a.length / 3))]), 2), sp = (b) => [0, 1, 2].flatMap((c) => b.map((x) => x.subarray(c * x.length / 3, (c + 1) * x.length / 3))), z3 = gz(Buffer.concat(sp(q3))).length;
      if (z3 < z && z3 < m.z) { P.push([t, 3, a.length / 3, [], -1, 1]); body.push(...sp(q3).map((b) => Buffer.from(b))); } else if (z < m.z) { P.push([t, 1, a.length, [], -1, 1]); body.push(...q.map((b) => Buffer.from(b))); } else { P.push([t, 3, a.length / 3, m.p, -1, 0]); body.push(...m.q.map((b) => Buffer.from(b))); } return id; }
    const w = { pos: 3, nrm: 3, col: 4, uv: 2, vl: 9 }[k], n = a.length / w; let m = { ...coded(a, n, w, t), ref: -1, kind: 0 };
    if (near?.ref >= 0) { const r = arr[near.ref], q = coded(Int32Array.from(a, (v, i) => v - r[i]), n, w, t); if (q.z < m.z) m = { ...q, ref: near.ref, kind: 0 }; }
    if (near?.geom) { const g = near.geom, r = normals(arr[g[0]], arr[g[1]], g[2], g[3]), q = coded(Int32Array.from(a, (v, i) => v - r[i]), n, w, t); if (q.z < m.z) { G.push(g); m = { ...q, ref: -1, kind: 1 + G.length }; } }
    P.push([t, w, n, m.p, m.ref, m.kind]); body.push(...m.q.map((q) => Buffer.from(q))); return id; };
  const mesh = (d) => { const o = {}; for (const k in d) if (!ArrayBuffer.isView(d[k]) && k !== 'frames') o[k] = d[k]; const I = {}; for (const k of ['idx', 'pos', 'nrm', 'col', 'uv', 'vl']) if (d[k]) { I[k] = add(d[k], k, k === 'nrm' && d.idx ? { geom: [I.pos, I.idx, d.lo, d.sz] } : null); o[k] = { $: I[k] }; }
    if (d.frames) { let p = I.pos, q = I.nrm; o.frames = d.frames.map((f) => { p = add(f.pos, 'pos', { ref: p }); q = add(f.nrm, 'nrm', { ref: q, geom: [p, I.idx, d.lo, d.sz] }); return { pos: { $: p }, nrm: { $: q } }; }); } return o; };
  const o = obj.parts ? { parts: Object.fromEntries(Object.entries(obj.parts).map(([k, v]) => [k, mesh(v)])) } : mesh(obj), head = Buffer.from(JSON.stringify({ o, a: P, g: G })), L = Buffer.from([head.length & 255, head.length >> 8 & 255, head.length >> 16]);
  return gz(Buffer.concat([L, head, ...body]));
}
export const same = (a, b) => { if (ArrayBuffer.isView(a)) return a.constructor === b?.constructor && a.length === b.length && a.every((v, i) => v === b[i]); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b || {}).length && k.every((q) => same(a[q], b[q])); } return a === b; };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv.slice(2), again = arg[0] === '--yenile', list = again || !arg.length ? ['geo', 'lm'].flatMap((d) => readdirSync(join(A, d)).filter((f) => f.endsWith(again ? '.bin' : '.json')).map((f) => join(A, d, f))) : arg; let a = 0, b = 0;
  for (const f of list) { const src = readFileSync(f), d = f.endsWith('.bin') ? await unpack(src) : typed(JSON.parse(src)), out = pack(d), to = f.replace(/\.json$/, '.bin'); globalThis.__SADE = false; const x = await unpack(out); globalThis.__SADE = true; const y = await unpack(out); globalThis.__SADE = false; if (!same(d, x) || !same(d, y)) throw new Error('geri açılınca farklı: ' + f); writeFileSync(to, out); if (to !== f) unlinkSync(f); const z = f.endsWith('.bin') ? src.length : gz(src).length; a += z; b += out.length; console.log(f.slice(A.length + 1).padEnd(24), (z / 1024).toFixed(0).padStart(5), '→', (out.length / 1024).toFixed(0).padStart(5), 'KB'); }
  console.log('toplam', (a / 1048576).toFixed(2), '→', (b / 1048576).toFixed(2), 'MB (eskisi sıkıştırılmış json olarak)');
}
