// Merdiven kovasının ölçüleri (metre). x: sağ, y: yukarı, z: kapı duvarından pencereye.
export const X = 1.55;          // yarı genişlik
export const G = 0.27;          // merdiven boşluğunun yarısı
export const Z0 = 1.70;         // ana sahanlık derinliği
export const RISE = 0.16, TREAD = 0.29, STEPS = 9;
export const Z1 = Z0 + TREAD * (STEPS - 1); // 4.02
export const ZD = 5.40;         // pencere duvarı
export const H = RISE * STEPS * 2;          // 2.88 kat yüksekliği
export const HH = H / 2;
export const SLAB = 0.16;
export const CEIL = H - SLAB;   // 2.72
export const SLOPE = RISE / TREAD;
export const ZA = 1.56, ZB = ZA + HH / SLOPE; // rampa başlangıç/bitiş (4.17)
export const PAINT = 1.46;      // yağlı boya çizgisi

export const LAMP_A = [0, CEIL - 0.17, 0.86];          // ana sahanlık lambası
export const LAMP_B = [0, HH + CEIL - 0.17, 4.70];     // ara sahanlık lambası
export const LAMP_R = 0.085;

export const SWITCH = [0, 1.14, 0.03];                 // düğme (kapı duvarında, ortada)
export const SWITCHES = { T: { p: [0, 1.14, 0.03], ry: 0 }, G: { p: [X - 0.03, 1.14, 0.38], ry: -Math.PI / 2 }, R: { p: [1.02, 1.14, 0.03], ry: 0 } };
export const WIN = { x: 0.665, y0: HH + 0.52, y1: HH + 0.52 + 1.71, nx: 7, ny: 9 };

const c01 = (t) => Math.min(1, Math.max(0, t));
export const rampUp = (z) => HH * c01((z - ZA) / (ZB - ZA));     // x>0: n. kattan ara sahanlığa çıkış
export const rampDown = (z) => -HH * c01((z - ZA) / (ZB - ZA));  // x<0: ara sahanlıktan n. kata geliş

export const FLOORS = { B: -1, G: 0, T1: 1, T2: 2, T3: 3, T4: 4, R: 5 };
export const DOOR = { x: 0.88, w: 0.90, h: 2.06, frame: 0.085, depth: 0.055 };
