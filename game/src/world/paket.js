// Geometri ve köşe ışığı paketi (.bin): gzip içinde başlık + bayt düzlemleri. Kayıpsız; yazan: tools/paket.mjs
// Her bileşen bir öngörüden sapma olarak durur. Öngörü [k, W]: k köşe öncesi, W varsa ızgarada komşu üçlüsü (sol + üst - sol üst)
const T = [Uint8Array, Int8Array, Uint16Array, Uint32Array];
export async function unpack(src) {
  const b = await gunzip(new Uint8Array(src)), L = b[0] | b[1] << 8 | b[2] << 16, H = JSON.parse(new TextDecoder().decode(b.subarray(3, 3 + L))), out = []; let at = 3 + L;
  for (const [t, w, n, P, ref, kind] of H.a) {
    const m = n * w, a = new Int32Array(m), two = t > 1;
    for (let c = 0; c < w; c++) { for (let i = 0; i < n; i++) a[i * w + c] = b[at + i]; at += n; if (two) { for (let i = 0; i < n; i++) a[i * w + c] |= b[at + i] << 8; at += n; } }
    const M = two ? 0xffff : 0xff; if (two) for (let i = 0; i < m; i++) a[i] = (a[i] >> 1) ^ -(a[i] & 1);
    if (kind === 1) { let hi = 0; for (let i = 0; i < m; i++) { const v = (hi - a[i]) & M; a[i] = v; if (v >= hi) hi = v + 1; } } // üçgenler: yeni köşe = 0
    else {
      for (let c = 0; c < w; c++) { const [k, W, x] = P[c]; if (k) for (let i = k; i < n; i++) { const j = i * w + c; a[j] = (a[j] + a[j - k * w] + (W && i > W ? a[j - W * w] - a[j - (W + k) * w] : 0)) & M; } else for (let i = c; i < m; i += w) a[i] &= M; if (x) for (let i = c; i < m; i += w) a[i] = (a[i] + a[i - 1]) & M; }
      if (ref >= 0) { const r = out[ref]; for (let i = 0; i < m; i++) a[i] = (a[i] + r[i]) & M; }
      if (kind > 1) { const g = H.g[kind - 2], q = normals(out[g[0]], out[g[1]], g[2], g[3]); for (let i = 0; i < m; i++) a[i] = (a[i] + q[i]) & 0xff; }
    }
    out.push(new T[t](a));
  }
  const put = (o) => { if (o && typeof o === 'object') { if ('$' in o) return out[o.$]; for (const k in o) o[k] = put(o[k]); } return o; }; return put(H.o);
}
// üçgenlerden köşe normali (alan ağırlıklı, aynı yerdeki köşeler birlikte), -127..127
export function normals(pos, idx, lo, sz) {
  const n = pos.length / 3, N = new Float64Array(n * 3), at = new Int32Array(n), key = new Map(); for (let i = 0; i < n; i++) { const k = pos[i * 3] + pos[i * 3 + 1] * 65536 + pos[i * 3 + 2] * 4294967296; let j = key.get(k); if (j === undefined) key.set(k, j = i); at[i] = j; }
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = (pos[b] - pos[a]) * sz[0], uy = (pos[b + 1] - pos[a + 1]) * sz[1], uz = (pos[b + 2] - pos[a + 2]) * sz[2], vx = (pos[c] - pos[a]) * sz[0], vy = (pos[c + 1] - pos[a + 1]) * sz[1], vz = (pos[c + 2] - pos[a + 2]) * sz[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { const j = at[e / 3] * 3; N[j] += x; N[j + 1] += y; N[j + 2] += z; } }
  const o = new Int32Array(n * 3); for (let i = 0; i < n; i++) { const j = at[i] * 3, l = Math.sqrt(N[j] * N[j] + N[j + 1] * N[j + 1] + N[j + 2] * N[j + 2]) || 1; for (let c = 0; c < 3; c++) o[i * 3 + c] = Math.round(N[j + c] / l * 127); } return o;
}
async function gunzip(b) {
  if (typeof DecompressionStream !== 'undefined' && !globalThis.__SADE) try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { /* aşağıdaki sade açıcı */ }
  return inflate(b.subarray(10), new DataView(b.buffer, b.byteOffset).getUint32(b.length - 4, true)); // başlık 10 bayt: paketleyici ek alan yazmaz
}
// DecompressionStream'i olmayan tarayıcı için (Safari 16.3 ve öncesi)
export function inflate(s, size) {
  const o = new Uint8Array(size); let p = 0, q = 0, bit = 0, buf = 0; const B = (n) => { while (bit < n) { buf |= s[p++] << bit; bit += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; };
  const tree = (L) => { const c = new Uint16Array(16), f = new Uint16Array(16), y = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) f[i] = f[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) y[f[l]++] = i; }); return { c, y }; };
  const sym = ({ c, y }) => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { code |= B(1); const n = c[l]; if (code - n < first) return y[i + code - first]; i += n; first = (first + n) << 1; code <<= 1; } throw new Error('bozuk paket'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  for (let last = 0; !last;) {
    last = B(1); const type = B(2); if (!type) { buf = bit = 0; const n = s[p] | s[p + 1] << 8; p += 4; o.set(s.subarray(p, p + n), q); p += n; q += n; continue; }
    let lt, dt; if (type === 1) { lt = tree([...Array(288)].map((_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); dt = tree(Array(30).fill(5)); } else { const nl = B(5) + 257, nd = B(5) + 1, nc = B(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = B(3); const ct = tree(cl), L = []; while (L.length < nl + nd) { const y = sym(ct); if (y < 16) L.push(y); else { const v = y === 16 ? L[L.length - 1] : 0; for (let r = y === 16 ? 3 + B(2) : y === 17 ? 3 + B(3) : 11 + B(7); r--;) L.push(v); } } lt = tree(L.slice(0, nl)); dt = tree(L.slice(nl)); }
    for (let y; (y = sym(lt)) !== 256;) { if (y < 256) { o[q++] = y; continue; } y -= 257; let n = LB[y] + B(LE[y]); const d = sym(dt), e = DB[d] + B(DE[d]); for (; n--; q++) o[q] = o[q - e]; }
  }
  return o;
}
