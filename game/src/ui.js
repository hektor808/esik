// Yazı katmanı: başlık, düş altı yazılar, istemler, menüler.
const $ = (id) => document.getElementById(id), wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const KEY = 'esik.v1';
export const store = { get(d) { try { return { ...d, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...d }; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* gizli pencere */ } } };
export class UI {
  constructor() { this.subQ = []; this.el = $; this.timers = []; this.cur = null; this.t = 0; }
  progress(p, msg) { $('bar').style.width = Math.round(p * 100) + '%'; if (msg) $('loadmsg').textContent = msg; }
  on(id, v) { $(id).classList.toggle('on', !!v); }
  prompt(label, { hold = 0, key = 'E' } = {}) { const p = $('prompt'); if (this.pl !== label) { if (label) $('plabel').textContent = label; p.classList.toggle('on', !!label); $('dot').classList.toggle('hot', !!label); $('tuse').classList.toggle('hot', !!label); this.pl = label; } if (this.pk !== key) { $('keyt').textContent = key; this.pk = key; } const h = Math.round(hold * 100); if (this.ph !== h) { $('ring').style.strokeDashoffset = 125.7 * (1 - hold); this.ph = h; } }
  // alt yazılar: sırayla, oyun saatine bağlı
  say(text, { who = null, think = false, dur } = {}) { const d = dur ?? Math.max(2.1, 1.1 + text.length * 0.062); this.subQ.push({ text, who, think, d, t: 0 }); return d; }
  clearSubs() { this.subQ.length = 0; if (this.cur) { this.cur.el.remove(); this.cur = null; } $('subs').textContent = ''; }
  update(dt) {
    if (!this.cur && this.subQ.length) { const s = this.subQ.shift(), e = document.createElement('div'); e.className = s.think ? 'think' : 'voice'; if (s.who) { const w = document.createElement('small'); w.textContent = s.who; e.append(w); } e.append(s.text); $('subs').append(e); void e.offsetWidth; e.classList.add('on'); s.el = e; this.cur = s; }
    if (this.cur) { const s = this.cur; s.t += dt; if (s.t > s.d && !s.out) { s.out = true; s.el.classList.remove('on'); } if (s.t > s.d + 0.42) { s.el.remove(); this.cur = null; } }
    if (this.gt > 0) { this.gt -= dt; if (this.gt <= 0) $('goal').classList.remove('on'); }
  }
  goal(text, show = 6) { if (text !== undefined) { this.goalText = text; $('goal').textContent = text; $('pgoal').textContent = text; } if (!this.goalText) { $('goal').classList.remove('on'); return; } this.gt = show; $('goal').classList.add('on'); }
  card(text, cls = '', small) { const c = $('card'); if (text === null) { c.classList.remove('on'); return; } c.className = cls; c.textContent = text; if (small) { const s = document.createElement('small'); s.textContent = small; c.append(s); } void c.offsetWidth; c.classList.add('on'); }
  menu(id, items) { const n = $(id); n.textContent = ''; items.forEach(([t, f, main]) => { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'main'; b.onclick = (e) => { e.stopPropagation(); f(); }; n.append(b); }); }
  options(S, apply) {
    const L = $('olist'); L.textContent = '';
    const row = (name, node) => { const l = document.createElement('label'), s = document.createElement('span'); s.textContent = name; l.append(s, node); L.append(l); };
    const range = (k, a, b, st) => { const i = document.createElement('input'); i.type = 'range'; i.min = a; i.max = b; i.step = st; i.value = S[k]; i.oninput = () => { S[k] = +i.value; apply(k); }; return i; };
    const seg = (k, opts) => { const d = document.createElement('div'); d.className = 'seg'; const bs = opts.map(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', S[k] === v); b.onclick = (e) => { e.preventDefault(); S[k] = v; bs.forEach((x, i) => x.setAttribute('aria-pressed', opts[i][0] === v)); apply(k); }; d.append(b); return b; }); return d; };
    row('Ses', range('vol', 0, 1, 0.02)); row('Bakış hızı', range('sens', 0.3, 2.5, 0.05)); row('Parlaklık', range('bright', 0.6, 1.8, 0.02)); row('Görüntü', seg('quality', [['auto', 'Otomatik'], ['low', 'Düşük'], ['mid', 'Orta'], ['high', 'Yüksek']])); row('Alt yazı', seg('sub', [[0.85, 'Küçük'], [1, 'Orta'], [1.3, 'Büyük']])); row('Baş sallanması', seg('bob', [[1, 'Açık'], [0, 'Kapalı']])); row('Ters dikey bakış', seg('invert', [[false, 'Kapalı'], [true, 'Açık']]));
  }
  // başlıktaki noktasız I'nın üstüne gelmesi gereken yer (ekran pikseli)
  dotSpot() { const r = $('iglyph').getBoundingClientRect(), fs = parseFloat(getComputedStyle($('iglyph')).fontSize); return { x: r.left + fs * 0.134, top: r.top + r.height * 0.5 - fs * 0.365, fs }; } // I harfinin tepesi
  layoutTitle() { const h = $('title').querySelector('h1'), r = h.getBoundingClientRect(), fs = parseFloat(getComputedStyle(h).fontSize); $('title').querySelector('.sub').style.top = (r.top + fs * 1.13) + 'px'; }
  stick(s) { const e = $('stick'); if (!s) { e.classList.remove('on'); return; } e.classList.add('on'); e.style.left = s.x0 + 'px'; e.style.top = s.y0 + 'px'; const a = s.x - s.x0, b = s.y - s.y0, l = Math.hypot(a, b) || 1, k = Math.min(1, 46 / l); e.firstElementChild.style.transform = `translate(${a * k}px,${b * k}px)`; }
}
