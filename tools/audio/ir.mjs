// Mekân geometrisini akustik izleyiciye ver: node ir.mjs stair|room|flat çıktı.bin
import fs from 'node:fs';
import { build, load, ORDER, SLOT } from '../../game/src/world/modules.js';
import { matOf } from '../../game/src/world/mats.js';
import * as D from '../../game/src/world/dims.js';
await load((f) => JSON.parse(fs.readFileSync(new URL('../../game/assets/' + f, import.meta.url))));
const [what, out] = process.argv.slice(2); const mods = what === 'stair' ? ORDER.map((n) => [n, SLOT[n]]) : what === 'room' ? [['K', 0]] : [['N9', 0]];
// 0 taş, 1 sıva, 2 ahşap, 3 cam, 4 demir, 5 kumaş, 6 boşluk/eşya
const CL = { floor: 0, step: 0, marble: 0, skirt: 0, wall: 1, ceil: 1, side: 1, roller: 1, brick: 3, wood: 2, frame: 2, parquet: 2, frost: 3, iron: 4, rail: 4, metal: 4, cloth: 5, rug: 5, tulle: 5, void: 2, misc: 6, leaf: 5, globe: 3 };
const P = [], T = []; let base = 0;
for (const [n, s] of mods) { const g = build(n).geo; for (let i = 0; i < g.pos.length; i += 3) P.push(g.pos[i], g.pos[i + 1] + s * D.H, g.pos[i + 2]); for (const [k, ix] of g.groups) { const c = CL[matOf(k)]; if (c === undefined) continue; for (let i = 0; i < ix.length; i += 3) T.push(ix[i] + base, ix[i + 1] + base, ix[i + 2] + base, c); } base += g.pos.length / 3; }
const box = (x0, x1, y0, y1, z, c) => { const b = P.length / 3; P.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); T.push(b, b + 1, b + 2, c, b, b + 2, b + 3, c); }; if (what === 'room') box(-1.4, -0.4, 0, 2.1, -0.24, 2); if (what === 'flat') box(-0.6, 0.6, 0, 2.2, -0.22, 2);
const fd = fs.openSync(out, 'w'), w = (a) => fs.writeSync(fd, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); w(new Int32Array([P.length / 3, T.length / 4])); w(new Float32Array(P)); w(new Int32Array(T)); fs.closeSync(fd); console.log(what, T.length / 4, 'üçgen');
