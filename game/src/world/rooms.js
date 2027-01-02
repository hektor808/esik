// Giriş holü, bodrum, kapıcı dairesi, en üst sahanlık ve dokuz numara.
import * as D from './dims.js';
import { add, circle, rounded } from './kernel.js';
import { BIN, door, doorLeaf, flatWall, holed, skirtRun, switchPlate, tas } from './stairs.js';
import * as F from './decor.js';
import { PROPS } from './props.js';

const { X, G, Z0, CEIL } = D, PI = Math.PI;
const EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1], nX = [-1, 0, 0], nZ = [0, 0, -1];
const sq = (w, h = w) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

// ---------------------------------------------------------------- zemin kat
export const HALL = { zf: -4.6, lamp: [0, CEIL - 0.17, -2.45], bin: [1.16, 0, -3.72], door: { w: 1.7, h: 2.6 } };
export function hall(g) {
  const ZF = HALL.zf, L = -ZF; g.white();
  g.quad('floor', [-X, 0, BIN], [2 * X, 0, 0], [0, 0, ZF - BIN], { uo: 0.9 }); g.panel('ceil', [-X, CEIL, ZF], EX, EZ, 2 * X, L, [[0, 0, 2 * X, L]], { uo: 0.2 });
  flatWall(g, [-X, 0, 0], nZ, EY, L, CEIL, [[0, 0, L, CEIL]]); flatWall(g, [X, 0, ZF], EZ, EY, L, CEIL, [[0, 0, L, CEIL]]);
  const w = HALL.door.w, h = HALL.door.h; flatWall(g, [-X, 0, ZF], EX, EY, 2 * X, CEIL, holed(2 * X, CEIL, [[X - w / 2, 0, X + w / 2, h]]));
  skirtRun(g, [-X, 0, ZF], [-X, 0, -0.25], EX); skirtRun(g, [X, 0, ZF], [X, 0, -0.25], nX); for (const s of [-1, 1]) skirtRun(g, [s * X, 0, ZF], [s * (w / 2 + 0.10), 0, ZF], EZ);
  // kemer yerine düz lento ve ayaklar: hol ile merdiven arasında eşik
  g.box('side', [0, CEIL - 0.189, -0.125], [2 * X, 0.382, 0.25], { skip: '+y -x +x' }); for (const s of [-1, 1]) g.box('side', [s * (X - 0.07), (CEIL - 0.38) / 2, -0.125], [0.14, CEIL - 0.38, 0.25], { bevel: 0.006, skip: s > 0 ? '+x +y -y' : '-x +y -y' });
  // sokak kapısı
  const z = ZF - 0.05, iron = () => g.color(0.030, 0.040, 0.036, 0.9), B = (c, s, b = 0.004) => g.box('misc', c, s, { bevel: b, vl: true, seg: 3 });
  g.gloss = 9; for (const s of [-1, 1]) g.quad('ceil', s < 0 ? [-w / 2, 0, ZF] : [w / 2, 0, ZF - 0.14], [0, 0, s < 0 ? -0.14 : 0.14], [0, h, 0]); g.quad('ceil', [-w / 2, h, ZF - 0.14], [w, 0, 0], [0, 0, 0.14]); g.white();
  for (const s of [-1, 1]) g.box('marble', [s * (w / 2 + 0.05), h / 2, ZF + 0.012], [0.10, h, 0.024], { bevel: 0.004, skip: '-z -y' }); g.box('marble', [0, h + 0.05, ZF + 0.014], [w + 0.22, 0.10, 0.028], { bevel: 0.004, skip: '-z' }); g.box('marble', [0, 0.012, ZF - 0.03], [w, 0.024, 0.22], { bevel: 0.006, skip: '-y' });
  iron(); for (const s of [-1, 1]) { B([s * 0.825, 1.3, z], [0.05, 2.56, 0.06]); B([s * 0.425, 0.205, z], [0.745, 0.33, 0.034]); B([s * 0.425, 0.205, z + 0.022], [0.60, 0.20, 0.012]); B([s * 0.425, 0.985, z], [0.745, 0.045, 0.036]); B([s * 0.425, 2.065, z], [0.745, 0.05, 0.036]); B([s * 0.777, 1.1, z], [0.045, 2.0, 0.036]); B([s * 0.068, 1.1, z], [0.045, 2.0, 0.036]); }
  B([0, 1.08, z], [0.100, 2.1, 0.05]); B([0, 2.575, z], [1.7, 0.05, 0.06]); B([0, 2.125, z], [1.6, 0.07, 0.06]);
  const bar = (x, y0, y1) => { for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1]]) { const t = [nz, 0, -nx], s = 0.006; g.quad('misc', [x + nx * s - t[0] * s, y0, z + nz * s - t[2] * s], [t[0] * 2 * s, 0, t[2] * 2 * s], [0, y1 - y0, 0], { vl: true, nv: 2 }); } };
  const ring = (x, y, r) => { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 2 * PI; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]); } g.sweep('misc', p, sq(0.011, 0.008), { up: EZ, caps: false }); };
  for (const s of [-1, 1]) { for (let i = 1; i < 5; i++) { const x = s * (0.09 + i * 0.133); bar(x, 0.37, 0.965); bar(x, 1.005, 2.04); } for (let i = 0; i < 4; i++) { const x = s * (0.09 + (i + 1) * 0.133 - 0.0665); ring(x, 1.10, 0.062); ring(x, 1.945, 0.062); } }
  for (let i = -5; i <= 5; i++) if (i) bar(i * 0.142, 2.16, 2.55);
  g.color(0.50, 0.37, 0.16, 1.2); for (const s of [-1, 1]) g.sweep('misc', rounded([[s * 0.068, 1.00, z + 0.018], [s * 0.068, 1.00, z + 0.07], [s * 0.068, 1.30, z + 0.07], [s * 0.068, 1.30, z + 0.018]], 0.03, 4), circle(0.011, 9), {});
  g.white(); g.quad('frost', [-w / 2, 0.25, ZF - 0.088], [w, 0, 0], [0, h - 0.25, 0], { vl: true, uo: -w / 2, vo: 0.25 }); g.quad('void', [-w / 2, 0, ZF - 0.10], [w, 0, 0], [0, 0.42, 0], { vl: true }); // cam çerçevenin arkasına uzanır: eğik bakışta kenarından boşluk görünmesin
  F.at(g, [0, 2.345, ZF - 0.084], 0, () => { F.decal(g, 'apt', 0, 0, { flip: true, s: 1.02 }); });
  F.mat(g, 'kaucuk', 0, ZF + 0.62, 1.25, 0.72, 0, 0.014);
  F.at(g, [-X, 1.42, -3.15], PI / 2, () => F.mailboxes(g)); F.at(g, [-X, 1.62, -1.35], PI / 2, () => F.noticeBoard(g)); F.at(g, [X, 1.55, -1.45], -PI / 2, () => F.fuseBox(g));
  F.pipe(g, [[X - 0.05, 1.97, -1.20], [X - 0.05, CEIL - 0.06, -1.20], [X - 0.05, CEIL - 0.06, -4.55]], 0.016, [0.30, 0.29, 0.25, 0.6]); F.pipe(g, [[X - 0.09, 1.97, -1.27], [X - 0.09, CEIL - 0.05, -1.27], [X - 0.09, CEIL - 0.05, HALL.lamp[2]], [HALL.lamp[0] + 0.045, CEIL - 0.05, HALL.lamp[2]]], 0.011, [0.30, 0.29, 0.25, 0.6]);
  F.trashBin(g, HALL.bin[0], HALL.bin[2]); F.shovel(g, -1.28, -4.47, 0.35, -0.12); F.bucket(g, -1.30, -4.05, { r: 0.14, h: 0.24, coal: false }); g.white();
  F.at(g, [X, 0, 0], -PI / 2, () => { F.decal(g, 'rutubet', -3.7, 0.9, { lm: true, s: 0.9 }); }); F.at(g, [-X, 0, 0], PI / 2, () => { F.decal(g, 'rutubet', 4.1, 1.95, { lm: true, s: 0.8, flip: true }); });
  F.at(g, [0.25, 0, -3.35], 0, () => F.decal(g, 'su', 0, 0, { lm: true, s: 1.7, z: 0.002 }), 1, -PI / 2);
}

// ---------------------------------------------------------------- bodrum
export function cellarDoor(g, cx) { // kömürlük: tahta kapı, üstü demir parmaklık, ardı karanlık
  door(g, cx, { leaf: false, tone: [0.9, 0.95, 1], deep: 0.20, dark: 0.045 }); const z = -0.055, w = D.DOOR.w - 0.02, n = 6;
  for (let i = 0; i < n; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(i * 3.7)); g.color(0.20 * k, 0.115 * k, 0.055 * k, 0.5); g.box('misc', [cx - w / 2 + (i + 0.5) * w / n, 0.77, z - 0.012], [w / n - 0.010, 1.44, 0.024], { bevel: 0.003, vl: true, seg: 3 }); }
  g.color(0.17, 0.10, 0.05, 0.5); for (const y of [0.26, 1.28]) g.box('misc', [cx, y, z + 0.011], [w, 0.11, 0.022], { bevel: 0.003, vl: true, seg: 3 }); g.box('misc', [cx, 1.50, z], [w, 0.06, 0.05], { bevel: 0.003, vl: true, seg: 2 }); g.box('misc', [cx, 2.02, z], [w, 0.06, 0.05], { bevel: 0.003, vl: true, seg: 2 });
  g.color(0.190, 0.125, 0.080, 0.7); for (let i = 0; i < 7; i++) g.sweep('misc', [[cx - w / 2 + (i + 0.5) * w / 7, 1.531, z], [cx - w / 2 + (i + 0.5) * w / 7, 1.989, z]], circle(0.008, 7), { caps: false, sub: 5 }); // uçlar tahtanın içinde başlarsa ışığı sıfır olur, demir baştan başa kara kalır
  g.color(0.10, 0.10, 0.10, 0.9); g.box('misc', [cx - 0.34, 1.07, z + 0.006], [0.16, 0.035, 0.008], { vl: true }); g.color(0.32, 0.25, 0.12, 1.1); g.box('misc', [cx - 0.40, 1.005, z + 0.020], [0.052, 0.046, 0.020], { bevel: 0.004, vl: true }); g.color(0.3, 0.3, 0.3, 1.3); g.sweep('misc', rounded([[cx - 0.416, 1.025, z + 0.02], [cx - 0.416, 1.075, z + 0.02], [cx - 0.384, 1.075, z + 0.02], [cx - 0.384, 1.025, z + 0.02]], 0.014, 4), circle(0.0036, 6), { up: EZ }); g.white();
}
export function basement(g) {
  cellarDoor(g, D.DOOR.x); F.coalPile(g, 1.30, 0.34, 0.20, 0.10, 0.0, 11, 30); F.bucket(g, 1.34, 0.86, { seed: 9 }); F.shovel(g, 1.44, 1.22, -PI / 2, -0.16);
  F.pipe(g, [[-X, 2.44, 0.10], [0.9, 2.44, 0.10], [0.9, 2.44, 1.64], [X, 2.44, 1.64]], 0.030, [0.32, 0.31, 0.27, 0.6]); F.pipe(g, [[-X, 2.35, 0.08], [1.46, 2.35, 0.08], [1.46, 0.2, 0.08]], 0.016, [0.26, 0.20, 0.13, 0.6]); for (const x of [-1.0, 0.35]) { g.color(0.08, 0.08, 0.08, 0.7); g.box('misc', [x, 2.56, 0.10], [0.016, 0.32, 0.03], { vl: true }); }
  g.white(); F.at(g, [X, 0, 0], -PI / 2, () => F.decal(g, 'rutubet', 0.9, 1.75, { lm: true, s: 0.95 })); F.at(g, [-X, 0, 0], PI / 2, () => F.decal(g, 'rutubet', -0.95, 0.75, { lm: true, s: 1.0 })); F.at(g, [0, D.HH, D.ZD], PI, () => { F.decal(g, 'rutubet', 0.3, 1.7, { lm: true, s: 1.5 }); F.decal(g, 'pas', -0.9, 0.9, { s: 1.6, n: 2 }); });
  F.shoes(g, 'slipper', -0.25, 0.355, { ry: -0.25, a: 0.06 });
}

// ---------------------------------------------------------------- kapıcı dairesi
export const ROOM = { x: 1.9, z0: -0.25, z1: -4.25, h: 2.5, lamp: [0.05, 1.96, -2.25], stove: [0.62, 0, -3.66], win: [-1.05, -0.25, 1.62, 2.12], paint: [0.50, 0.37, 0.19] };
export const KIBRIT = [1.755, 1.351, -1.315];
const own = (g, name, pivot, f) => { g.part = name; g.parts.set(name, { pivot, hinge: 1 }); f(); g.part = ''; }; // oyunda kaybolup beliren parça
// pervaz 4 mm duvarın içinde: pahlı arka kenarından aydınlık sıva görünüp boşluğu çizgiyle çerçevelemesin
function roomDoorTrim(g, cx, z, s, w = D.DOOR.w, h = D.DOOR.h, m = 'frame') { const f = 0.075; for (const q of [-1, 1]) g.box(m, [cx + q * (w / 2 + f / 2), (h + f) / 2, z + s * 0.006], [f, h + f, 0.020], { bevel: 0.004, skip: s < 0 ? '+z -y' : '-z -y' }); g.box(m, [cx, h + f / 2, z + s * 0.006], [w, f, 0.020], { bevel: 0.004, skip: s < 0 ? '+z' : '-z' }); }
export function room(g) {
  const { x, z0, z1, h, win } = ROOM, L = z0 - z1, cx = -D.DOOR.x, dw = D.DOOR.w; g.white();
  g.quad('floor', [-x, 0, z0], [2 * x, 0, 0], [0, 0, -L], { uo: 2.2 }); g.panel('ceil', [-x, h, z1], EX, EZ, 2 * x, L, [[0, 0, 2 * x, L]], { uo: 1.2 });
  flatWall(g, [x, 0, z0], nX, EY, 2 * x, h, holed(2 * x, h, [[x - cx - dw / 2, 0, x - cx + dw / 2, D.DOOR.h]])); flatWall(g, [-x, 0, z1], EX, EY, 2 * x, h, holed(2 * x, h, [[win[0] + x, win[2], win[1] + x, win[3]]])); flatWall(g, [-x, 0, z0], nZ, EY, L, h, [[0, 0, L, h]]); flatWall(g, [x, 0, z1], EZ, EY, L, h, [[0, 0, L, h]]);
  skirtRun(g, [-x, 0, z1], [x, 0, z1], EZ); skirtRun(g, [-x, 0, z1], [-x, 0, z0], EX); skirtRun(g, [x, 0, z1], [x, 0, z0], nX); skirtRun(g, [x, 0, z0], [cx + dw / 2 + 0.075, 0, z0], nZ); skirtRun(g, [cx - dw / 2 - 0.075, 0, z0], [-x, 0, z0], nZ); g.color(0.9, 0.95, 1.05, 0.8); roomDoorTrim(g, cx, z0, -1);
  { // kasa içi, eşik üstü ve alnı odanın ışığıyla: sahanlığın pişirdiği yüzler kapının arkasında kalıp kapkara görünüyordu
    const e = -D.DOOR.depth - 0.045, w = dw / 2 - 0.002, t = D.DOOR.h - 0.002, m = 0.0305, d = z0 - e, o = z0 - 0.016, k = o - e; g.quad('frame', [cx - w, m, e], [0, 0, k], [0, t - m, 0]); g.quad('frame', [cx + w, m, o], [0, 0, -k], [0, t - m, 0]); g.quad('frame', [cx - w, t, o], [2 * w, 0, 0], [0, 0, -k]);
    g.quad('frame', [cx - w, 0, o], [-0.006, 0, 0], [0, t, 0]); g.quad('frame', [cx + w + 0.006, 0, o], [-0.006, 0, 0], [0, t, 0]); g.quad('frame', [cx + w, t, o], [-2 * w, 0, 0], [0, 0.006, 0]); // pervazla arasındaki 2 mm
    g.white(); g.quad('marble', [cx - w, m, e], [2 * w, 0, 0], [0, 0, d]); g.quad('marble', [cx + dw / 2, 0, z0 - 0.001], [-dw, 0, 0], [0, m, 0]);
  }
  // kapı kanadının oda yüzü: B'deki kanada yapışık döner, ışığını odadan alır
  own(g, 'kapi', [cx - dw / 2 + 0.004, 0, -D.DOOR.depth], () => { g.push([cx, 0, -D.DOOR.depth - 0.0435], PI); doorLeaf(g, dw - 0.010, D.DOOR.h - 0.036, 0, 0.038, { hinge: 1, tone: [0.9, 0.95, 1.05], style: 0, lever: true, t: 0.003 }); g.pop(); });
  { // kar altında kalmış küçük pencere
    const [a, b, c, d] = win, e = 0.24; g.gloss = 9; g.quad('ceil', [a, c, z1], [0, 0, -e], [0, d - c, 0]); g.quad('ceil', [b, c, z1 - e], [0, 0, e], [0, d - c, 0]); g.quad('ceil', [a, d, z1 - e], [b - a, 0, 0], [0, 0, e]); g.quad('marble', [a, c, z1 + 0.02], [b - a, 0, 0], [0, 0, -e - 0.02]); g.white();
    g.quad('frost', [a, c, z1 - e + 0.01], [b - a, 0, 0], [0, d - c, 0], { vl: true, uo: 3, vo: 0.15 }); g.color(0.36, 0.34, 0.29, 0.7); for (const [p, s] of [[[(a + b) / 2, c + 0.02], [b - a, 0.04]], [[(a + b) / 2, d - 0.02], [b - a, 0.04]], [[a + 0.02, (c + d) / 2], [0.04, d - c]], [[b - 0.02, (c + d) / 2], [0.04, d - c]], [[(a + b) / 2, (c + d) / 2], [0.035, d - c]]]) g.box('misc', [p[0], p[1], z1 - e + 0.035], [s[0], s[1], 0.035], { bevel: 0.003, vl: true, seg: 2 });
    g.color(0.03, 0.03, 0.03, 0.8); for (let i = 1; i < 6; i++) g.sweep('misc', [[a + (b - a) * i / 6, c, z1 - 0.06], [a + (b - a) * i / 6, d, z1 - 0.06]], circle(0.007, 6), { caps: false, sub: 4 }); g.white();
  }
  F.at(g, [-x, 0, -2.95], 0, () => F.bed(g)); F.at(g, [-x + 0.004, 1.46, -2.95], PI / 2, () => { F.rugQuad(g, 'geyik', [-0.64, -0.454, 0.008], [1.28, 0, 0], [0, 0.908, 0]); g.color(0.10, 0.02, 0.015, 0.4); g.box('misc', [0, 0, 0.0035], [1.28, 0.908, 0.007], { vl: true, skip: '+z -z' }); g.white(); });
  F.at(g, ROOM.stove, 0, () => F.stove(g)); F.at(g, [ROOM.stove[0], 2.12, z1], 0, () => { g.color(0.13, 0.13, 0.13, 0.8); g.lathe('misc', [0, 0, 0], [[0.128, 0], [0.126, 0.005], [0.088, 0.013], [0.070, 0.022], [0.059, 0.023]], { seg: 28, smooth: 40 }); g.white(); }, 1, PI / 2); // soba borusunun rozeti
  F.bucket(g, 1.10, -3.86, { seed: 3 }); g.color(0.05, 0.05, 0.05, 0.8); g.sweep('misc', [[1.13, 0.20, -3.80], [1.28, 0.62, -4.16]], circle(0.006, 6), {}); g.white();
  F.at(g, [1.57, 0, -2.52], 0, () => F.table(g, 0.62, 1.30, 0.74, { ahsap: true })); F.at(g, [1.70, 0.74, -2.94], -PI / 2 + 0.22, () => F.radio(g)); F.teaGlass(g, 1.40, 0.74, -2.66);
  F.at(g, [1.49, 0.7425, -2.36], -PI / 2, () => F.decal(g, 'defter', 0, 0, { n: 2, z: 0.003, mat: 'sign' }), 1, -PI / 2, 0.05); own(g, 'kalem', [1.395, 0.747, -2.215], () => F.pen(g, [1.33, 0.7466, -2.242], [1.458, 0.7466, -2.188])); F.at(g, [1.60, 0.742, -2.04], -PI / 2, () => F.decal(g, 'gazete', 0, 0, { n: 2, z: 0.002, mat: 'sign' }), 1, -PI / 2, -0.10);
  F.at(g, [x, 1.66, -2.38], -PI / 2, () => F.bellBoard(g)); F.stool(g, 1.06, -2.42, 0.44, 0.15, { ahsap: true });
  F.at(g, [x, 1.34, -1.02], -PI / 2, () => F.shelf(g, 0.80, 0.24)); F.bulbBox(g, 1.76, 1.351, -1.12, -PI / 2 + 0.1); own(g, 'kibrit', KIBRIT, () => F.matchbox(g, ...KIBRIT, -PI / 2 + 0.35)); g.color(0.55, 0.52, 0.45, 0.8); g.lathe('misc', [1.78, 1.351, -0.78], [[0.020, 0], [0.019, 0.13], [0.012, 0.134], [0.0005, 0.134]], { seg: 12 }); g.color(0.02, 0.018, 0.016, 0.5); g.lathe('misc', [1.78, 1.484, -0.78], [[0.0016, 0], [0.0013, 0.010], [0.0005, 0.011]], { seg: 6 }); g.color(0.10, 0.16, 0.10, 1.6); g.lathe('misc', [1.77, 1.351, -0.68], [[0.035, 0], [0.037, 0.015], [0.037, 0.10], [0.016, 0.135], [0.016, 0.16], [0.0005, 0.16]], { seg: 16 });
  F.at(g, [1.68, 0, -1.02], -PI / 2, () => F.chest(g, 0.66, 0.40, 0.42)); F.prop(g, 'canta', [1.67, 0.436, -1.00], -PI / 2 + 0.10);
  F.at(g, [1.13, 1.72, z0], PI, () => { F.hooks(g, [-0.37, 0, 0.37], 0.96); F.coat(g); F.prop(g, 'kasket', [0.006, -0.066, 0.122], 0, { mat: 'cloth', rx: PI / 2 - 0.20, rz: 0.07 }); F.keys(g, 0.37, -0.03, 0.062); F.tespih(g, -0.37, -0.018, 0.058); }); F.broom(g, -1.74, -0.47, 0.5, 0.06);
  F.washLine(g, [0.575, 1.80, -3.70], [win[1] - 0.126, 1.74, z1 - 0.056], [[0.30, [0.21, 0.195, 0.165], [0.20, 0.035, 0.028]], [0.46, [0.21, 0.195, 0.165], [0.20, 0.035, 0.028]], [0.72, [0.055, 0.060, 0.075]]], [[[0.62, 1.803, -3.69], 0.0605, 2], [[win[1] - 0.1333, 1.746, z1 - 0.06], 0.0098, 4]]); F.at(g, [0.18, 1.62, z0], PI, () => F.pinned(g, 'takvim', 0, 0, 0.015, 1.15));
  F.mat(g, 'kilim', -0.10, -2.30, 1.25, 1.95, 0.05, 0.010); F.mat(g, 'hasir', cx, -0.62, 0.70, 0.44, 0.03); F.shoes(g, 'shoe_rubber', -0.02, -0.46, { ry: PI - 0.15, a: 0.05 });
  F.hangingWire(g, ROOM.lamp[0], ROOM.lamp[2], ROOM.lamp[1] + 0.085, h); F.decal(g, 'rutubet', 0, 0, { s: 0.0001 });
  F.at(g, [-x, 0, 0], PI / 2, () => F.decal(g, 'rutubet', 1.25, 2.08, { lm: true, s: 0.8 })); F.at(g, [0, 0, z1], 0, () => F.decal(g, 'rutubet', -0.60, 1.10, { lm: true, s: 1.0 }));
  F.at(g, [x, 1.14, -0.46], -PI / 2, () => { g.color(0.45, 0.40, 0.30, 0.8); g.lathe('misc', [0, 0, 0], [[0.001, 0], [0.001, 0]], { seg: 3 }); }); g.white();
}

// ---------------------------------------------------------------- en üst sahanlık
export function topLanding(g, dust = true) {
  if (dust) F.at(g, [0, 0, 0.36], 0, () => F.decal(g, 'toz', 0, 0, { lm: true, s: 1.75, z: 0.002 }), 1, -PI / 2);
  // çatı kapağı ve demir merdiven
  { const x = 1.08, z = 0.66, y = CEIL - 0.012; for (let i = 0; i < 4; i++) { const k = 0.85 + 0.3 * Math.abs(Math.sin(i * 2.9)); g.color(0.150 * k, 0.105 * k, 0.065 * k, 0.6); g.box('misc', [x - 0.2625 + i * 0.175, y, z], [0.171, 0.024, 0.70], { bevel: 0.003, vl: true, skip: '+y', seg: 3 }); }
    g.color(0.27, 0.225, 0.155, 0.7); for (const s of [-1, 1]) { g.box('misc', [x + s * 0.375, CEIL - 0.018, z], [0.05, 0.036, 0.80], { bevel: 0.004, vl: true, skip: '+y', seg: 3 }); g.box('misc', [x, CEIL - 0.018, z + s * 0.375], [0.70, 0.036, 0.05], { bevel: 0.004, vl: true, skip: '+y', seg: 3 }); }
    g.color(0.055, 0.050, 0.045, 0.9); for (const s of [-1, 1]) g.box('misc', [x + 0.03, y - 0.015, z + s * 0.21], [0.62, 0.006, 0.038], { bevel: 0.002, vl: true, skip: '+y', seg: 3 }); const p = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * PI; p.push([x - 0.25, y - 0.052 + Math.cos(a) * 0.030, z + Math.sin(a) * 0.030]); } g.sweep('misc', p, circle(0.0042, 7), { caps: false, up: EX }); g.box('misc', [x - 0.25, y - 0.017, z], [0.022, 0.012, 0.022], { bevel: 0.003, vl: true, skip: '+y' }); } g.color(0.05, 0.055, 0.05, 0.8); for (const s of [-1, 1]) g.sweep('misc', [[X - 0.10, 0.35, 0.66 + s * 0.19], [X - 0.10, CEIL, 0.66 + s * 0.19]], sq(0.03, 0.010), { sub: 5 }); for (let i = 0; i < 8; i++) g.sweep('misc', [[X - 0.10, 0.50 + i * 0.29, 0.4865], [X - 0.10, 0.50 + i * 0.29, 0.8335]], circle(0.010, 7), { caps: false, sub: 5 }); for (const y of [0.45, 2.3]) for (const s of [-1, 1]) g.box('misc', [X - 0.05, y, 0.66 + s * 0.19], [0.10, 0.028, 0.008], { vl: true }); g.white();
  F.at(g, [X, 0, 0], -PI / 2, () => F.decal(g, 'rutubet', 1.1, 2.15, { lm: true, s: 0.9 })); F.at(g, [-X, 0, 0], PI / 2, () => F.decal(g, 'rutubet', -2.6, 1.9, { lm: true, s: 1.2 })); F.at(g, [0, 0, D.ZD], PI, () => F.decal(g, 'rutubet', 0.5, 2.0, { lm: true, s: 1.3 }));
  F.pot(g, -1.33, 0.24, 0.13, 0.20); g.color(0.10, 0.075, 0.04, 0.3); for (const [a, b, c] of [[0.05, 0.42, 0.04], [-0.07, 0.36, 0.02], [0.02, 0.50, -0.05]]) g.sweep('misc', [[-1.33, 0.18, 0.24], [-1.33 + a * 0.5, 0.33, 0.24 + c * 0.4], [-1.33 + a, b, 0.24 + c]], circle(0.0035, 5), {}); g.white();
}

// ---------------------------------------------------------------- son sahne: cuma günü, kapının önü
// Bütün apartman içeride. Ayakkabıların burnu dışarı dönük: misafir çıkarken kolay giysin diye çevrilmiş.
const KARA = [0.011, 0.010, 0.010], TABA = [0.105, 0.046, 0.016], BORDO = [0.060, 0.010, 0.012], KAHVE = [0.045, 0.021, 0.011], MAVI = [0.030, 0.055, 0.17], SARI = [0.40, 0.23, 0.025];
export const GUESTS = [ // ad, x, z, sapma, renk — kapının solu, sağı, parmaklık boyu
  ['shoe_man', -0.66, 0.24, 0.05], ['shoe_lady', -0.95, 0.25, -0.06, KAHVE], ['shoe_man', -1.24, 0.27, 0.10, KARA], ['boot_kid', -0.70, 0.62, -0.25], ['slipper', -1.02, 0.64, 0.08], ['boot_kid', -1.33, 0.66, 0.35, MAVI],
  ['shoe_man', 0.66, 0.24, -0.04, TABA], ['slipper', 0.95, 0.26, 0.07], ['shoe_lady', 1.22, 0.25, -0.10, BORDO], ['shoe_rubber', 0.72, 0.64, 0.05], ['boot_kid', 0.99, 0.62, 0.20, SARI], ['shoe_man', 1.27, 0.66, -0.07, KARA], ['shoe_lady', 0.80, 1.03, 0.12, KAHVE], ['shoe_man', 1.12, 1.05, -0.03],
];
export const STEPS_ = [['shoe_man', 1, 0.06, TABA], ['slipper', 2, -0.08], ['boot_kid', 3, 0.22]]; // son basamaklara taşanlar
export const GAP = [0.36, 0.60]; // Rıza Efendi'nin ayakkabısına kalan yer
export function guests(g) {
  for (const [n, x, z, a, dye] of GUESTS) F.shoes(g, n, x, z, { ry: PI + a, gap: n === 'boot_kid' ? 0.10 : 0.112, a: a * 0.4, b: -a * 0.3, off: a * 0.1, dye });
  for (const [n, k, a, dye] of STEPS_) { const z = Z0 - D.TREAD + (k - 0.5) * D.TREAD, y = -k * D.RISE; F.shoes(g, n, -1.33, z + 0.02, { ry: PI + a, dy: y, gap: 0.112, dye }); F.at(g, [-1.33, y, z + 0.03], 0, () => F.decal(g, 'golge', 0, 0, { s: 1, z: 0.003 }), 1, -PI / 2); }
}

// ---------------------------------------------------------------- dokuz numara
export const FLAT = { hx: 1.0, hz0: -0.25, hz1: -2.60, x: 2.6, z0: -2.72, z1: -7.0, h: CEIL, lamp: [0, 2.10, -4.6], chair: [1.22, 0, -5.45, -0.60], feet: [0.752, 0, -4.801], win: [[-1.25, 0.55], [1.25, 0.55]], wy: [0.85, 2.20] };
function paper(g, O, U, w, h, holes = []) { // desenli rulo boya + üstte beyaz kuşak
  const s = 2.36; g.white(); const R = holed(w, h, holes), cut = (a, b) => R.map(([x0, y0, x1, y1]) => [x0, Math.max(a, y0), x1, Math.min(b, y1)]).filter((q) => q[3] - q[1] > 1e-4).map(([x0, y0, x1, y1]) => [tas(x0, w), tas(y0, h), tas(x1, w), tas(y1, h)]);
  g.panel('roller', O, U, EY, w, h, cut(0, s), { uo: O[0] + O[2] }); g.gloss = 9; g.panel('ceil', O, U, EY, w, h, cut(s, h), {}); g.white();
}
export function flat9(g) {
  const A = FLAT, { hx, x, h, z0, z1 } = A, hl = A.hz0 - A.hz1, L = z0 - z1, dw = D.DOOR.w, dh = D.DOOR.h, ow = 1.0, oh = 2.12; g.white();
  // antre
  g.quad('parquet', [-hx, 0, A.hz0], [2 * hx, 0, 0], [0, 0, -hl]); g.panel('ceil', [-hx, h, A.hz1], EX, EZ, 2 * hx, hl, [[0, 0, 2 * hx, hl]]);
  paper(g, [hx, 0, A.hz0], nX, 2 * hx, h, [[hx - dw / 2, 0, hx + dw / 2, dh]]); paper(g, [-hx, 0, A.hz1], EX, 2 * hx, h, [[hx - ow / 2, 0, hx + ow / 2, oh]]); paper(g, [-hx, 0, A.hz0], nZ, hl, h); const sd = A.hz1 + 0.58; paper(g, [hx, 0, A.hz1], EZ, hl, h, [[sd - A.hz1 - dw / 2, 0, sd - A.hz1 + dw / 2, dh]]);
  g.quad('marble', [dw / 2, 0, A.hz0 - 0.001], [-dw, 0, 0], [0, 0.029, 0]); g.color(1.25, 1.2, 1.1, 0.9); roomDoorTrim(g, 0, A.hz0, -1); roomDoorTrim(g, 0, A.hz1, 1, ow, oh); roomDoorTrim(g, 0, z0, -1, ow, oh); g.quad('frame', [-ow / 2, 0, A.hz1], [0, 0, z0 - A.hz1], [0, oh, 0]); g.quad('frame', [ow / 2, 0, z0], [0, 0, A.hz1 - z0], [0, oh, 0]); g.quad('frame', [-ow / 2, oh, z0], [ow, 0, 0], [0, 0, A.hz1 - z0]); g.quad('parquet', [-ow / 2, 0, A.hz1 + BIN], [ow, 0, 0], [0, 0, z0 - A.hz1 - 2 * BIN]);
  F.at(g, [hx, 0, sd], -PI / 2, () => door(g, 0, { part: '', hinge: 1, style: 1 }));
  for (const [a, b, o] of [[[-hx, 0, A.hz0], [-hx, 0, A.hz1], EX], [[hx, 0, A.hz0], [hx, 0, sd + dw / 2 + 0.085], nX], [[-hx, 0, A.hz1], [-ow / 2 - 0.075, 0, A.hz1], EZ], [[ow / 2 + 0.075, 0, A.hz1], [hx, 0, A.hz1], EZ], [[-hx, 0, A.hz0], [-dw / 2 - 0.075, 0, A.hz0], nZ], [[dw / 2 + 0.075, 0, A.hz0], [hx, 0, A.hz0], nZ]]) skirtRun(g, a, b, o, 'frame');
  F.at(g, [-hx, 1.52, -1.55], PI / 2, () => F.coveredMirror(g, 0.56, 0.86, 4)); F.at(g, [hx - 0.17, 0, -0.95], PI / 2, () => F.table(g, 0.62, 0.30, 0.76)); F.phone(g, hx - 0.18, 0.76, -0.98, -PI / 2); F.at(g, [hx - 0.17, 0.762, -0.755], -PI / 2, () => F.decal(g, 'hat', 0, 0, { n: 2, z: 0.001, mat: 'sign' }), 1, -PI / 2, 0.12); F.at(g, [-hx, 1.66, -0.68], PI / 2, () => F.hooks(g)); g.color(0.17, 0.075, 0.03, 1.2); g.sweep('misc', rounded([[-0.93, 0.01, -2.35], [-0.965, 0.80, -2.42], [-0.965, 0.86, -2.40], [-0.955, 0.84, -2.31], [-0.95, 0.79, -2.30]], 0.035, 5), circle(0.0105, 9), {}); g.white();
  // oda
  g.quad('parquet', [-x, 0, z0], [2 * x, 0, 0], [0, 0, -L], { uo: 0.4, vo: 0.1 }); g.panel('ceil', [-x, h, z1], EX, EZ, 2 * x, L, [[0, 0, 2 * x, L]], { uo: 0.9 });
  paper(g, [x, 0, z0], nX, 2 * x, h, [[x - ow / 2, 0, x + ow / 2, oh]]); paper(g, [-x, 0, z1], EX, 2 * x, h, A.win.map(([c, w]) => [c - w + x, A.wy[0], c + w + x, A.wy[1]])); paper(g, [-x, 0, z0], nZ, L, h); paper(g, [x, 0, z1], EZ, L, h);
  for (const [a, b, o] of [[[-x, 0, z0], [-x, 0, z1], EX], [[x, 0, z0], [x, 0, z1], nX], [[-x, 0, z1], [x, 0, z1], EZ], [[-x, 0, z0], [-ow / 2 - 0.075, 0, z0], nZ], [[ow / 2 + 0.075, 0, z0], [x, 0, z0], nZ]]) skirtRun(g, a, b, o, 'frame');
  for (const [c, w] of A.win) { const [a, b] = A.wy, e = 0.20, W = 2 * w, H = b - a; g.gloss = 9; g.quad('ceil', [c - w, a, z1], [0, 0, -e], [0, H, 0]); g.quad('ceil', [c + w, a, z1 - e], [0, 0, e], [0, H, 0]); g.quad('ceil', [c - w, b, z1 - e], [W, 0, 0], [0, 0, e]); g.white(); g.box('marble', [c, a - 0.014, z1 - e / 2 + 0.03], [W + 0.08, 0.028, e + 0.06], { bevel: 0.005, skip: '-y' });
    g.color(0.52, 0.50, 0.44, 0.8); const zz = z1 - e + 0.03; for (const [p, s] of [[[c, a + 0.03], [W, 0.06]], [[c, b - 0.03], [W, 0.06]], [[c - w + 0.03, (a + b) / 2], [0.06, H]], [[c + w - 0.03, (a + b) / 2], [0.06, H]], [[c, (a + b) / 2], [0.085, H]], [[c, a + H * 0.70], [W, 0.045]]]) g.box('misc', [p[0], p[1], zz], [s[0], s[1], 0.045], { bevel: 0.005, vl: true, seg: 4 });
    g.color(0.40, 0.30, 0.13, 1.2); g.sweep('misc', [[c - w - 0.18, 2.42, z1 + 0.11], [c + w + 0.18, 2.42, z1 + 0.11]], circle(0.011, 9), {}); g.white(); F.curtain(g, c - w - 0.14, c + w + 0.14, 0.10, 2.41, z1 + 0.11, c > 0 ? 5 : 8); }
  g.quad('sky', [-4.6, -1.2, -9.4], [9.2, 0, 0], [0, 4.6, 0], { vl: true, uv: [0, 1, 1, 0] });
  F.mat(g, 'kilim', 0.10, -4.62, 1.75, 2.70, PI / 2 + 0.03, 0.010);
  F.prop(g, 'sheet_sofa', [-2.10, 0, -4.55], PI / 2 - 0.02, { mat: 'cloth' }); F.prop(g, 'sheet_table', [-1.62, 0, -6.10], 0.3, { mat: 'cloth' }); F.prop(g, 'sheet_stand', [2.14, 0, -6.42], 2.4, { mat: 'cloth' });
  F.at(g, [A.chair[0], 0, A.chair[2]], A.chair[3], () => { g.part = 'ortu'; g.parts.set('ortu', { pivot: [0, 0, 0], hinge: 1, own: true, xf: g.top }); if (PROPS.sheet_chair) g.mesh('cloth', PROPS.sheet_chair); g.part = ''; });
  F.at(g, [0.42, 0.204, -4.30], 0.75, () => { g.part = 'sandalye'; g.parts.set('sandalye', { pivot: [0, 0, 0], hinge: 1, xf: g.top }); F.chair(g); g.part = ''; }, 1, 0, PI / 2);
  F.hangingWire(g, A.lamp[0], A.lamp[2], A.lamp[1] + 0.085, h); F.shards(g, 0.02, -4.52, 21); F.at(g, [x, 1.78, -4.15], -PI / 2, () => F.clock(g));
  F.at(g, [-x, 1.78, -4.55], PI / 2, () => { F.at(g, [-0.38, 0, 0], 0, () => F.coveredMirror(g, 0.34, 0.44, 9)); F.at(g, [0.30, 0.04, 0], 0, () => F.coveredMirror(g, 0.42, 0.34, 12)); });
}
