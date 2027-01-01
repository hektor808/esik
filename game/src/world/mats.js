// Malzemelerin ışık pişirmedeki ortalama yansıtıcılığı (doğrusal) ve davranışı.
// bake: 1 = lightmap, 2 = köşe başına, 0 = pişirilmez · occ: ışığı keser mi
export const MATS = {
  wall:   { alb: [0.72, 0.67, 0.56], paint: [0.27, 0.37, 0.295], type: 1, occ: 1, bake: 1 },
  ceil:   { alb: [0.74, 0.69, 0.59], occ: 1, bake: 1 },
  side:   { alb: [0.68, 0.63, 0.53], occ: 1, bake: 1 },
  floor:  { alb: [0.47, 0.44, 0.38], occ: 1, bake: 1 },
  step:   { alb: [0.43, 0.40, 0.34], occ: 1, bake: 1 },
  skirt:  { alb: [0.17, 0.155, 0.135], occ: 1, bake: 1 },
  marble: { alb: [0.68, 0.66, 0.60], occ: 1, bake: 1 },
  wood:   { alb: [0.13, 0.058, 0.030], occ: 1, bake: 1 },
  frame:  { alb: [0.15, 0.068, 0.036], occ: 1, bake: 1 },
  iron:   { alb: [0.045, 0.055, 0.050], occ: 1, bake: 2 },
  rail:   { alb: [0.14, 0.038, 0.026], occ: 1, bake: 2 },
  metal:  { alb: [0.50, 0.37, 0.18], occ: 1, bake: 2 },
  misc:   { alb: [1, 1, 1], occ: 1, bake: 2 },
  tile:   { alb: [1, 1, 1], occ: 1, bake: 1 },   // köşe renkli düz yüzeyler (lightmap'li)
  brick:  { alb: [0.40, 0.44, 0.45], occ: 1, bake: 1 },
  cloth:  { alb: [0.62, 0.60, 0.55], occ: 1, bake: 2 },
  decal:  { alb: [0.60, 0.57, 0.50], occ: 0, bake: 1 },
  parquet:{ alb: [0.25, 0.135, 0.065], occ: 1, bake: 1 },
  roller: { alb: [0.40, 0.29, 0.21], occ: 1, bake: 1 },
  rug:    { alb: [0.16, 0.09, 0.055], occ: 1, bake: 1 },
  sign:   { alb: [0.55, 0.50, 0.40], occ: 0, bake: 2 },   // opak kâğıt/kart
  dial:   { alb: [0.55, 0.45, 0.25], occ: 0, bake: 2 },
  leaf:   { alb: [1, 1, 1], occ: 1, bake: 2 },
  tulle:  { alb: [0.5, 0.5, 0.5], occ: 0, bake: 2 },
  frost:  { alb: [0, 0, 0], occ: 0, bake: 0 },
  sky:    { alb: [0, 0, 0], occ: 0, bake: 0 },
  globe:  { alb: [0, 0, 0], occ: 0, bake: 0 },
  neon:   { alb: [0, 0, 0], occ: 0, bake: 0 },
  glow:   { alb: [0, 0, 0], occ: 0, bake: 0 },
  glass:  { alb: [0, 0, 0], occ: 0, bake: 0 },
  void:   { alb: [0, 0, 0], occ: 1, bake: 0 },
};
export const matOf = (key) => key.split('@')[0];
