// Ses dosyaları: ad -> [dosya sayısı, temel şiddet, atlanan giriş (sn)]. Birden çok dosya varsa sırayla karışık çalınır.
// Dosyalar tam ölçekte; şiddetler kulaktaki hedefe göre: ortam ~ -42 dB, söz ~ -25 dB, kapıcı zili ~ -12 dB.
export const BANK = {
  // merdiven otomatiği ve ziller
  switch: [1, 0.15], relay: [1, 0.20], push: [1, 0.07], dbell: [1, 0.22], dbell2: [1, 0.15], dbell3: [1, 0.18], kbell: [1, 0.27], flap: [3, 0.11],
  // kapılar
  door_open: [1, 0.13], door_close: [1, 0.177], latch: [1, 0.13], creak: [1, 0.075], locked: [1, 0.14], kilit: [1, 0.13],
  // oda ve giriş
  stool: [1, 0.09], lid: [1, 0.13], lid_close: [1, 0.178], bag: [1, 0.08], bag_drop: [1, 0.152], glass: [1, 0.09, 0.150], screw: [3, 0.06], filament: [1, 0.05], write: [3, 0.045], paper: [2, 0.06], match: [1, 0.10], snap: [1, 0.20], pop: [1, 0.28], hum: [1, 0.09], pen: [1, 0.085],
  // dokuz numara
  cloth: [2, 0.07], chair: [1, 0.15], chair_set: [1, 0.13], armchair: [1, 0.14], shoe: [1, 0.11], breath: [2, 0.085], exhale: [1, 0.085], gasp: [1, 0.055],
  // ayaklar
  heel: [5, 0.231], heel2: [4, 0.18, 0.062], ring: [5, 0.16], bare: [5, 0.132], stone: [6, 0.119], wood: [4, 0.112], rug: [3, 0.127], steps_in: [1, 0.10],
  // kapı arkası: apartmanın hayatı, cuma günü
  spoon: [4, 0.085], dishes: [3, 0.10], run: [2, 0.19], pipe: [2, 0.085], drip: [3, 0.05], tv_off: [1, 0.11],
  // gerilim
  swell: [1, 0.17],
};
// sürekli sesler: [döngü başı, döngü sonu] saniye
export const LOOPS = { wind: [1, 17], tone: [1, 13], stove: [1, 15], ticks: [1, 5], neon: [1, 5], hiss: [1, 7], drone: [1, 21], whistle: [1, 17], tv: [1, 12], crowd: [1, 17], day: [1, 33] };
// müzik: bir kez çalınır ya da döner
export const MUSIC = { theme: 0.22, radio: 0.19, climb: 0.18, dawn: 0.44, esik: 0.40 };
export const MLOOP = { theme: [1, 67], climb: [1, 84.2], radio: [1, 48.16] };
export const IRS = ['ir_stair', 'ir_room', 'ir_flat'];
// ses betimleme (Ayarlar → Ses betimleme): oyunu anlamak için duyulması gerekenler
export const CC = { heel: 'topuk sesi', ring: 'yüzük demire değiyor', bare: 'çıplak ayak sesi', kbell: 'kapıcı zili', flap: 'tabloda numara düştü', relay: 'otomatik söndü', steps_in: 'kapının ardında ayak sesi', dbell: 'kapı zili', dbell2: 'kapı zili', dbell3: 'kapı zili', breath: 'soluk', exhale: 'uzun bir soluk', creak: 'kapı gıcırtısı', snap: 'ince bir çıtırtı', pop: 'ampul patladı', filament: 'ampulün teli', cloth: 'kumaş hışırtısı', armchair: 'koltuğun yayları', hum: 'elektrik uğultusu', run: 'koşan çocuk', dishes: 'tabak sesi', spoon: 'çay kaşığı', pipe: 'borudan geçen su', kilit: 'kapı iki kez kilitlendi', tv_off: 'televizyon kapandı' };
// elde hissedilenler (oyun kolu, telefon): [şiddet, ms]; konumu olan seste uzaklıkla azalır
export const FEEL = { switch: [0.28, 16], push: [0.18, 12], relay: [0.5, 42], kbell: [0.42, 620], heel: [0.85, 34], heel2: [0.55, 26], ring: [0.22, 14], door_close: [0.45, 55], chair_set: [0.4, 45], lid_close: [0.5, 60], screw: [0.14, 26], pop: [0.7, 80], gasp: [0.9, 160], shoe: [0.3, 30], match: [0.2, 20], snap: [0.35, 18] };
