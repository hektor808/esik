// Otomatik çözünürlüğün davranışı: node tools/test/olcek.mjs . Kart ve ekran modelleri üzerinde yakınsama, titreme ve tuzak sınaması
import { Scaler } from '../../game/src/engine/olcek.js';
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const P = { // ad: [ekran Hz, t → ölçek 1'de piksel ms'i, t → işlemci ms'i, sınır fps, beklenen: son ölçek aralığı, en çok değişiklik]
  'güçlü kart, 60 Hz': [60, () => 6, () => 2, 999, [1, 1], 0], 'güçlü kart, 144 Hz': [144, () => 4, () => 1, 999, [1, 1], 0], 'zayıf kart (25 fps)': [60, () => 38, () => 2, 999, [0.5, 0.72], 12], 'orta kart (50 fps)': [60, () => 18, () => 2, 999, [0.78, 0.98], 12],
  'pil tasarrufu 30 kare': [60, () => 5, () => 2, 30, [1, 1], 6], 'işlemci darboğazı 25 ms': [60, () => 4, () => 21, 999, [1, 1], 6], 'bir anlık yük (10 sn)': [60, (t) => (t > 20 && t < 30 ? 34 : 7), () => 2, 999, [0.97, 1], 14],
  'ağır bölüm sonra hafif': [60, (t) => (t > 30 && t < 150 ? 26 : 9), () => 2, 999, [0.95, 1], 20], 'çok zayıf kart (9 fps)': [60, () => 110, () => 3, 999, [0.5, 0.5], 8], '120 Hz telefon, sıcakta yavaşlar': [120, (t) => (t > 60 ? 15 : 6), () => 2, 999, [0.8, 1], 14],
}; let kotu = 0;
for (const [ad, [hz, gpu, cpu, cap, [a, b], n]] of Object.entries(P)) {
  const S = new Scaler(0.5, 1); let t = 0, deg = 0, son = 0, mn = 1, kotuKare = 0, kare = 0, iz = []; while (t < 300) { const ms = Math.max(1000 / hz, 1000 / cap, gpu(t) * S.s * S.s + 0.6, cpu(t)) * (1 + 0.05 * (rnd() - 0.5)) + (rnd() < 0.01 ? 9 : 0); t += ms / 1000; kare++; if (t > 40 && ms > 1000 / Math.min(60, cap) * 1.25) kotuKare++; const r = S.push(ms / 1000); if (r !== null) { deg++; son = t; iz.push(r.toFixed(2)); } mn = Math.min(mn, S.s); }
  const ok = S.s >= a - 0.005 && S.s <= b + 0.005 && deg <= n; if (!ok) kotu++; console.log((ok ? 'tamam ' : 'SORUN ') + ad.padEnd(34), 'son', S.s.toFixed(2), 'en az', mn.toFixed(2), 'değişiklik', deg, 'sonuncusu', son.toFixed(0) + '. sn', '40. sn sonrası yavaş kare %' + (100 * kotuKare / kare).toFixed(1), iz.slice(0, 16).join(' '));
}
process.exit(kotu ? 1 : 0);
