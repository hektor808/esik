// Otomatik çözünürlük: kare süresine bakar, çizim ölçeğini ayarlar. Yalnız hesap; tarayıcı gerektirmez (tools/test/olcek.mjs).
// Üç tuzağı ayırır: 60 Hz ekranda hızlı kart da 16,7 ms gösterir, o yüzden ara sıra yukarıyı dener; pil tasarrufunda kare hızı
// 30'a kilitlenir, küçültmek işe yaramaz; gecikme işlemcidense çözünürlüğü bozmanın anlamı yoktur.
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
export class Scaler {
  constructor(lo = 0.5, start = 1) { this.lo = lo; this.s = start; this.ceil = 1; this.T = 1 / 60; this.buf = []; this.sum = 0; this.age = 0; this.skip = 0; this.from = null; this.fails = 0; }
  // dt: saniye. Dönüş: yeni ölçek ya da null
  push(dt) {
    if (dt > 0.4) { this.buf.length = 0; this.sum = 0; return null; } if (this.skip > 0) { this.skip--; return null; } // değişiklikten sonraki ilk kareler sayılmaz
    this.buf.push(dt); this.sum += dt; this.age += dt; if (this.sum < 0.9 || this.buf.length < 24) return null; const a = mid(this.buf); this.buf.length = 0; this.sum = 0; const F = this.from;
    if (F) { // son değişikliğin sonucu
      this.from = null;
      if (F.s > this.s) { // küçültmüştük: süre hiç kıpırdamadıysa darboğaz pikselde değil
        if (a > F.a * 0.94 && a > this.T * 1.2) { if (++this.fails >= 2) { this.T = Math.min(0.05, a * 1.01); this.fails = 0; return this.set(F.top, null); } this.keep = F.top; } else this.fails = 0;
      } else if (a > this.T * 1.10) { this.ceil = F.s; this.wait = Math.min(240, Math.max(30, this.wait || 0) * 2); return this.set(F.s, null); } // büyütmek pahalıya geldi: geri dön, bir süre deneme
      else { this.ceil = Math.max(this.ceil, this.s); this.wait = 6; } // tuttu: yer açılmış, bir sonraki basamağı bekletme
    }
    const r = a / this.T; if (r > 1.10 && this.s > this.lo + 1e-3) return this.set(Math.max(this.lo, this.s * (r > 2 ? 0.76 : r > 1.35 ? 0.86 : 0.93)), a);
    if (r < 0.75) this.ceil = 1; // kart açıkça boşta (yüksek tazelemeli ekran)
    if (this.s < 1 - 1e-3 && r < 1.06) { const top = this.s < this.ceil - 1e-3 ? this.ceil : 1, need = r < 0.75 ? 1.5 : this.s < this.ceil - 1e-3 ? 5 : this.wait || 30; if (this.age > need) return this.set(Math.min(top, this.s * 1.12), a); }
    return null;
  }
  set(s, a) { const top = this.from?.top ?? (this.fails ? this.keep : this.s); if (Math.abs(s - this.s) < 1e-4) return null; this.from = a === null ? null : { s: this.s, a, top: s < this.s ? Math.max(top, this.s) : this.s }; this.s = s; this.age = 0; this.skip = 6; return s; }
}
