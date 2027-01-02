// Merdiven kovası: bir katın mimarisi.
import { add, mul, sub, norm, cross, circle, rounded, polyArea } from './kernel.js';
import * as D from './dims.js';

const { X, G, Z0, Z1, ZD, RISE, TREAD, STEPS, H, HH, SLAB, CEIL, SLOPE, ZA, ZB, PAINT } = D;
const EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1];
const nX = [-1, 0, 0], nY = [0, -1, 0], nZ = [0, 0, -1];

// --- duvar -----------------------------------------------------------------
// Renk kanalının 4. bileşeni duvarda "yerden yükseklik"tir: boya çizgisi merdiven eğimini izler.
function slopedWall(g, side, base, y0 = 0, y1 = CEIL, zs = [0, ZA, ZB, ZD], top = null, hoff = 0) {
  const x = side * X, n = [-side, 0, 0];
  const hgt = (z) => (top ? top(z) : base(z) + y1);
  let hmax = 0; for (const z of zs) hmax = Math.max(hmax, hgt(z) - base(z));
  const ch = g.chart(zs[zs.length - 1] - zs[0], hmax - y0);
  for (let i = 0; i < zs.length - 1; i++) {
    const a = zs[i], b = zs[i + 1];
    const q = [[a, y0], [b, y0], [b, hgt(b) - base(b) + BIN], [a, hgt(a) - base(a) + BIN]].map(([z, r]) => ({ z, r, y: base(z) + r }));
    if (side < 0) q.reverse();
    const pts = q.map(({ z, r, y }) => { return { p: [x, y, z], n, u: z, v: y, a: z - zs[0], b: r - y0, r }; });
    const id = pts.map((p) => { g.gloss = p.r + hoff; return g.vert(p.p, p.n, p.u, p.v, ch, p.a, p.b); });
    g.tri('wall', id[0], id[1], id[2]); g.tri('wall', id[0], id[2], id[3]);
  }
  g.gloss = 1;
}
// Düz duvar parçaları (boşluklu). Yükseklik = y - y0. Dış kenarlar 1 mm komşu yüzeyin arkasına uzanır: köşelerden iğne deliği görünmesin.
export const BIN = 0.001, tas = (v, e) => (v <= 1e-9 ? -BIN : v >= e - 1e-9 ? e + BIN : v);
export function flatWall(g, O, U, V, w, h, rects, { mat = 'wall', paint = true, hoff = 0 } = {}) {
  const ch = g.chart(w, h), n = norm(cross(U, V));
  for (const [x0, y0, x1, y1] of rects) {
    const id = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => {
      const p = add(O, add(mul(U, tas(a, w)), mul(V, tas(b, h))));
      g.gloss = paint ? b + hoff : 9;
      return g.vert(p, n, p[0] + p[2] + 3.1, p[1], ch, a, b);
    });
    g.tri(mat, id[0], id[1], id[2]); g.tri(mat, id[0], id[2], id[3]);
  }
  g.gloss = 1;
}
// Ortasında boşluklar olan dikdörtgeni ızgaraya ayırır. holes: [x0,y0,x1,y1]. Komşu parçalar köşelerini paylaşır: kenar ortasına köşe düşünce aradan kılcal çizgi açılıyordu
export function holed(w, h, holes) {
  const cut = (k, e) => [...new Set([0, e, ...holes.flatMap((q) => [q[k], q[k + 2]])])].sort((a, b) => a - b), xs = cut(0, w), ys = cut(1, h), out = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (!holes.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3])) out.push([xs[i], ys[j], xs[i + 1], ys[j + 1]]); }
  return out;
}

// --- basamaklar ------------------------------------------------------------
const OVER = 0.018; // basamağın merdiven boşluğuna taşan payı
const nose = [ // basamak plağının burnu: [ileri, yukarı] (riser düzlemine ve üst yüzeye göre)
  [0, -RISE], [0, -0.042], [0.020, -0.042], [0.0275, -0.036], [0.030, -0.027], [0.030, -0.014], [0.0265, -0.005], [0.018, 0],
];
function flight(g, dir) {
  // dir +1: x>0, z artarak çıkar (kat n -> ara sahanlık). dir -1: x<0, z azalarak çıkar.
  const up = dir > 0, zs = up ? Z0 : Z1, yb = up ? 0 : HH, x0 = up ? G - OVER : -X, w = X - G + OVER;
  const A = up ? EZ : nZ, L = up ? [w, 0, 0] : [-w, 0, 0], O0 = up ? [x0, 0, 0] : [x0 + w, 0, 0];
  for (let i = 0; i < STEPS; i++) {
    const z = zs + dir * i * TREAD, y = yb + (i + 1) * RISE;
    const prof = [...nose.map(([f, u]) => [-f, u]), [TREAD + BIN, 0]];
    const v = 0.93 + 0.07 * Math.sin(i * 7.3 + dir * 2.1);
    g.color(v, v, v, 1);
    g.extrude('step', [O0[0], y, z], A, EY, L, prof, { smooth: 60, uo: i * 0.37 + (up ? 0 : 5), vo: i * 0.61, chart: undefined });
  }
  g.white();
  // alt yüz (soffit)
  const yS = up ? -SLAB : HH - SLAB;
  const s0 = up ? [G, yS, ZA] : [-G, yS, ZB], run = [0, HH, dir * (ZB - ZA)];
  g.quad('ceil', s0, [dir * (X - G), 0, 0], run, up ? { uo: 0.3, vo: 0.2 } : { uo: 2.3, vo: 1.2 });
  // boşluğa bakan yan yüz
  const xs = dir * G, n = [-dir, 0, 0];
  const ch = g.chart(Z1 - Z0 + 0.3, 0.36);
  const sof = (z) => (up ? -SLAB + SLOPE * (z - ZA) : HH - SLAB + SLOPE * (ZB - z));
  for (let i = 0; i < STEPS - 1; i++) {
    const za = zs + dir * i * TREAD, zb = za + dir * TREAD, yt = yb + (i + 1) * RISE;
    const q = [[za, sof(za) - BIN], [zb, sof(zb) - BIN], [zb, yt], [za, yt]];
    const pts = q.map(([z, y]) => ({ p: [xs, y, z], n, u: z, v: y, a: Math.abs(z - zs), b: y - sof(z) }));
    const id = pts.map((p) => g.vert(p.p, p.n, p.u, p.v, ch, p.a, p.b));
    // up: n=-x, z sağa artarken bakan için ters
    if (up) { g.tri('side', id[0], id[1], id[2]); g.tri('side', id[0], id[2], id[3]); }
    else { g.tri('side', id[0], id[1], id[2]); g.tri('side', id[0], id[2], id[3]); }
  }
  { // köşe üçgeni: soffitin ara sahanlık altına indiği yer
    const zc = up ? Z1 : Z0, ze = up ? ZB : ZA, yt = up ? HH - SLAB : H - SLAB;
    const t = [[zc, sof(zc)], [ze, yt], [zc, yt]].map(([z, y]) => g.vert([xs, y, z], n, z, y, ch, Math.abs(zc - zs), y - sof(z)));
    g.tri('side', t[0], t[1], t[2]);
  }
  { // soffitin sahanlık altından ayrıldığı yer (plak yanı)
    const zc = up ? Z0 : Z1, zo = up ? ZA : ZB, yo = up ? -SLAB : HH - SLAB;
    const t = [[zo, yo], [zc, yo], [zc, sof(zc)]].map(([z, y]) => g.vert([xs, y, z], [dir, 0, 0], z, y, ch, 0, 0));
    g.tri('side', t[0], t[2], t[1]);
  }
  // duvar dibi basamaklı süpürgelik
  const xw = dir * (X - 0.006);
  for (let i = 0; i < STEPS; i++) {
    const z = zs + dir * i * TREAD, y = yb + (i + 1) * RISE, last = i === STEPS - 1;
    g.box('skirt', [xw, y - RISE / 2 + 0.07, z - dir * 0.036], [0.013, RISE + 0.0, 0.072 - 0.0], { skip: up ? '+x -y' : '-x -y', q: 0.7 });
    if (!last) g.box('skirt', [xw, y + 0.035, z + dir * (TREAD / 2 - 0.001)], [0.0125, 0.07, TREAD + 0.006], { skip: up ? '+x -y' : '-x -y', q: 0.7 }); // bir sonraki basamağın alnına kadar: kısa kalınca köşeden boşluk görünüyordu
  }
}

const skProf = [[0.014, 0], [0.014, 0.074], [0.010, 0.080], [0, 0.080]];
export function skirtRun(g, a, b, out, mat = 'skirt') { // a->b duvar dibi, out: odaya doğru birim
  const L = sub(b, a), lh = norm(L);
  const flip = cross(EY, lh)[0] * out[0] + cross(EY, lh)[2] * out[2] < 0;
  g.extrude(mat, a, out, EY, L, skProf, { smooth: 30, flip: flip, q: 0.7 });
}

// --- korkuluk --------------------------------------------------------------
const RX = G + 0.062;
const railProf = [[-0.021, -0.016], [0.021, -0.016], [0.029, -0.004], [0.028, 0.010], [0.018, 0.021], [0, 0.0245], [-0.018, 0.021], [-0.028, 0.010], [-0.029, -0.004]];
const flat = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const RH = 0.90;            // burun çizgisinden küpeşteye

function bar(g, p, h, s = 0.0065, n = 3) { // ince dik çubuk
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = [nz, 0, -nx], o = [p[0] + nx * s - t[0] * s, p[1], p[2] + nz * s - t[2] * s];
    g.quad('iron', o, [t[0] * 2 * s, 0, t[2] * 2 * s], [0, h, 0], { vl: true, nv: n });
  }
}
function ring(g, c, r, t = 0.0045) {
  const seg = 18, path = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; path.push([c[0], c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r]); }
  g.sweep('iron', path, flat(0.011, 0.007), { up: EX, caps: false });
}
const pitchUp = (z) => RISE + SLOPE * (z - Z0);       // burun çizgisi
const pitchDn = (z) => HH + RISE + SLOPE * (Z1 - z);

function railing(g, { start = true, top = false } = {}) { // start: aşağıdan gelen küpeşteye eklenir (bodrumda yok)
  const yTop = (z, up) => (up ? pitchUp(z) : pitchDn(z)) + RH;
  // küpeşte: ana sahanlıktan ara sahanlığa, dönüş, üst sahanlığa
  const a0 = [RX, RISE * 0.55 + RH, Z0 - 0.10], ek = RX - 0.14, path = []; // katların küpeşteleri köşede değil, düz bölümde uç uca gelir
  if (start) path.push([ek, a0[1], a0[2]]);
  path.push([RX, a0[1], a0[2]]);
  path.push([RX, yTop(Z0 + 0.10, true), Z0 + 0.10]);
  path.push([RX, yTop(Z1 - 0.10, true), Z1 - 0.10]);
  path.push([RX, HH + RISE * 0.55 + RH, Z1 + 0.10]);
  path.push([-RX, HH + RISE * 0.55 + RH, Z1 + 0.10]);
  path.push([-RX, yTop(Z1 - 0.10, false), Z1 - 0.10]);
  path.push([-RX, yTop(Z0 + 0.10, false), Z0 + 0.10]);
  path.push([-RX, H + RISE * 0.55 + RH, Z0 - 0.10]);
  path.push([top ? X + 0.004 : ek, H + RISE * 0.55 + RH, Z0 - 0.10]); // en üst katta duvara kadar
  const fine = rounded(path, 0.10, 5), dense = [fine[0]];
  for (let i = 1; i < fine.length; i++) { const d = sub(fine[i], fine[i - 1]), L = Math.hypot(...d), k = Math.max(1, Math.ceil(L / 0.22)); for (let j = 1; j <= k; j++) dense.push(add(fine[i - 1], mul(d, j / k))); }
  g.white(); g.sweep('rail', dense, railProf, { smooth: 70 });
  g.sweep('iron', dense.map((p) => [p[0], p[1] - 0.021, p[2]]), flat(0.030, 0.008), {});
  // alt kuşak
  const lo = (z, up) => (up ? pitchUp(z) : pitchDn(z)) - 0.02;
  for (const up of [true, false]) {
    const x = up ? RX : -RX, p = [];
    for (let i = 0; i <= 10; i++) { const z = Z0 + 0.02 + (Z1 - Z0 - 0.04) * i / 10; p.push([x, lo(z, up) + 0.085, z]); }
    g.sweep('iron', p, flat(0.024, 0.008), {});
    // çubuklar: basamak başına iki, aralarda halka motifi
    for (let i = 0; i < (STEPS - 1) * 2; i++) {
      const z = Z0 + TREAD * (i + 0.5) / 2, st = Math.floor(i / 2);
      const k = up ? st : STEPS - 2 - st;
      const foot = (up ? 0 : HH) + (k + 1) * RISE, head = yTop(z, up) - 0.022;
      bar(g, [x, foot, z], head - foot);
      if (i % 3 === 1 && i < (STEPS - 1) * 2 - 1) ring(g, [x, (up ? pitchUp : pitchDn)(z + TREAD / 4) + 0.60, z + TREAD / 4], 0.058);
    }
  }
  // dönüşlerdeki dikmeler
  const post = (x, y, z, h) => { g.box('iron', [x, y + h / 2, z], [0.026, h, 0.026], { vl: true, skip: '-y +y', seg: 3 }); };
  const c = 0.025; // küpeşte köşeyi yuvarlar: dikme köşede değil, yayın altında
  if (!start) post(RX, 0, Z0 - 0.082, RISE * 0.55 + RH - 0.02); // bodrumda küpeştenin ilk ayağı
  post(RX - c, HH, Z1 + 0.10 - c, RISE * 0.55 + RH - 0.02); post(-RX + c, HH, Z1 + 0.10 - c, RISE * 0.55 + RH - 0.02);
  for (const t of [-0.5, 0, 0.5]) bar(g, [RX * t * 1.1, HH, Z1 + 0.10], RISE * 0.55 + RH - 0.022);
  post(-RX + c, H, Z0 - 0.10 + c, RISE * 0.55 + RH - 0.02); post(top ? RX : RX - c, H, top ? Z0 - 0.10 : Z0 - 0.10 + c, RISE * 0.55 + RH - 0.02);
  for (const t of [-0.5, 0, 0.5]) bar(g, [RX * t * 1.1, H, Z0 - 0.10], RISE * 0.55 + RH - 0.022);
  if (top) { // üst sahanlık parmaklığı (çıkış kolu boşluğunun kenarı)
    const p = []; for (let i = 0; i <= 8; i++) p.push([-RX + (X + 0.004 + RX) * i / 8, H + 0.10, Z0 - 0.10]); g.sweep('iron', p, flat(0.024, 0.008), {});
    for (let i = 1; i < 10; i++) { const x = RX + (X - RX) * i / 10; bar(g, [x, H, Z0 - 0.10], RISE * 0.55 + RH - 0.022); if (i % 3 === 1) ring(g, [x + 0.061, H + 0.66, Z0 - 0.10], 0.0001); }
  }
}

// --- lamba, düğme ----------------------------------------------------------
export function globe(g, p, r = D.LAMP_R + 0.02, rod = 0) { // tavana gömme opal küre
  const y = p[1];
  if (rod) { g.color(0.16, 0.12, 0.06, 1.1); g.lathe('misc', [p[0], y + 0.165, p[2]], [[0.0075, 0], [0.0075, rod - 0.02], [0.045, rod - 0.012], [0.055, rod + 0.005]], { seg: 14 }); }
  g.color(0.30, 0.26, 0.20, 0.5);
  g.lathe('misc', [p[0], y, p[2]], [[0.001, 0.17], [0.062, 0.17], [0.066, 0.163], [0.066, 0.118], [0.058, 0.108], [0.058, 0.088], [0.050, 0.086]].reverse(), { seg: 24, flip: false });
  const pr = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (i / 14) * (Math.PI * 0.5 + 0.95); pr.push([Math.max(0.001, Math.cos(a) * r), Math.sin(a) * r]); }
  g.white(); g.lathe('globe', [p[0], y, p[2]], pr, { seg: 28, smooth: 80 });
}

export function switchPlate(g, p) { // +z yönüne bakan yuvarlak bakalit düğme
  g.push(p);
  g.color(0.50, 0.44, 0.33, 0.75);
  const Z = (r, z) => [r, z];
  const disc = (mat, prof) => { // z ekseninde dönel
    g.push([0, 0, 0], 0, 1, Math.PI / 2); g.lathe(mat, [0, 0, 0], prof, { seg: 28, smooth: 45 }); g.pop();
  };
  disc('misc', [Z(0.0435, -0.03), Z(0.0435, -0.016), Z(0.041, -0.010), Z(0.034, -0.006), Z(0.0245, -0.0055), Z(0.0235, -0.009), Z(0.0205, -0.009)]);
  g.white(); disc('neon', [Z(0.0205, -0.009), Z(0.0195, -0.0045), Z(0.0150, -0.0025), Z(0.0145, -0.0025)]);
  g.color(0.42, 0.36, 0.27, 0.75);
  disc('misc', [Z(0.0145, -0.004), Z(0.0140, 0.0015), Z(0.0115, 0.0035), Z(0.0001, 0.0042)]);
  g.white(); g.pop();
}

// --- kapı ------------------------------------------------------------------
// +z yönüne bakan, duvar düzlemi z=0 olan kapı. Kanat ayrı parça: part adı verilirse menteşeden döner.
export function door(g, cx, { part = '', hinge = 1, tone = [1, 1, 1], style = 0, y = 0, zoff = 0, lever = true, gap = 0.006, deep = 0.25, room = false, leaf = true, dark = 0.7 } = {}) {
  const w = D.DOOR.w, h = D.DOOR.h, f = D.DOOR.frame, dz = -D.DOOR.depth;
  g.push([cx, y, zoff]);
  // kasa pervazı
  const casing = [[0, -0.02], [0.016, -0.02], [0.022, -0.012], [0.022, 0.030], [0.016, 0.040], [0.016, 0.062], [0.010, f - 0.004], [0, f - 0.004]];
  g.color(...tone, 0.75);
  // sol, sağ, üst: profil [öne(z), yana]
  g.extrude('frame', [-w / 2, 0, 0], EZ, nX, [0, h + f - 0.004, 0], casing, { flip: true, smooth: 35, uo: 0.2 });
  g.extrude('frame', [w / 2, 0, 0], EZ, EX, [0, h + f - 0.004, 0], casing, { flip: false, smooth: 35, uo: 1.7 });
  g.extrude('frame', [-w / 2, h, 0], EZ, EY, [w, 0, 0], casing, { flip: true, smooth: 35, uo: 3.1 });
  // kasa iç yüzleri
  // ön kenar pervazın epey gerisinde biter: 2 mm arkasındayken arkadaki ışık pervazın önüne sızıyordu. Işık parçası eski boyunda
  const fr = 0.004, cut = 0.02 - fr, jw = deep + 0.02;
  g.quad('frame', [-w / 2, 0, fr], [0, 0, cut - jw], [0, h, 0], { chart: g.chart(jw, h), a: cut, uo: cut });
  g.quad('frame', [w / 2, 0, -deep], [0, 0, jw - cut], [0, h, 0], { chart: g.chart(jw, h) });
  g.quad('frame', [-w / 2, h, -deep], [w, 0, 0], [0, 0, jw - cut], { chart: g.chart(w, jw) });
  if (room) { const l = 0.02, t = h - l, q = g.part; g.part = 'kasa'; g.parts.set('kasa', { pivot: [cx, y, zoff], hinge: 1 }); g.quad('frame', [l - w / 2, 0, 0], [-l, 0, 0], [0, t, 0]); g.quad('frame', [w / 2, 0, 0], [-l, 0, 0], [0, t, 0]); g.quad('frame', [w / 2, t, 0], [-w, 0, 0], [0, l, 0]); g.part = q; } // pervazın açıklığa taşan payı, içeriden bakınca
  else { // kapının ardı: karanlık
    const e = -deep - dark, o = { vl: true };
    g.quad('void', [-w / 2, 0, e], [w, 0, 0], [0, h, 0], o); g.quad('void', [-w / 2, 0, -deep], [0, 0, -dark], [0, h, 0], o); g.quad('void', [w / 2, 0, e], [0, 0, dark], [0, h, 0], o);
    g.quad('void', [-w / 2, h, e], [w, 0, 0], [0, 0, dark], o); g.quad('void', [-w / 2, 0.028, -deep], [w, 0, 0], [0, 0, -dark], o);
  }
  // eşik: hafif aşınmış mermer
  g.color(1, 1, 1, 1);
  g.extrude('marble', [-w / 2 - 0.03, 0, 0], EZ, EY, [w + 0.06, 0, 0], [[0.052, 0], [0.052, 0.020], [0.046, 0.027], [0.036, 0.029], [-deep, 0.029]], { flip: true, smooth: 60 });
  g.pop();
  if (!leaf) { g.white(); return; }
  // kanat
  const px = cx + hinge * (w / 2 - 0.004);
  const keep = g.part; if (part) { g.part = part; g.parts.set(part, { pivot: [px, y, zoff + dz], hinge }); }
  g.push([cx, y, zoff]);
  doorLeaf(g, w - 0.010, h - 0.036 - gap + 0.006, dz, 0.032 + gap, { hinge, tone, style, lever });
  g.pop(); g.part = keep;
  g.white();
}

export function doorLeaf(g, w, h, z, y0, { hinge, tone, style, lever, t = 0.042 }) {
  g.color(...tone, 1);
  // gövde
  g.box('wood', [0, y0 + h / 2, z - t / 2], [w, h, t], { bevel: 0.003, skip: '', gr: 0, uvs: [style * 1.3 + hinge * 0.4, style * 0.7] });
  // çıtalı aynalar
  const mold = (x0, yA, x1, yB) => {
    const pr = [[0, 0], [0.012, 0], [0.014, 0.008], [0.010, 0.018], [0.004, 0.026], [0, 0.028]]; // [öne, içe]
    const cY = (yA + yB) / 2, hh = yB - yA, ww = x1 - x0;
    g.extrude('wood', [x0, yA, z], EZ, EX, [0, hh, 0], pr, { smooth: 40, uo: 0.9, q: 1 });
    g.extrude('wood', [x1, yA, z], EZ, nX, [0, hh, 0], pr, { flip: true, smooth: 40, uo: 1.4, q: 1 });
    g.extrude('wood', [x0, yA, z], EZ, EY, [ww, 0, 0], pr, { flip: true, smooth: 40, uo: 0.3, q: 1 });
    g.extrude('wood', [x0, yB, z], EZ, nY, [ww, 0, 0], pr, { smooth: 40, uo: 2.3, q: 1 });
    g.box('wood', [(x0 + x1) / 2, cY, z + 0.003], [ww - 0.13, hh - 0.13, 0.010], { bevel: 0.006, skip: '-z', gr: 0, uvs: [style + x0, 0.4 + yA] });
  };
  const m = 0.115, xa = -w / 2 + m, xb = w / 2 - m;
  if (style === 0) { mold(xa, y0 + 0.16, xb, y0 + 0.70); mold(xa, y0 + 0.86, xb, y0 + h - 0.14); }
  else if (style === 1) { const c = 0; mold(xa, y0 + 0.16, c - 0.035, y0 + 0.78); mold(c + 0.035, y0 + 0.16, xb, y0 + 0.78); mold(xa, y0 + 0.92, c - 0.035, y0 + h - 0.14); mold(c + 0.035, y0 + 0.92, xb, y0 + h - 0.14); }
  else { for (let i = 0; i < 3; i++) { const a = y0 + 0.14 + i * (h - 0.26) / 3; mold(xa, a, xb, a + (h - 0.26) / 3 - 0.06); } }
  // tekmelik
  g.color(0.50, 0.37, 0.17, 0.8);
  // kol ve aynalık
  const kx = -hinge * (w / 2 - 0.058);
  if (lever) {
    g.box('metal', [kx, y0 + 0.99, z + 0.004], [0.040, 0.215, 0.008], { bevel: 0.003, vl: true, skip: '-z' });
    g.push([kx, y0 + 1.035, z + 0.008], 0, 1, Math.PI / 2); g.lathe('metal', [0, 0, 0], [[0.013, 0], [0.013, 0.006], [0.009, 0.010], [0.0085, 0.040], [0.001, 0.040]], { seg: 14 }); g.pop();
    const pth = rounded([[kx, y0 + 1.035, z + 0.044], [kx + hinge * 0.03, y0 + 1.036, z + 0.050], [kx + hinge * 0.115, y0 + 1.030, z + 0.046]], 0.02, 4);
    g.sweep('metal', pth, circle(0.0082, 10, 1, 1.15), {});
    g.push([kx, y0 + 0.945, z + 0.008], 0, 1, Math.PI / 2); g.lathe('metal', [0, 0, 0], [[0.011, 0], [0.011, 0.004], [0.009, 0.006], [0.001, 0.006]], { seg: 14 }); g.pop();
  }
  // üst silindir kilit
  g.push([kx, y0 + 1.30, z], 0, 1, Math.PI / 2); g.lathe('metal', [0, 0, 0], [[0.022, 0], [0.022, 0.004], [0.018, 0.009], [0.010, 0.010], [0.001, 0.010]], { seg: 18 }); g.pop();
  // gözetleme deliği
  g.push([0, y0 + 1.46, z], 0, 1, Math.PI / 2); g.lathe('metal', [0, 0, 0], [[0.016, 0], [0.016, 0.005], [0.013, 0.009], [0.009, 0.009], [0.008, 0.006]], { seg: 18 });
  g.color(0.01, 0.01, 0.012, 1); g.lathe('misc', [0, 0, 0], [[0.008, 0.006], [0.005, 0.008], [0.001, 0.0085]], { seg: 14 }); g.pop();
  g.white();
}

// --- cam tuğla pencere -----------------------------------------------------
function brickWindow(g) {
  const { x, y0, y1 } = D.WIN, dz = 0.11;
  g.white();
  g.quad('brick', [x, y0 - 0.001, ZD + dz], [-2 * x, 0, 0], [0, y1 - y0 + 0.001, 0], { uv: [0, 0, D.WIN.nx, D.WIN.ny] });
  // niş yanları
  g.gloss = 9;
  g.quad('ceil', [x, y0, ZD], [0, 0, dz], [0, y1 - y0, 0]);
  g.quad('ceil', [-x, y0, ZD + dz], [0, 0, -dz], [0, y1 - y0, 0]);
  g.quad('ceil', [-x, y1, ZD], [2 * x, 0, 0], [0, 0, dz]);
  g.white();
  // mermer denizlik
  g.extrude('marble', [-x - 0.05, y0, ZD], nZ, EY, [2 * x + 0.10, 0, 0], [[0, -0.028], [0.030, -0.028], [0.036, -0.022], [0.036, -0.006], [0.030, 0], [-dz, 0]], { smooth: 50, flip: false });
}

// ---------------------------------------------------------------------------
// n. katın mimarisi, kat yerel koordinatında (y=0: ana sahanlık zemini)
export function storey(g, { up = true, arrive = true, window = true, doorWall = 'two', top = false, railTop = false } = {}) {
  // ana sahanlık zemini
  g.white();
  {
    const s = X - G + OVER, k = Z0 - TREAD, r = arrive ? [[0, 0, s, k], [s, 0, 2 * X, k], [s, k, 2 * X, Z0 + BIN]] : [[0, 0, 2 * X, Z0 + BIN]]; // aşağıdan gelen son basamağın yeri boş
    g.panel('floor', [-X, 0, 0], EX, [0, 0, 1], 2 * X, Z0, [], {});
    const ch = g.charts.length - 1;
    for (const [x0, z0, x1, z1] of r) g.quad('floor', [-X + x0, 0, z1], [x1 - x0, 0, 0], [0, 0, -(z1 - z0)], { chart: ch, a: x0, b: Z0 - z1, uo: x0, vo: -z1 });
  }
  if (top) { // en üst kat: tavan bütün kovayı örter, duvarlar yükselir
    g.panel('ceil', [-X, CEIL, 0], EX, EZ, 2 * X, ZD, [[0, 0, 2 * X, ZD]], { uo: 0.7 });
    g.quad('ceil', [G, -SLAB, ZA], [X - G, 0, 0], [0, 0, Z0 - ZA]); g.quad('side', [G, -SLAB - BIN, Z0], [X - G + BIN, 0, 0], [0, SLAB + BIN, 0]);
    slopedWall(g, 1, () => 0, 0, CEIL, [0, Z0 + BIN]);
    slopedWall(g, 1, (z) => D.rampUp(z) - SLAB, 0, 0, [Z0, ZB, ZD], () => CEIL, H - SLAB);
    slopedWall(g, -1, D.rampDown, 0, CEIL, [0, ZA, ZB, ZD], () => CEIL);
    flatWall(g, [X, HH - SLAB, ZD], nX, EY, 2 * X, CEIL - HH + SLAB, [[0, 0, 2 * X, CEIL - HH + SLAB]], { hoff: CEIL });
  } else { // tavan (üst kat plağının altı)
    const r = [[0, 0, X - G, ZA], [X - G, 0, X + G, ZA], [X - G, ZA, X + G, Z0], [X + G, 0, 2 * X, ZA]];
    g.panel('ceil', [-X, CEIL, 0], EX, EZ, 2 * X, Z0, r, { uo: 0.7 });
    g.quad('side', [-G, CEIL - BIN, Z0], [2 * G, 0, 0], [0, SLAB + BIN, 0]); // plak kenarı
  }
  if (up) {
    flight(g, 1); flight(g, -1);
    { // ara sahanlık
      const ch = g.chart(2 * X, ZD - Z1);
      const s = X + G - OVER, k = Z1 + TREAD; for (const [x0, z0, x1, z1] of [[0, Z1 - BIN, s, k], [0, k, s, ZD], [s, k, 2 * X, ZD]])
        g.quad('floor', [-X + x0, HH, z1], [x1 - x0, 0, 0], [0, 0, -(z1 - z0)], { chart: ch, a: x0, b: ZD - z1, uo: x0 + 1.9, vo: -z1 });
      g.panel('ceil', [-X, HH - SLAB, 0], EX, EZ, 2 * X, ZD, [[0, ZB, X - G, ZD], [X - G, Z1, X + G, ZB], [X - G, ZB, X + G, ZD], [X + G, ZB, 2 * X, ZD]], { uo: 1.1 });
      g.quad('side', [G, HH - SLAB - BIN, Z1], [-2 * G, 0, 0], [0, SLAB + BIN, 0]);
    }
    railing(g, { start: arrive, top: railTop });
    slopedWall(g, 1, D.rampUp);
  }
  if (!top) { if (arrive) slopedWall(g, -1, D.rampDown); else slopedWall(g, -1, () => 0, 0, CEIL, [0, Z0]); }
  if (!arrive) { // bodrum: merdiven altı kapalı, kovanın dibi
    flatWall(g, [-G, 0, Z0], nX, EY, X - G, CEIL, [[0, 0, X - G, CEIL]]); skirtRun(g, [-G, 0, Z0], [-X, 0, Z0], nZ);
    g.quad('floor', [-G, 0, Z1], [2 * G, 0, 0], [0, 0, Z0 - Z1], { uo: 0.4, vo: 0.2 }); g.quad('ceil', [G, 0, Z1], [-2 * G, 0, 0], [0, HH - SLAB, 0]);
    const sl = (z) => HH - SLAB + SLOPE * (ZB - z), sr = (z) => -SLAB + SLOPE * (z - ZA), zc = ZA + SLAB / SLOPE;
    { const ch = g.chart(Z1 - Z0, sl(Z0)), id = [[Z1, 0], [Z0, 0], [Z0, sl(Z0)], [Z1, sl(Z1)]].map(([z, y]) => g.vert([-G, y, z], EX, z, y, ch, z - Z0, y)); g.tri('ceil', id[0], id[1], id[2]); g.tri('ceil', id[0], id[2], id[3]); }
    { const ch = g.chart(Z1 - zc, sr(Z1)), id = [[zc, 0], [Z1, 0], [Z1, sr(Z1)]].map(([z, y]) => g.vert([G, y, z], nX, z, y, ch, z - zc, y)); g.tri('ceil', id[0], id[1], id[2]); }
    g.box('side', [0, 0.47, Z0 + 0.04], [2 * G, 0.94, 0.08], { skip: '-x +x -y' }); g.box('marble', [0, 0.955, Z0 + 0.04], [2 * G + 0.02, 0.03, 0.11], { bevel: 0.006, skip: '-y' });
  }
  // pencere duvarı
  if (up) {
    const W = D.WIN, holes = window ? [[X - W.x, W.y0 - HH, X + W.x, W.y1 - HH]] : [];
    flatWall(g, [X, HH, ZD], nX, EY, 2 * X, CEIL, holed(2 * X, CEIL, holes));
    if (window) brickWindow(g);
    skirtRun(g, [-X, HH, ZD], [X, HH, ZD], nZ);
    skirtRun(g, [X, HH, Z1], [X, HH, ZD], nX);
    skirtRun(g, [-X, HH, Z1], [-X, HH, ZD], EX);
  }
  // kapı duvarı
  const dr = D.DOOR;
  if (doorWall !== 'open') {
    const xs = doorWall === 'two' ? [-dr.x, dr.x] : doorWall === 'left' ? [-dr.x] : doorWall === 'right' ? [dr.x] : [0];
    flatWall(g, [-X, 0, 0], EX, EY, 2 * X, CEIL, holed(2 * X, CEIL, xs.map((x) => [X + x - dr.w / 2, 0, X + x + dr.w / 2, dr.h])));
    const cuts = [-X, ...xs.flatMap((x) => [x - dr.w / 2 - dr.frame, x + dr.w / 2 + dr.frame]), X];
    for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.02) skirtRun(g, [cuts[i], 0, 0], [cuts[i + 1], 0, 0], EZ);
  }
  skirtRun(g, [X, 0, 0], [X, 0, Z0], nX);
  skirtRun(g, [-X, 0, 0], [-X, 0, Z0], EX);
}
