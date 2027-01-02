// Yontulmuş eşyaların (assets/geo/*.bin) çözülmesi.
import { unpack } from './paket.js';
export const PROPS = {};
export const BAKED = ['shoe_man', 'shoe_lady', 'boot_kid', 'slipper', 'shoe_rubber', 'sheet_chair', 'sheet_sofa', 'sheet_table', 'sheet_stand', 'battaniye', 'yastik', 'minder', 'yorgan', 'palto', 'kasket', 'canta'];   // modüllere pişenler
export const LIVE = ['bag', 'nebahat', 'el_hold', 'el_screw', 'el_press', 'el_hook', 'el_pen', 'lady_body', 'man_body', 'man_leg'];   // oyunda hareket edenler
export async function loadProps(read, names = [...BAKED, ...LIVE]) { await Promise.all(names.map(async (n) => { const d = await unpack(await read('geo/' + n + '.bin')); PROPS[n] ||= d.parts ? Object.fromEntries(Object.entries(d.parts).map(([k, v]) => [k, decode(v)])) : decode(d); })); return PROPS; }
export function decode(d) {
  const n = d.n, q = d.pos, pos = new Float32Array(n * 3), nb = d.nrm, nrm = new Float32Array(n * 3), cb = d.col, col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { pos[i * 3 + k] = d.lo[k] + q[i * 3 + k] / 65535 * d.sz[k]; nrm[i * 3 + k] = nb[i * 3 + k] / 127; col[i * 4 + k] = (cb[i * 4 + k] / 255) ** 2; }
    const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; nrm[i * 3] /= l; nrm[i * 3 + 1] /= l; nrm[i * 3 + 2] /= l;
    col[i * 4 + 3] = cb[i * 4 + 3] / 255 * 2;
  }
  const idx = d.idx; let uv = null; if (d.uv) { const u = d.uv; uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = (u[i] / 65535 - 0.5) * 8; }
  let frames = null; if (d.frames) { frames = d.frames.map((f) => { const a = f.pos, nn = f.nrm, p = new Float32Array(n * 3), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = d.lo[k] + a[i * 3 + k] / 65535 * d.sz[k]; m[i * 3 + k] = nn[i * 3 + k] / 127; } return { pos: p, nrm: m }; }); }
  return { n, pos, nrm, col, idx, uv, frames };
}
// x ekseninde ayna (sol/sağ eş)
export function mirror(d) {
  const pos = d.pos.slice(), nrm = d.nrm.slice(), idx = d.idx.slice();
  for (let i = 0; i < d.n; i++) { pos[i * 3] *= -1; nrm[i * 3] *= -1; }
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  return { ...d, pos, nrm, idx };
}
