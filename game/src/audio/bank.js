// Ses dosyaları: ad -> [dosya sayısı, temel şiddet]. Birden çok dosya varsa sırayla karışık çalınır.
// Dosyalar tam ölçekte; şiddetler kulaktaki hedefe göre: ortam ~ -42 dB, söz ~ -25 dB, kapıcı zili ~ -12 dB.
export const BANK = {
  // merdiven otomatiği ve ziller
  switch: [1, 0.15], relay: [1, 0.20], push: [1, 0.07], dbell: [1, 0.22], dbell2: [1, 0.15], dbell3: [1, 0.18], kbell: [1, 0.27], flap: [3, 0.11],
  // kapılar
  door_open: [1, 0.13], door_close: [1, 0.17], latch: [1, 0.13], creak: [1, 0.075], locked: [1, 0.14],
  // oda ve giriş
  stool: [1, 0.09], lid: [1, 0.13], lid_close: [1, 0.17], bag: [1, 0.08], bag_drop: [1, 0.14], glass: [1, 0.09], screw: [3, 0.06], filament: [1, 0.05], write: [3, 0.05], pop: [1, 0.28], hum: [1, 0.09], pen: [1, 0.085],
  // dokuz numara
  cloth: [2, 0.07], chair: [1, 0.15], chair_set: [1, 0.13], armchair: [1, 0.14], shoe: [1, 0.09], breath: [2, 0.085], exhale: [1, 0.085], gasp: [1, 0.055],
  // ayaklar
  heel: [5, 0.22], heel2: [4, 0.17], ring: [5, 0.16], bare: [5, 0.12], stone: [6, 0.105], wood: [4, 0.10], rug: [3, 0.11], steps_in: [1, 0.09],
  // gerilim
  swell: [1, 0.17],
};
// sürekli sesler: [döngü başı, döngü sonu] saniye
export const LOOPS = { wind: [1, 17], tone: [1, 13], stove: [1, 15], ticks: [1, 5], neon: [1, 5], hiss: [1, 7], drone: [1, 21], whistle: [1, 17] };
// müzik: bir kez çalınır ya da döner
export const MUSIC = { theme: 0.22, radio: 0.19, climb: 0.18, dawn: 0.44 };
export const MLOOP = { theme: [1, 67], climb: [1, 84.2], radio: [1, 48.16] };
export const IRS = ['ir_stair', 'ir_room', 'ir_flat'];
