// Yapının parçaları, katlardaki yerleri, ışık kaynakları, engeller ve ışık sondaları.
import { Geo } from './kernel.js';
import * as D from './dims.js';
import { storey, globe, switchPlate, door } from './stairs.js';
import * as F from './decor.js';
import * as R from './rooms.js';
import { PROPS, BAKED, loadProps } from './props.js';
export { PROPS } from './props.js';
export const load = (read) => loadProps(read, BAKED);

const PI = Math.PI, X = D.X;
// Lightmap kanalları (n. kat için):
// 0: A(n) ana sahanlık · 1: B(n) ara sahanlık · 2: A(n+1) · 3: B(n-1) · 4: A(n-1) (G'de hol lambası) · 5: kar ışığı
// B'de 4: kapıcı dairesinin açık kapısından taşan ışık
// K: 0 ampul · 1 soba · 5 pencere        N9: 0 takılan ampul · 1 sabah güneşi · 5 pencere ışığı
export const ORDER = ['B', 'G', 'T1', 'T2', 'T3', 'T4', 'R'];
// SON, T4S: 0 lamba · 1 pencereden gündüz · 5 açık kapıdan taşan ışık (R ile T4'ün son sahnedeki hâli; geometri aynı, ışık başka)
export const ALL = [...ORDER, 'K', 'N9', 'SON', 'T4S'];
export const SLOT = { ...D.FLOORS, K: -1, N9: 5, SON: 5, T4S: 4 };
export const PAINT = { K: R.ROOM.paint };          // yağlı boya rengi; diğerleri nil yeşili

const DOORS = { // kapı: numara, isimlik, biçim
  T1: [[1, 'ad1', 0], [2, 'ad2', 1]], T2: [[3, 'ad3', 2], [4, 'ad4', 0]], T3: [[5, 'ad5', 1], [6, 'ad6', 0]], T4: [[7, 'ad7', 2], [8, 'ad8', 1]],
};
function flatDoor(g, side, [no, ad, style]) {
  const s = side === 'L' ? -1 : 1, cx = s * D.DOOR.x; door(g, cx, { part: side, hinge: s, style });
  g.part = 'P' + side; g.parts.set(g.part, { pivot: [cx, 1, 0], hinge: s }); doorPlates(g, cx, s * 0.262, no, ad); g.part = '';
}
function doorPlates(g, cx, bx, no, ad) { F.at(g, [0, 0, 0], 0, () => { if (no) F.at(g, [0, 0, 0.0205], 0, () => F.plate(g, 'no' + no, cx, D.DOOR.h + 0.043, { s: 1.06, t: 0.003, col: [0.05, 0.08, 0.2, 1] })); F.plate(g, ad, bx, 1.475, { s: 0.98, t: 0.003 }); F.bell(g, bx, 1.375); }); }

const DECOR = {
  T1(g) {
    F.mat(g, 'cizgi', -0.88, 0.30, 0.64, 0.42, 0.04); F.shoes(g, 'shoe_man', -0.42, 0.370, { ry: 0.12, a: 0.05 }); F.umbrella(g, -1.44, 0.11, 0.10);
    F.mat(g, 'hos', 0.88, 0.29, 0.64, 0.42, -0.02); F.oilTin(g, 1.38, 0.18, -0.15); F.geranium(g, 1.38, 0.18, 0.20, 3); F.shoes(g, 'slipper', 0.42, 0.345, { ry: -0.1, b: -0.12, off: 0.03 });
    F.at(g, [D.X, 0, 0], -PI / 2, () => F.pinned(g, 'otomatik', 0.62, 1.52, 0.02, 1.1));
  },
  T2(g) {
    F.mat(g, 'hasir', -0.88, 0.30, 0.64, 0.42, -0.05); F.at(g, [-X + 0.155, 0, 0.84], PI / 2, () => { F.shoeRack(g, 0, 0); const s = (n, x, y, o) => F.shoes(g, n, x, 0.12, { dy: y, ...o }); s('shoe_man', -0.14, 0.409, { a: 0.04 }); s('slipper', 0.15, 0.409, { b: -0.06 }); s('boot_kid', -0.16, 0.059, { gap: 0.10 }); s('boot_kid', 0.13, 0.059, { gap: 0.10, dye: [0.030, 0.055, 0.17] }); }, 1);
    F.mat(g, 'mavi', 0.88, 0.30, 0.64, 0.42, 0.06); F.shoes(g, 'boot_kid', 0.44, 0.25, { ry: 0.3, a: 0.2, gap: 0.10, off: 0.05 }); F.sled(g, X - 0.135, 0.62, -PI / 2, -0.12); F.shoes(g, 'shoe_man', 0.90, 0.368, { ry: 0.05, dy: 0.012, b: 0.05 });
  },
  T3(g) {
    F.at(g, [-0.88, 0, -0.037], 0, () => { g.part = 'L'; F.pinned(g, 'kiralik', 0.01, 1.21, -0.02, 1.05); g.part = ''; }); F.at(g, [-0.80, 0, 0.22], 0, () => { F.decal(g, 'gazete', 0, 0, { rz: 0.4, z: 0.002, mat: 'sign' }); F.decal(g, 'aidat', -0.25, -0.04, { rz: -0.7, z: 0.003, mat: 'sign' }); }, 1, -PI / 2);
    F.mat(g, 'hasir', 0.88, 0.30, 0.64, 0.42, 0); F.shoes(g, 'shoe_man', 0.88, 0.36, { dy: 0.012, gap: 0.105 }); F.shoes(g, 'slipper', 1.345, 0.345, { gap: 0.105, a: -0.05, off: 0.012 });
  },
  T4(g) {
    F.mat(g, 'kaucuk', -0.88, 0.30, 0.62, 0.42, 0.03); F.gasCylinder(g, -1.37, 0.20); F.bucket(g, -1.37, 0.60, { seed: 7 }); F.shoes(g, 'shoe_rubber', -0.43, 0.370, { ry: 0.3, a: 0.3, off: 0.04 });
    F.mat(g, 'cizgi', 0.88, 0.30, 0.64, 0.42, 0.0); F.pot(g, 1.30, 0.34, 0.16, 0.26, [0.10, 0.17, 0.15, 1.4]); F.rubberPlant(g, 1.30, 0.34, 1.62, 5, 17, 1.25); F.shoes(g, 'slipper', 0.45, 0.360, { ry: -0.2, a: -0.1 });
  },
};

export function build(name) {
  const g = new Geo(name); let n = SLOT[name]; if (name === 'T4S') name = 'T4';
  if (name === 'K') { R.room(g); return { geo: g, y: n * D.H }; }
  if (name === 'N9') { R.flat9(g); return { geo: g, y: n * D.H }; }
  const son = name === 'SON', top = name === 'R' || son, base = name === 'B', gnd = name === 'G';
  storey(g, { up: !top, arrive: !base, window: !base, doorWall: gnd ? 'open' : top ? 'center' : 'two', top, railTop: name === 'T4' });
  // lambalar
  if (name === 'T3') { const [x, y, z] = D.LAMP_A; F.hangingWire(g, x, z, y + 0.045, D.CEIL); } else globe(g, D.LAMP_A);
  if (!top) globe(g, D.LAMP_B, undefined, name === 'T4' ? D.HH : 0); if (gnd) globe(g, R.HALL.lamp);
  // düğme, kat yazısı
  const sw = top ? D.SWITCHES.R : D.SWITCHES[name] || D.SWITCHES.T; F.at(g, sw.p, sw.ry, () => switchPlate(g, [0, 0, 0])); F.at(g, sw.p, sw.ry, () => F.decal(g, 'el_izi', 0.02, -0.03, { s: 0.8, z: -0.0285, n: 2 }));
  const kat = { B: 'katB', G: 'kat0', T1: 'kat1', T2: 'kat2', T3: 'kat3', T4: 'kat4', R: 'kat5', SON: 'kat5' }[name]; if (gnd) F.at(g, [X, 0, 0], -PI / 2, () => F.decal(g, kat, 0.78, 1.80, { lm: true })); else F.decal(g, kat, top ? 1.02 : 0, 1.80, { lm: true });
  if (gnd) R.hall(g);
  if (base) { door(g, -D.DOOR.x, { part: 'L', hinge: -1, style: 0, tone: [0.9, 0.95, 1.05], room: true }); g.part = 'PL'; g.parts.set('PL', { pivot: [-0.88, 1, 0], hinge: -1 }); doorPlates(g, -0.88, -0.262, 0, 'adK'); g.part = ''; F.plate(g, 'adKm', 0.262, 1.475, { s: 0.98, t: 0.003 }); R.basement(g); }
  if (top) { door(g, 0, { part: 'C', hinge: -1, style: 1, room: true }); F.at(g, [0, 0, 0], 0, () => doorPlates(g, 0, 0.665, 9, 'ad9')); R.topLanding(g, !son); if (son) R.guests(g); }
  if (DOORS[name]) { flatDoor(g, 'L', DOORS[name][0]); flatDoor(g, 'R', DOORS[name][1]); DECOR[name](g); }
  if (!top && !base) F.at(g, [0, D.HH, D.ZD], PI, () => { F.decal(g, 'pas', 0.62, 0.50, { s: 0.7, n: 2 }); F.decal(g, 'rutubet', n % 2 ? 0.95 : -0.9, 2.25, { lm: true, s: 0.8, flip: n % 2 === 0 }); });
  return { geo: g, y: n * D.H };
}

// ---- ışıklar -------------------------------------------------------------
const winRect = (dy, ch) => ({ type: 1, ch, p: [D.WIN.x, D.WIN.y0 + dy, D.ZD + 0.11 - 0.006], u: [-2 * D.WIN.x, 0, 0], v: [0, D.WIN.y1 - D.WIN.y0, 0], I: 1 });
const sph = (p, dy, ch, rad = D.LAMP_R, I = 1) => ({ type: 0, ch, p: [p[0], p[1] + dy, p[2]], rad, I });
const facing = (x, y, z, w, h, ch, I = 1) => ({ type: 1, ch, p: [x, y, z], u: [w, 0, 0], v: [0, h, 0], I });
export const SUN = [-15.8, 7.0, -18.2];
export function lights(name) {
  const H = D.H;
  if (name === 'K') { const [a, b, c, d] = R.ROOM.win, s = R.ROOM.stove; return [sph(R.ROOM.lamp, 0, 0, 0.034), facing(s[0] - 0.06, 0.375, s[2] + 0.198, 0.12, 0.115, 1, 30), facing(a, c, R.ROOM.z1 - 0.22, b - a, d - c, 5, 1)]; }
  if (name === 'N9') { const A = R.FLAT, L = [sph(A.lamp, 0, 0, 0.034)]; for (const [c, w] of A.win) L.push(facing(c - w, A.wy[0], A.z1 - 0.19, 2 * w, A.wy[1] - A.wy[0], 5)); L.push(sph(SUN, 0, 1, 0.16, 2600)); return L; }
  const door9 = (dy) => facing(-0.92, 0.10 + dy, -1.45, 1.84, 2.30, 5, 5);
  if (name === 'SON') return [sph(D.LAMP_A, 0, 0), winRect(-H, 1), door9(0)]; if (name === 'T4S') return [winRect(0, 1), winRect(-H, 1), door9(H)];
  const n = D.FLOORS[name], has = (k) => n + k >= -1 && n + k <= 5, win = (k) => n + k >= 0 && n + k <= 4, L = [];
  L.push(sph(D.LAMP_A, 0, 0)); if (name !== 'R') L.push(sph(D.LAMP_B, 0, 1)); if (has(1)) L.push(sph(D.LAMP_A, H, 2)); if (has(-1)) { L.push(sph(D.LAMP_B, -H, 3)); if (name !== 'G') L.push(sph(D.LAMP_A, -H, 4)); }
  for (const k of [0, -1, 1]) if (win(k)) L.push(winRect(k * H, 5));
  if (name === 'G') { L.push(sph(R.HALL.lamp, 0, 4)); L.push(facing(-0.80, 0.36, R.HALL.zf - 0.080, 1.60, 2.20, 5)); }
  if (name === 'T1') L.push(sph(R.HALL.lamp, -H, 4));
  return L;
}
// shader'ın bildiği ışık yerleri: lp[5], pencere yansımaları [x, yarı en, y, yarı boy, z], düğme neonu
export function fixtures(name) {
  const H = D.H, w = D.WIN, cy = (w.y0 + w.y1) / 2, hh = (w.y1 - w.y0) / 2, zw = D.ZD + 0.11, up = (p, d) => [p[0], p[1] + d, p[2]], far = [0, 99, 0];
  if (name === 'K') { const [a, b, c, d] = R.ROOM.win, s = R.ROOM.stove; return { lp: [R.ROOM.lamp, [s[0], 0.43, s[2] + 0.22], far, far, far], win: [[(a + b) / 2, (b - a) / 2, (c + d) / 2, (d - c) / 2, R.ROOM.z1 - 0.23], [0, 0, 0, 0, 0]], neon: null }; }
  if (name === 'N9') { const A = R.FLAT, y = (A.wy[0] + A.wy[1]) / 2, h = (A.wy[1] - A.wy[0]) / 2; return { lp: [A.lamp, SUN, far, far, far], win: A.win.map(([c, k]) => [c, k, y, h, A.z1 - 0.19]), neon: null }; }
  if (name === 'SON') return { lp: [D.LAMP_A, far, far, far, far], win: [[0, 0.44, 1.03, 0.99, -0.34], [0, 0, 0, 0, 0]], neon: D.SWITCHES.R.p };
  if (name === 'T4S') return { lp: [D.LAMP_A, far, far, far, far], win: [[0, w.x, cy, hh, zw], [0, 0.44, 1.03 + H, 0.99, -0.34]], neon: D.SWITCHES.T.p };
  const lamp4 = name === 'G' ? R.HALL.lamp : name === 'B' ? R.ROOM.lamp : up(D.LAMP_A, -H), win = [[0, w.x, cy, hh, zw], name === 'G' ? [0, 0.8, 1.46, 1.1, R.HALL.zf - 0.088] : [0, w.x, cy - H, hh, zw]]; if (name === 'B') win[0] = win[1] = [0, w.x, cy + H, hh, zw]; if (name === 'R') win[0] = win[1];
  return { lp: [D.LAMP_A, D.LAMP_B, up(D.LAMP_A, H), up(D.LAMP_B, -H), lamp4], win, neon: (D.SWITCHES[name] || D.SWITCHES.T).p };
}
// pişirmede gölge/yansıma için sahneye katılan komşular
export function neighbours(name) {
  if (name === 'K') return ['B']; if (name === 'N9') return ['R']; if (name === 'SON') return ['T4', 'N9']; if (name === 'T4S') return ['T3', 'SON', 'N9'];
  const i = ORDER.indexOf(name); return [-2, -1, 1, 2].map((d) => ORDER[i + d]).filter(Boolean);
}

// ---- hareketli nesneler için ışık sondaları (modül uzayı) ------------------
export function probes(name) {
  const P = [], grid = (xs, zs, ys) => { for (const y of ys) for (const z of zs) for (const x of xs) P.push([x, y, z]); };
  if (name === 'K') { grid([-0.7, 0.3, 1.2], [-0.7, -1.7, -2.7, -3.3], [0.12, 1.15]); return P; }
  if (name === 'N9') { grid([-0.5, 0.5], [-0.8, -2.0], [0.12, 1.2]); grid([-1.5, -0.3, 0.9, 2.0], [-3.3, -4.3, -5.2, -6.2], [0.12, 1.2]); return P; }
  grid([-1.1, 0, 1.1], [0.35, 1.15], [0.12, 1.2]); if (name === 'G') grid([-0.9, 0.9], [-0.8, -2.2, -3.8], [0.12, 1.2]);
  if (name !== 'R' && name !== 'SON') { grid([-1.0, 0, 1.0], [4.75], [D.HH + 0.12, D.HH + 1.2]); for (let i = 0; i < 5; i++) { const z = 1.95 + i * 0.5; for (const h of [0.14, 1.2]) P.push([0.88, D.rampUp(z) + h, z]); } for (let i = 0; i < 5; i++) { const z = 1.95 + i * 0.5; for (const h of [0.14, 1.2]) P.push([-0.88, D.H + D.rampDown(z) + h, z]); } }
  return P;
}

// ---- engeller: [x0, z0, x1, z1] (modül uzayı) -------------------------------
export function solids(name) {
  if (name === 'T4S') name = 'T4';
  const d = D.DOOR, f = 0.02, wall = (x0, x1) => [x0, -0.25, x1, f], rx = D.G + 0.062;
  if (name === 'K') { const { x, z0, z1 } = R.ROOM, s = R.ROOM.stove; return [[-x - 1, z1 - 1, -x, z0], [x, z1 - 1, x + 1, z0], [-x, z1 - 1, x, z1], [-x, -3.97, -1.03, -1.93], [1.25, -3.18, x, -1.86], [0.92, -2.56, 1.22, -2.28], [s[0] - 0.22, s[2] - 0.6, s[0] + 0.22, s[2] + 0.22], [0.96, -4.25, 1.3, -3.72], [1.46, -1.36, x, -0.68], [0.86, -0.45, 1.42, z0]]; }
  if (name === 'N9') { const A = R.FLAT; return [[-A.hx - 1.7, A.z0, -0.5, A.hz0], [0.5, A.z0, A.hx + 1.7, A.hz1], [A.hx, A.hz1, A.hx + 1, A.hz0], [0.66, -1.28, 1.0, -0.62], [-A.x - 1, A.z1, -A.x, A.z0], [A.x, A.z1, A.x + 1, A.z0], [-A.x, A.z1 - 1, A.x, A.z1 + 0.05], [-A.x, -5.55, -1.66, -3.60], [-2.3, -6.9, -0.98, -5.45], [1.78, -6.95, 2.6, -6.05], [0.72, -6.0, 1.75, -4.98]]; }
  const S = [[-rx, D.Z0 - 0.13, rx, D.Z1 + 0.13], [-X - 1, -5, -X, 7], [X, -5, X + 1, 7], [-X, D.ZD, X, D.ZD + 1]];
  if (name === 'G') { S.push([-X, -5.5, X, -4.58], [1.16 - 0.26, -3.98, 1.16 + 0.26, -3.46], [-X, -0.25, -X + 0.14, 0], [X - 0.14, -0.25, X, 0], [-X, -3.64, -X + 0.10, -2.66], [X - 0.17, -1.98, X, -0.92], [-1.5, -4.6, -1.1, -3.9]); return S; }
  if (name === 'B') { S.push(wall(-X, -d.x - d.w / 2), wall(-d.x + d.w / 2, X), [1.10, 0, X, 0.55], [1.2, 0.72, X, 1.0], [1.35, 1.05, X, 1.4], [-X, D.Z0, D.G, D.Z0 + 0.5, 0.9]); return S; }  // beşinci sayı: yalnız bu yüksekliğin altında engel (merdiven altı)
  if (name === 'R') { S.push(wall(-X, -d.w / 2), wall(d.w / 2, X), [-0.35, D.Z0 - 0.13, X, 6], [-1.47, 0.10, -1.19, 0.38]); return S; }
  if (name === 'SON') { S.push(wall(-X, -d.w / 2), wall(d.w / 2, X), [-0.35, D.Z0 - 0.13, X, 6], [-X, 0, -0.62, 0.72], [0.60, 0, X, 1.16]); return S; }
  S.push(wall(-X, X)); if (name === 'T2') S.push([-X, 0.52, -X + 0.30, 1.16], [X - 0.20, 0.46, X, 0.78]); if (name === 'T4') S.push([-1.53, 0.04, -1.22, 0.74], [1.13, 0.17, 1.47, 0.51]); if (name === 'T1') S.push([1.26, 0.09, 1.5, 0.28]);
  return S;
}
