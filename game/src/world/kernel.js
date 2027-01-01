// Geometri çekirdeği.
// Hem tarayıcıda (oyun) hem Node'da (ışık pişirici için dışa aktarım) aynı kod çalışır;
// böylece lightmap UV'leri iki tarafta birebir aynı çıkar. Three.js'e bağımlılığı yoktur.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.sqrt(dot(a, a));
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => a + (b - a) * t;

// Tohumlu rastgele: dekor her açılışta aynı olsun.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const IDENT = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0], s: 1 };

function compose(a, b) { // a ∘ b
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    r[i * 3 + j] = a.r[i * 3] * b.r[j] + a.r[i * 3 + 1] * b.r[3 + j] + a.r[i * 3 + 2] * b.r[6 + j];
  }
  const p = applyR(a.r, mul(b.t, a.s));
  return { r, t: add(p, a.t), s: a.s * b.s };
}
const applyR = (r, p) => [
  r[0] * p[0] + r[1] * p[1] + r[2] * p[2],
  r[3] * p[0] + r[4] * p[1] + r[5] * p[2],
  r[6] * p[0] + r[7] * p[1] + r[8] * p[2],
];

const GRAIN = { wood: 1, frame: 1 }; // damar parçanın uzun kenarı boyunca gider (kaplamada damar v yönünde)

export class Geo {
  constructor(name) {
    this.name = name;
    this.pos = []; this.nrm = []; this.uv = []; this.lm = []; this.cid = []; this.col = [];
    this.groups = new Map();      // malzeme -> üçgen indeksleri
    this.charts = [];             // lightmap parçaları (metre)
    this.parts = new Map();       // ayrı hareket edecek parçalar (kapı kanadı vb.)
    this.part = '';
    this.tint = [1, 1, 1]; this.gloss = 1;
    this.xf = [IDENT];
    this.q = 1;                   // lightmap yoğunluk çarpanı
  }

  // --- durum ---------------------------------------------------------------
  color(r, g, b, gloss = 1) { this.tint = [r, g, b]; this.gloss = gloss; return this; }
  white(gloss = 1) { return this.color(1, 1, 1, gloss); }
  push(t = [0, 0, 0], ry = 0, s = 1, rx = 0, rz = 0) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const Y = { r: [cy, 0, sy, 0, 1, 0, -sy, 0, cy], t, s };
    const X = { r: [1, 0, 0, 0, cx, -sx, 0, sx, cx], t: [0, 0, 0], s: 1 };
    const Z = { r: [cz, -sz, 0, sz, cz, 0, 0, 0, 1], t: [0, 0, 0], s: 1 };
    this.xf.push(compose(compose(compose(this.top, Y), X), Z));
    return this;
  }
  pop() { this.xf.pop(); return this; }
  get top() { return this.xf[this.xf.length - 1]; }
  at(p) { const m = this.top; return add(applyR(m.r, mul(p, m.s)), m.t); } // yerel nokta -> modül uzayı

  // --- temel ---------------------------------------------------------------
  chart(w, h, q = this.q) { this.charts.push({ w: Math.max(w, 0.004), h: Math.max(h, 0.004), q }); return this.charts.length - 1; }

  vert(p, n, u, v, cid, a, b) {
    const m = this.top;
    const P = add(applyR(m.r, mul(p, m.s)), m.t), N = applyR(m.r, n);
    this.pos.push(P[0], P[1], P[2]); this.nrm.push(N[0], N[1], N[2]);
    this.uv.push(u, v); this.cid.push(cid); this.lm.push(a, b);
    this.col.push(this.tint[0], this.tint[1], this.tint[2], this.gloss);
    return this.cid.length - 1;
  }
  tri(mat, a, b, c) {
    const key = this.part ? mat + '@' + this.part : mat;
    let g = this.groups.get(key);
    if (!g) this.groups.set(key, g = []);
    g.push(a, b, c);
  }

  // Düzlemde dikdörtgen. o: köşe, u,v: tam kenar vektörleri, normal = u×v.
  quad(mat, o, u, v, { chart, a = 0, b = 0, uv, vl = false, nu = 1, nv = 1, uo = 0, vo = 0, gr } = {}) {
    const lu = len(u), lv = len(v), n = norm(cross(u, v)), sw = !uv && (gr ?? (GRAIN[mat] && lu > lv * 1.001));
    if (vl) chart = -1; else if (chart === undefined) chart = this.chart(lu, lv);
    const idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv;
      const p = add(o, add(mul(u, s), mul(v, t)));
      const U = uv ? mix(uv[0], uv[2], s) : uo + s * lu, V = uv ? mix(uv[1], uv[3], t) : vo + t * lv;
      idx.push(this.vert(p, n, sw ? V : U, sw ? U : V, chart, a + s * lu, b + t * lv));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = j * (nu + 1) + i;
      this.tri(mat, idx[k], idx[k + 1], idx[k + nu + 2]);
      this.tri(mat, idx[k], idx[k + nu + 2], idx[k + nu + 1]);
    }
    return chart;
  }

  // Aynı düzlem ve aynı lightmap parçası üzerinde birden çok dikdörtgen (boşluklu duvar).
  // O: düzlem orijini, U,V: birim eksenler, [w,h]: parçanın tamamı, rects: [x0,y0,x1,y1]
  panel(mat, O, U, V, w, h, rects, opt = {}) {
    const chart = opt.vl ? -1 : this.chart(w, h, opt.q);
    for (const [x0, y0, x1, y1] of rects) {
      if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5) continue;
      this.quad(mat, add(O, add(mul(U, x0), mul(V, y0))), mul(U, x1 - x0), mul(V, y1 - y0),
        { chart, a: x0, b: y0, uo: x0 + (opt.uo || 0), vo: y0 + (opt.vo || 0), vl: opt.vl });
    }
    return chart;
  }

  // Serbest harita: pts[{p,n,u,v,a,b}] dışbükey çokgen
  fan(mat, pts, chart) {
    const id = pts.map((q) => this.vert(q.p, q.n, q.u, q.v, chart, q.a, q.b));
    for (let i = 1; i < id.length - 1; i++) this.tri(mat, id[0], id[i], id[i + 1]);
  }

  // Profili (A,B düzleminde [a,b] listesi) L boyunca çek. Normal = T × L̂ (flip ile ters).
  extrude(mat, O, A, B, L, prof, { flip = false, smooth = 50, closed = false, vl = false, nl = 1, chart, uo = 0, vo = 0, caps = false, q } = {}) {
    const ll = len(L), lh = mul(L, 1 / ll), sg = flip ? -1 : 1;
    const pts = closed ? [...prof, prof[0]] : prof, m = pts.length;
    const segN = [], cum = [0];
    for (let i = 0; i < m - 1; i++) {
      const da = pts[i + 1][0] - pts[i][0], db = pts[i + 1][1] - pts[i][1];
      const T = add(mul(A, da), mul(B, db));
      segN.push(norm(mul(cross(T, lh), sg)));
      cum.push(cum[i] + Math.hypot(da, db));
    }
    const ch = vl ? -1 : (chart === undefined ? this.chart(ll, cum[m - 1], q) : chart);
    const cs = Math.cos(smooth * Math.PI / 180), gr = GRAIN[mat];
    const P = (i, t) => add(add(O, add(mul(A, pts[i][0]), mul(B, pts[i][1]))), mul(L, t));
    for (let i = 0; i < m - 1; i++) {
      const nA = (() => { const k = i > 0 ? i - 1 : (closed ? m - 2 : -1); return k >= 0 && dot(segN[k], segN[i]) > cs ? norm(add(segN[k], segN[i])) : segN[i]; })();
      const nB = (() => { const k = i < m - 2 ? i + 1 : (closed ? 0 : -1); return k >= 0 && dot(segN[k], segN[i]) > cs ? norm(add(segN[k], segN[i])) : segN[i]; })();
      let pa = -1, pb = -1;
      for (let j = 0; j <= nl; j++) {
        const t = j / nl, w = t * ll;
        const a = this.vert(P(i, t), nA, gr ? vo + cum[i] : uo + w, gr ? uo + w : vo + cum[i], ch, w, cum[i]);
        const b = this.vert(P(i + 1, t), nB, gr ? vo + cum[i + 1] : uo + w, gr ? uo + w : vo + cum[i + 1], ch, w, cum[i + 1]);
        if (j > 0) {
          if (!flip) { this.tri(mat, pa, pb, b); this.tri(mat, pa, b, a); }
          else { this.tri(mat, pa, b, pb); this.tri(mat, pa, a, b); }
        }
        pa = a; pb = b;
      }
    }
    if (caps) {
      for (const t of [0, 1]) {
        const n = mul(lh, t ? 1 : -1), c = vl ? -1 : this.chart(0.02, 0.02);
        const poly = prof.map((q, i) => ({ p: P(i, t), n, u: q[0], v: q[1], a: 0.01, b: 0.01 }));
        const sA = polyArea(prof) * (dot(cross(A, B), n) > 0 ? 1 : -1);
        if (sA < 0) poly.reverse();
        this.fan(mat, poly, c);
      }
    }
    return ch;
  }

  // Pahlı kutu. skip: '-y' gibi çizilmeyecek yüzler. Pah şeritleri komşu yüzün ışığını kullanır.
  box(mat, c, s, { bevel = 0, skip = '', vl = false, q, seg = 1, uvs, gr } = {}) {
    const h = mul(s, 0.5), e = Math.min(bevel, h[0] * 0.98, h[1] * 0.98, h[2] * 0.98);
    const F = [ // normal, u, v
      ['+x', [1, 0, 0], [0, 0, -1], [0, 1, 0]], ['-x', [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      ['+y', [0, 1, 0], [1, 0, 0], [0, 0, -1]], ['-y', [0, -1, 0], [1, 0, 0], [0, 0, 1]],
      ['+z', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['-z', [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    ];
    const sk = skip.split(' ');
    const ext = (d) => Math.abs(d[0]) * h[0] + Math.abs(d[1]) * h[1] + Math.abs(d[2]) * h[2];
    const face = {};
    for (const [k, n, u, v] of F) {
      if (sk.includes(k)) continue;
      const hu = ext(u) - e, hv = ext(v) - e, sw = !!(gr ?? (GRAIN[mat] && hu > hv * 1.001));
      const o = add(c, add(mul(n, ext(n)), add(mul(u, -hu), mul(v, -hv))));
      const ch = vl ? -1 : this.chart(2 * hu, 2 * hv, q);
      const uo = uvs ? uvs[0] : c[0] * 0.37 + c[1] * 0.71, vo = uvs ? uvs[1] : c[2] * 0.53 + c[1] * 0.19;
      this.quad(mat, o, mul(u, 2 * hu), mul(v, 2 * hv), { chart: ch, vl, nu: seg, nv: seg, uo, vo, gr: sw });
      face[k] = { n, u, v, hu, hv, ch, uo, vo, sw };
    }
    if (e <= 0) return;
    // kenar pahları
    const corner = (k, p) => { // yüz k üzerindeki p köşesinin lightmap yeri
      const f = face[k], d = sub(p, c);
      const a = Math.min(Math.max(dot(d, f.u) + f.hu, 0), 2 * f.hu), b = Math.min(Math.max(dot(d, f.v) + f.hv, 0), 2 * f.hv);
      return f.sw ? [f.ch, a, b, f.vo + b, f.uo + a] : [f.ch, a, b, f.uo + a, f.vo + b];
    };
    const ax = ['x', 'y', 'z'];
    for (let i = 0; i < 3; i++) for (const si of [1, -1]) for (const sj of [1, -1]) {
      const j = (i + 1) % 3, k = (i + 2) % 3;
      const A = (si > 0 ? '+' : '-') + ax[i], B = (sj > 0 ? '+' : '-') + ax[j];
      if (sk.includes(A) || sk.includes(B)) continue;
      const nA = [0, 0, 0], nB = [0, 0, 0]; nA[i] = si; nB[j] = sj;
      const mk = (onA, t) => { const p = [0, 0, 0]; p[i] = si * (onA ? h[i] : h[i] - e); p[j] = sj * (onA ? h[j] - e : h[j]); p[k] = t * (h[k] - e); return add(c, p); };
      const vts = [[true, -1], [true, 1], [false, 1], [false, -1]].map(([onA, t]) => {
        const p = mk(onA, t), [ch, a, b, U, W] = corner(onA ? A : B, p);
        const own = corner(A, p);
        return this.vert(p, onA ? nA : nB, U, W, vl ? -1 : face[A].ch, vl ? a : own[1], vl ? b : own[2]);
      });
      const flipIt = si * sj > 0;
      if (flipIt) { this.tri(mat, vts[0], vts[2], vts[1]); this.tri(mat, vts[0], vts[3], vts[2]); }
      else { this.tri(mat, vts[0], vts[1], vts[2]); this.tri(mat, vts[0], vts[2], vts[3]); }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
      const ks = [(sx > 0 ? '+' : '-') + 'x', (sy > 0 ? '+' : '-') + 'y', (sz > 0 ? '+' : '-') + 'z'];
      if (ks.some((k) => sk.includes(k))) continue;
      const s3 = [sx, sy, sz], id = [];
      for (let i = 0; i < 3; i++) {
        const p = [0, 1, 2].map((m) => s3[m] * (h[m] - (m === i ? 0 : e)));
        const P = add(c, p), n = [0, 0, 0]; n[i] = s3[i];
        const own = corner(ks[1], P);
        id.push(this.vert(P, n, own[3], own[4], vl ? -1 : face[ks[1]].ch, own[1], own[2]));
      }
      if (sx * sy * sz > 0) this.tri(mat, id[0], id[1], id[2]); else this.tri(mat, id[0], id[2], id[1]);
    }
  }

  // Dönel cisim. prof: [r, y] listesi (alttan üste, dışa bakan).
  lathe(mat, o, prof, { seg = 24, vl = true, smooth = 50, arc = Math.PI * 2, start = 0, flip = false, q } = {}) {
    const m = prof.length, cum = [0]; let rm = 0;
    for (let i = 1; i < m; i++) cum.push(cum[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    for (const p of prof) rm = Math.max(rm, p[0]);
    const sn = [], sg = flip ? -1 : 1;
    for (let i = 0; i < m - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; sn.push([sg * dy / l, -sg * dr / l]); }
    const cs = Math.cos(smooth * Math.PI / 180), ch = vl ? -1 : this.chart(rm * arc, cum[m - 1], q);
    const jn = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < m - 1; i++) {
      const d = sn[i];
      const nA = i > 0 && sn[i - 1][0] * d[0] + sn[i - 1][1] * d[1] > cs ? jn(sn[i - 1], d) : d;
      const nB = i < m - 2 && sn[i + 1][0] * d[0] + sn[i + 1][1] * d[1] > cs ? jn(sn[i + 1], d) : d;
      let pa, pb;
      for (let j = 0; j <= seg; j++) {
        const th = start + arc * j / seg, c = Math.cos(th), s = Math.sin(th), w = rm * arc * j / seg;
        const mk = (k, n) => this.vert([o[0] + prof[k][0] * c, o[1] + prof[k][1], o[2] + prof[k][0] * s], [n[0] * c, n[1], n[0] * s], w, cum[k], ch, w, cum[k]);
        const a = mk(i, nA), b = mk(i + 1, nB);
        if (j > 0) {
          if (!flip) { this.tri(mat, pa, pb, b); this.tri(mat, pa, b, a); }
          else { this.tri(mat, pa, b, pb); this.tri(mat, pa, a, b); }
        }
        pa = a; pb = b;
      }
    }
  }

  // Yol boyunca kesit süpürme (küpeşte, kablo, boru). Kesit yol düzlemine göre [yan, yukarı].
  sweep(mat, path, prof, { vl = true, smooth = 50, caps = true, up = [0, 1, 0], sub: nsub = 1 } = {}) {
    let pts = path;
    if (nsub > 1) { pts = []; for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < nsub; k++) pts.push(add(mul(path[i], 1 - k / nsub), mul(path[i + 1], k / nsub))); pts.push(path[path.length - 1]); }
    const n = pts.length, m = prof.length, fr = [], cl = [0];
    let lastS = null;
    for (let i = 0; i < n; i++) {
      const d0 = i > 0 ? norm(sub(pts[i], pts[i - 1])) : null, d1 = i < n - 1 ? norm(sub(pts[i + 1], pts[i])) : null;
      const t = norm(d0 && d1 ? add(d0, d1) : (d0 || d1));
      let s = cross(t, up); if (len(s) < 1e-3) s = lastS || [1, 0, 0]; s = norm(s);
      if (lastS && dot(s, lastS) < 0) s = mul(s, -1);
      lastS = s;
      const k = d0 && d1 ? 1 / Math.max(0.5, dot(t, d1)) : 1;
      fr.push({ s, u: norm(cross(s, t)), k, t });
      if (i > 0) cl.push(cl[i - 1] + len(sub(pts[i], pts[i - 1])));
    }
    const cum = [0]; for (let i = 0; i < m; i++) { const q = prof[(i + 1) % m]; cum.push(cum[i] + Math.hypot(q[0] - prof[i][0], q[1] - prof[i][1])); }
    const sn = prof.map((p, i) => { const q = prof[(i + 1) % m], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const area = polyArea(prof); if (area < 0) sn.forEach((v) => { v[0] *= -1; v[1] *= -1; });
    const cs = Math.cos(smooth * Math.PI / 180);
    const ch = vl ? -1 : this.chart(cl[n - 1], cum[m]);
    const at = (i, p, nn, l, c) => { const f = fr[i]; return this.vert(add(pts[i], add(mul(f.s, p[0] * f.k), mul(f.u, p[1]))), norm(add(mul(f.s, nn[0]), mul(f.u, nn[1]))), l, c, ch, l, c); };
    for (let e = 0; e < m; e++) {
      const A = prof[e], B = prof[(e + 1) % m], d = sn[e], pv = sn[(e + m - 1) % m], nx = sn[(e + 1) % m];
      const j = (a, b) => (a[0] * b[0] + a[1] * b[1] > cs ? [a[0] + b[0], a[1] + b[1]] : b);
      const nA = j(pv, d), nB = (d[0] * nx[0] + d[1] * nx[1] > cs) ? [d[0] + nx[0], d[1] + nx[1]] : d;
      let pa, pb;
      for (let i = 0; i < n; i++) {
        const a = at(i, A, nA, cl[i], cum[e]), b = at(i, B, nB, cl[i], cum[e + 1]);
        if (i > 0) {
          if (area > 0) { this.tri(mat, pa, a, b); this.tri(mat, pa, b, pb); }
          else { this.tri(mat, pa, b, a); this.tri(mat, pa, pb, b); }
        }
        pa = a; pb = b;
      }
    }
    if (caps) for (const e of [0, n - 1]) {
      const nn = mul(fr[e].t, e ? 1 : -1), f = fr[e];
      const poly = prof.map((p) => ({ p: add(pts[e], add(mul(f.s, p[0] * f.k), mul(f.u, p[1]))), n: nn, u: p[0], v: p[1], a: cl[e], b: 0 }));
      if ((area > 0) !== (e === 0)) poly.reverse();
      this.fan(mat, poly, ch);
    }
  }

  // Hazır ağ (Blender'dan gelen eşya). Köşe başına pişirilir. Renk: rgb + parlaklık.
  mesh(mat, d, { tint = [1, 1, 1], uvs = 1 } = {}) {
    const base = this.cid.length, n = d.pos.length / 3, k = d.col, keep = [this.tint, this.gloss];
    for (let i = 0; i < n; i++) {
      if (k) { this.tint = [k[i * 4] * tint[0], k[i * 4 + 1] * tint[1], k[i * 4 + 2] * tint[2]]; this.gloss = k[i * 4 + 3]; }
      this.vert([d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]], [d.nrm[i * 3], d.nrm[i * 3 + 1], d.nrm[i * 3 + 2]], d.uv ? d.uv[i * 2] * uvs : 0, d.uv ? d.uv[i * 2 + 1] * uvs : 0, -1, 0, 0);
    }
    [this.tint, this.gloss] = keep;
    for (let i = 0; i < d.idx.length; i += 3) this.tri(mat, base + d.idx[i], base + d.idx[i + 1], base + d.idx[i + 2]);
    return base;
  }

  // --- paketleme -----------------------------------------------------------
  pack(size) {
    const C = this.charts;
    const fit = (den) => {
      const R = C.map((c, i) => ({ i, w: Math.max(2, Math.round(c.w * den * c.q) + 1) + 4, h: Math.max(2, Math.round(c.h * den * c.q) + 1) + 4, rot: false }));
      for (const r of R) { if (r.w > size || r.h > size) { const t = r.w; r.w = r.h; r.h = t; r.rot = !r.rot; } if (r.h > r.w) { const t = r.w; r.w = r.h; r.h = t; r.rot = !r.rot; } if (r.w > size) return null; }
      R.sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i);
      let sky = [[0, 0, size]]; // x, y, w
      for (const r of R) {
        let best = null;
        for (let s = 0; s < sky.length; s++) {
          const x = sky[s][0]; if (x + r.w > size) break;
          let y = 0, rem = r.w, k = s, waste = 0;
          while (rem > 0) { y = Math.max(y, sky[k][1]); rem -= sky[k][2]; k++; }
          if (y + r.h > size) continue;
          rem = r.w; k = s; while (rem > 0) { const w = Math.min(rem, sky[k][2]); waste += (y - sky[k][1]) * w; rem -= sky[k][2]; k++; }
          const sc = (y + r.h) * 4096 + waste / r.w;
          if (!best || sc < best.sc) best = { sc, x, y, s };
        }
        if (!best) return null;
        r.x = best.x; r.y = best.y;
        const ns = [], x0 = best.x, x1 = best.x + r.w;
        let put = false;
        for (const [sx, sy, sw] of sky) {
          const e = sx + sw;
          if (e <= x0 || sx >= x1) { if (!put && sx >= x1) { ns.push([x0, best.y + r.h, r.w]); put = true; } ns.push([sx, sy, sw]); continue; }
          if (sx < x0) ns.push([sx, sy, x0 - sx]);
          if (!put) { ns.push([x0, best.y + r.h, r.w]); put = true; }
          if (e > x1) ns.push([x1, sy, e - x1]);
        }
        if (!put) ns.push([x0, best.y + r.h, r.w]);
        sky = []; for (const q of ns) { const l = sky[sky.length - 1]; if (l && l[1] === q[1]) l[2] += q[2]; else sky.push(q.slice()); }
      }
      return R;
    };
    let lo = 4, hi = 400, res = null;
    for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2, r = fit(m); if (r) { lo = m; res = r; } else hi = m; }
    this.size = size; this.density = lo; this.place = [];
    if (C.length) for (const r of res) this.place[r.i] = r;
    const uv1 = new Float32Array(this.cid.length * 2);
    for (let i = 0; i < this.cid.length; i++) {
      const c = this.cid[i]; if (c < 0) { uv1[i * 2] = -1; uv1[i * 2 + 1] = -1; continue; }
      const r = this.place[c], ch = C[c];
      let s = Math.min(1, Math.max(0, this.lm[i * 2] / ch.w)), t = Math.min(1, Math.max(0, this.lm[i * 2 + 1] / ch.h));
      if (r.rot) { const q = s; s = t; t = q; }
      uv1[i * 2] = r.x + 2.5 + s * (r.w - 5); uv1[i * 2 + 1] = r.y + 2.5 + t * (r.h - 5);
    }
    this.uv1 = uv1; // texel cinsinden
    return this;
  }
}

export function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }

// Köşeleri yuvarlatılmış kırık çizgi (küpeşte dönüşleri, kablolar)
export function rounded(path, r, seg = 5) {
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = sub(path[i - 1], path[i]), b = sub(path[i + 1], path[i]);
    const ra = Math.min(r, len(a) * 0.49), rb = Math.min(r, len(b) * 0.49);
    const A = add(path[i], mul(norm(a), ra)), B = add(path[i], mul(norm(b), rb));
    for (let k = 0; k <= seg; k++) { const t = k / seg; out.push(add(add(mul(A, (1 - t) * (1 - t)), mul(path[i], 2 * t * (1 - t))), mul(B, t * t))); }
  }
  out.push(path[path.length - 1]);
  return out;
}

export const circle = (r, n = 10, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r * sx, Math.sin(i / n * Math.PI * 2) * r * sy]);
