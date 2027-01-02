// Yakından bakılabilen şeyler. Hepsi isteğe bağlı: hikâyeyi bilmeyen de oynar, bakan daha çok şey öğrenir.
// s: kat, p: yer (modül uzayı), n: yüzeyin dışı, w: [en, boy] metre, yaw: yatay yüzeyde okuma yönü, t(bölüm): düşünce
import * as D from '../world/dims.js';
import { FLAT } from '../world/rooms.js';

const X = D.X, L = [1, 0, 0], R = [-1, 0, 0], F = [0, 0, 1], B = [0, 0, -1], U = [0, 1, 0], DESK = -Math.PI / 2;
export const BAK = [
  // giriş: pano ve mektup kutuları
  { s: 0, p: [-X + 0.022, 1.64, -1.35], n: L, w: [0.26, 0.33], label: 'Oku', t: (c) => [c < 3 ? 'Yarın kırkı var.' : 'Bugün kırkı var.'] },
  { s: 0, p: [-X + 0.022, 1.68, -1.035], n: L, w: [0.26, 0.35], label: 'Oku', t: (c) => (c < 3 ? ['Albay kibriti koyanı arıyor.', 'Benim.'] : ['Yirmi beş saniye yazıyor.', 'Sayıyorum, tutmuyor.']) },
  { s: 0, p: [-X + 0.022, 1.69, -1.66], n: L, w: [0.24, 0.32], label: 'Oku', t: () => ['Adının üstünü çizmişler.'] },
  { s: 0, p: [-X + 0.10, 1.25, -3.43], n: L, w: [0.46, 0.34], label: 'Bak', t: () => ['Dokuz numaraya hâlâ mektup geliyor.'] },
  // katlar
  { s: 1, p: [X - 0.003, 1.52, 0.62], n: R, w: [0.24, 0.32], label: 'Oku', t: (c) => (c < 3 ? [] : ['Yirmi beş saniye yazıyor.', 'Sayıyorum, tutmuyor.']) },
  { s: 3, p: [-0.87, 1.21, -0.034], n: F, w: [0.34, 0.26], label: 'Oku', t: () => ['Soran olmadı.'] },
  { s: 5, p: [0.665, 1.475, 0.005], n: F, w: [0.17, 0.09], label: 'Oku', t: () => ['Sökmeye elim varmadı.'] },
  // kapıcı odası
  { s: -1, p: [0.18, 1.62, -0.254], n: B, w: [0.17, 0.23], label: 'Oku', t: (c) => (c < 3 ? ['Kırk gün olmuş.'] : ['Yaprağı koparmadım.']) },
  { s: -1, p: [1.60, 0.744, -2.04], n: U, yaw: DESK, w: [0.38, 0.28], label: 'Oku', t: () => ['Yaşlıları yoklayın diyor.'] },
  { s: -1, p: [1.13, 1.26, -0.36], n: B, w: [0.60, 0.95], stay: 1, label: 'Bak', t: (c) => (c < 3 ? ['Düğmelerini Feride Hanım dikti.'] : c < 4 ? ['O gece giymiştim.', 'Sonra geri astım.'] : ['Biri duruyor sandım.']) },
  { s: -1, p: [0.76, 1.635, -0.325], n: B, w: [0.20, 0.17], label: 'Bak', t: () => ['Sekiz dairenin anahtarı bende.', 'Dokuzunkini istemek aklıma gelmedi.'] },
  // dokuz numara
  { s: 5, in: 1, p: [0.83, 0.764, -0.755], n: U, yaw: DESK, w: [0.20, 0.15], label: 'Oku', t: () => ['Telefonu kesikmiş.', 'Zilden başka bir şeyi yokmuş.'] },
  { s: 5, in: 1, p: [-0.97, 1.52, -1.55], n: L, w: [0.60, 0.90], stay: 1, label: 'Bak', t: () => ['Ölü evinde ayna örtülür.'] },
  { s: 5, in: 1, p: [FLAT.x - 0.03, 1.78, -4.15], n: R, w: [0.27, 0.27], stay: 1, label: 'Bak', t: () => ['Üçü on geçe durmuş.'] },
  { s: 5, in: 1, p: [0.10, 0.02, -4.62], n: U, w: [0.9, 0.9], stay: 1, label: 'Bak', t: () => ['Ampulün kırıkları.', 'Süpüren olmamış.'] },
];
