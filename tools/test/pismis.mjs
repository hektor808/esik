// Pişmiş ışık geometriyle uyuşuyor mu? node tools/test/pismis.mjs [lm klasörü]
// Geometri değişip modül yeniden pişirilmezse köşe sayısı ya da parmak izi (ışık haritasındaki yerleşim) tutmaz; bir geçiş atlanırsa o ışığın kanalı boş kalır.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
import { build, load, probes } from '../../game/src/world/modules.js'; import { unpack } from '../../game/src/world/paket.js'; import { iz } from '../bake/iz.mjs';
const A = fileURLToPath(new URL('../../game/assets/', import.meta.url)), LM = process.argv[2] ? path.resolve(process.argv[2]) : A + 'lm'; await load((f) => fs.readFileSync(A + f));
// kanallar: A, B, üst A, alt B, alt A (bodrumda odadan taşan ışık), pencere. Her modülde dolu olması gerekenler:
const DOLU = { B: [0, 1, 2, 4, 5], G: [0, 1, 2, 4, 5], T1: [0, 1, 2, 3, 4, 5], T2: [0, 1, 2, 3, 4, 5], T3: [0, 1, 2, 3, 4, 5], T4: [0, 1, 2, 3, 4, 5], R: [0, 3, 4, 5], K: [0, 1, 5], N9: [0, 1, 5], SON: [0, 1, 5], T4S: [1, 5] }, ORT = { B: [4, 12] }; let kotu = 0; // ORT: kanalın köşe ortalaması en az bu kadar (açık kapıdan taşan ışık)
for (const n in DOLU) {
  const j = await unpack(fs.readFileSync(path.join(LM, n + '.bin'))), v = j.vl, geo = build(n).geo, need = geo.cid.filter((c) => c < 0).length + probes(n).length * 6, mx = Array(9).fill(0);
  for (let i = 0; i < v.length; i += 9) for (let c = 0; c < 9; c++) mx[c] = Math.max(mx[c], v[i + c]); const bos = DOLU[n].filter((c) => mx[c] < 20); if (ORT[n]) { const [c, en] = ORT[n]; let t = 0; for (let i = c; i < v.length; i += 9) t += v[i]; if (t / j.n < en) bos.push(c + ' sönük ' + (t / j.n).toFixed(1)); } geo.pack(j.size); const es = j.iz === iz(geo), ok = j.n === need && es && !bos.length; if (!ok) kotu++;
  console.log(n.padEnd(4), ok ? 'tamam' : 'YENİDEN PİŞİR', `köşe ${j.n}/${need}`, es ? 'yerleşim aynı' : j.iz ? 'YERLEŞİM DEĞİŞMİŞ' : 'parmak izi yok', 'kanal en çok', mx.slice(0, 6).join(' '), bos.length ? 'boş kanal: ' + bos.join() : '');
}
process.exit(kotu ? 1 : 0);
