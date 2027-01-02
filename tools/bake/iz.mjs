// Geometrinin ışıkla ilgili parmak izi: ışık haritasındaki yerleşim ve köşe ışığının sırası. Pişen dosyaya yazılır, pismis.mjs karşılaştırır.
// Yüzeyin birkaç milimetre kayması izi değiştirmez; boyu değişip haritadaki yeri oynarsa değişir. Önce geo.pack(boyut) çağrılmış olmalı.
export const iz = (g) => {
  let h = 2166136261; const kat = (v) => { h = Math.imul(h ^ (v & 0xffff), 16777619); h = Math.imul(h ^ (v >> 16 & 0xffff), 16777619); };
  kat(g.cid.length); for (let i = 0; i < g.cid.length; i++) if (g.cid[i] < 0) kat(-1); else { kat(Math.round(g.uv1[i * 2] * 8)); kat(Math.round(g.uv1[i * 2 + 1] * 8)); } return h >>> 0;
};
