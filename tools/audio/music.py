"""Müzik: tanbur, ney, kanun, keman; hepsi sentez. Perdeler Holder koması ile (oktav = 53 koma).
   Ana makam Sabâ: hem ağıdın hem sabahın makamı. kullanım: music.py <yankı wav> <çıktı klasörü> [ad ...]"""
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
SR = 44100; IR, OUT, ONLY = sys.argv[1], sys.argv[2], set(sys.argv[3:])
def T(d): return np.arange(int(d * SR)) / SR
def flt(x, k, f, o=2): return sosfilt(butter(o, f, k, fs=SR, output='sos'), x)
def slow(n, f, seed): r = np.random.default_rng(seed); k = int(n / SR * f) + 4; p = r.random(k); x = np.linspace(0, k - 3.01, n); i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u); return p[i] * (1 - u) + p[i + 1] * u
def hz(c, base): return base * 2 ** (c / 53)
class Mix:
    def __init__(s, d): s.n = int(d * SR); s.x = np.zeros((s.n, 2)); s.w = np.zeros((s.n, 2))
    def add(s, y, t, g=1., pan=0., wet=.3):
        i = int(t * SR); i0 = max(0, -i); i = max(0, i); m = min(len(y) - i0, s.n - i)
        if m <= 0: return
        y = y[i0:i0 + m]; L, Rr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); q = np.stack([y * L, y * Rr], 1) * g if y.ndim == 1 else y * g; s.x[i:i + m] += q; s.w[i:i + m] += q * wet
    def out(s, loop=None, rev=1.):
        ir, _ = sf.read(IR); ir = ir / np.sqrt((ir ** 2).sum(0).mean()); n = s.n + len(ir); w = np.stack([fftconvolve(s.w[:, k], ir[:, k]) for k in (0, 1)], 1)[:n]; y = np.zeros((n, 2)); y[:s.n] += s.x; y[:len(w)] += w * rev
        if loop: L = int(loop * SR); z = y[:L].copy(); tail = y[L:]; k = 0
        else: return y
        while len(tail): m = min(L, len(tail)); z[:m] += tail[:m]; tail = tail[m:]
        return z
# ---- telli: uzatılmış Karplus-Strong
def string(f, d, bright=.5, pos=.16, t60=6., seed=0, soft=0.):
    N = SR / f; s = .5 - .42 * bright; M = int(N - s); fr = N - s - M; c = np.convolve([1 - s, s], [1 - fr, fr]); g = 10 ** (-3 / (f * t60)); n = int(d * SR); r = np.random.default_rng(seed); L = int(N)
    e = r.uniform(-1, 1, L); e = lfilter([1 - .55 * (1 - bright)], [1, -.55 * (1 - bright)], e); tri = np.concatenate([np.linspace(0, 1, max(1, int(L * pos))), np.linspace(1, 0, L - max(1, int(L * pos)))]); e = .55 * e + .9 * (tri - tri.mean())
    x = np.zeros(n); x[:L] = e; p = max(1, int(N * pos)); q = np.zeros(n); q[p:] = x[:-p]; x = x - .9 * q
    if soft: x = flt(x, 'lowpass', soft, 1)
    a = np.zeros(M + 3); a[0] = 1; a[M:M + 3] -= g * c; return lfilter([1.], a, x)
def body(x, modes, mixd=.55): y = mixd * x; [None for _ in ()]; return y + sum(lfilter([g * (1 - np.exp(-np.pi * b / SR))], [1, -2 * np.exp(-np.pi * b / SR) * np.cos(2 * np.pi * f / SR), np.exp(-2 * np.pi * b / SR)], x) for f, b, g in modes)
def tanbur(f, d, v=1., seed=0):  # çift tel, yarım küre gövde, mızrap
    r = np.random.default_rng(seed + 999); y = sum(string(f * 2 ** (c / 1200), d, .50 + .30 * v, .11, 7.5 if f < 200 else 5.5, seed + k) for k, c in enumerate((-1.6, 1.9))); k = int(.006 * SR); y[:k] += r.standard_normal(k) * np.exp(-np.arange(k) / 40) * .35 * v; y = body(y, ((196, 60, 1.1), (392, 90, .9), (760, 160, .7), (1450, 260, .6), (2600, 500, .4))); y = flt(y, 'highpass', 55); return y / 6 * v * np.clip((d - T(d)[:len(y)]) / .08, 0, 1)
def kanun(f, d, v=1., seed=0): y = sum(string(f * 2 ** (c / 1200), d, .80, .09, 2.8, seed + k) for k, c in enumerate((-2.2, 0, 2.5))); y = body(y, ((240, 80, .6), (520, 120, .7), (1100, 240, .6), (2400, 500, .5)), .7); return y / 9 * v * np.clip((d - T(d)[:len(y)]) / .03, 0, 1)
# ---- üflemeli ve yaylı: tek sürekli perde eğrisi
def curve(notes, base, d, glide=.07, seed=0):  # notes: (t, süre, koma, şiddet)
    n = int(d * SR); p = np.full(n, np.nan); a = np.zeros(n); last = None
    for (t, du, c, v) in notes:
        i, j = int(t * SR), min(n, int((t + du) * SR)); p[i:j] = c; a[i:j] = v; last = c
    idx = np.where(~np.isnan(p))[0]; p = np.interp(np.arange(n), idx, p[idx]); k = 1 - np.exp(-1 / (glide * .4 * SR)); p = lfilter([k], [1, -(1 - k)], p, zi=[(1 - k) * p[0]])[0]; p = lfilter([k], [1, -(1 - k)], p, zi=[(1 - k) * p[0]])[0]; return p, a
def smooth(a, up, dn): # yumuşak zarf
    k = 1 - np.exp(-1 / (up * SR)); y = lfilter([k], [1, -(1 - k)], a); k = 1 - np.exp(-1 / (dn * SR)); return lfilter([k], [1, -(1 - k)], y)
def ney(notes, base, d, seed=0, vib=.9):
    p, a = curve(notes, base, d, .10, seed); n = len(p); r = np.random.default_rng(seed); e = smooth(a, .07, .05); rel = lfilter([1 - np.exp(-1 / (.16 * SR))], [1, -np.exp(-1 / (.16 * SR))], e); e = np.maximum(e, rel * .92); t = np.arange(n) / SR; on = np.zeros(n)
    for (q, du, c, v) in notes: i = int(q * SR); m = min(n - i, int(du * SR)); on[i:i + m] = np.clip((np.arange(m) / SR - .35) / .6, 0, 1)
    on = smooth(on, .05, .05); cent = vib * 15 * on * np.sin(2 * np.pi * np.cumsum(4.7 + .8 * slow(n, .7, seed + 1)) / SR) + 9 * (slow(n, 2.2, seed + 2) - .5) - 34 * np.exp(-np.maximum(0, t - 0) * 0) * 0; 
    bend = np.zeros(n)
    for (q, du, c, v) in notes: i = int(q * SR); m = min(n - i, int(.25 * SR)); bend[i:i + m] += -28 * np.exp(-np.arange(m) / SR / .05) * (1 if v > .2 else .4)
    f = hz(p, base) * 2 ** ((cent + bend) / 1200); ph = 2 * np.pi * np.cumsum(f) / SR; am = 1 + .10 * on * np.sin(2 * np.pi * np.cumsum(4.7 + .8 * slow(n, .7, seed + 1)) / SR + .9); y = np.zeros(n); br = .55 + .45 * e / (e.max() + 1e-9)
    for h, g in enumerate((1., .62, .36, .13, .085, .04, .022), 1): nz = flt(r.standard_normal(n), 'lowpass', 38 + 9 * h, 1); nz /= nz.std(); y += g * br ** (h - 1) * (np.sin(h * ph + h) * (1 + .05 * nz) + .11 * nz * np.cos(h * ph)) * (f * h < 15000)
    air = flt(r.standard_normal(n), 'bandpass', [900, 6500], 1); air /= air.std(); low = flt(r.standard_normal(n), 'bandpass', [250, 900], 1); low /= low.std(); return (y * am + .050 * air + .055 * low) * e ** 1.15
def keman(notes, base, d, seed=0):
    p, a = curve(notes, base, d, .055, seed); n = len(p); e = smooth(a, .05, .035); cent = 17 * np.sin(2 * np.pi * np.cumsum(5.6 + .7 * slow(n, .8, seed + 1)) / SR) * (.3 + .7 * slow(n, 1.1, seed + 3)) + 6 * (slow(n, 3, seed + 2) - .5); f = hz(p, base) * 2 ** (cent / 1200); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(h * ph) / h * (f * h < 9000) for h in range(1, 20)); r = np.random.default_rng(seed); y += .08 * r.standard_normal(n); y = body(y, ((290, 50, 1.), (470, 70, 1.1), (850, 130, .8), (1300, 200, .7), (2700, 500, .9)), .35); return y * e * .25
def strings(cs, base, d, seed=0, cut=900):  # alçak yaylı örtü
    n = int(d * SR); o = np.zeros((n, 2)); t = np.arange(n) / SR
    for j, (c, g) in enumerate(cs):
        for k in range(4): r = np.random.default_rng(seed + j * 10 + k); f = hz(c, base) * 2 ** ((r.uniform(-7, 7) + 5 * (slow(n, .5, seed + j * 10 + k) - .5)) / 1200); ph = 2 * np.pi * np.cumsum(f * np.ones(n)) / SR + r.uniform(0, 6); y = sum(np.sin(h * ph + r.uniform(0, 6)) / h ** 1.25 for h in range(1, 11)) * g * (.6 + .4 * slow(n, .35, seed + 50 + j * 10 + k)); w = (k / 3 - .5) * 1.5; o[:, 0] += y * np.cos((w + 1) * np.pi / 4); o[:, 1] += y * np.sin((w + 1) * np.pi / 4)
    return np.stack([flt(o[:, k], 'lowpass', cut, 2) for k in (0, 1)], 1) / 8
def drum(v=1., f=58., d=1.6, seed=0): t = T(d); r = np.random.default_rng(seed); y = sum(a * np.sin(2 * np.pi * np.cumsum(f * m * (1 + .22 * np.exp(-t / .035))) / SR) * np.exp(-t / q) for m, a, q in ((1, 1., .36), (1.59, .5, .22), (2.14, .32, .16), (2.3, .2, .13), (2.9, .12, .09))); y += .25 * flt(r.standard_normal(len(t)), 'bandpass', [180, 1400]) * np.exp(-t / .018); return y * v
def horn(d=5.5, seed=0):  # uzakta vapur
    t = T(d); r = np.random.default_rng(seed); e = np.clip(t / .5, 0, 1) ** 1.5 * np.clip((d - t) / 1.1, 0, 1); y = 0
    for f, g in ((98., 1.), (146.5, .8), (196.6, .5)): ph = 2 * np.pi * np.cumsum(f * (1 - .03 * np.exp(-t / .25)) * np.ones(len(t))) / SR; y = y + g * sum(np.sin(h * ph + h) / h ** 1.1 for h in range(1, 9))
    return flt(y + .4 * r.standard_normal(len(t)), 'lowpass', 420, 2) * e / 4
def gull(seed=0):  # martı
    r = np.random.default_rng(seed); o = np.zeros(int(3.2 * SR)); t0 = .05; k = r.integers(4, 7)
    for i in range(k): d = r.uniform(.24, .40); t = T(d); u = t / d; f = (1150 + 620 * np.sin(np.pi * u ** .6) - 260 * u) * (1 - .035 * i) * r.uniform(.97, 1.03); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(g * np.sin(h * ph) for h, g in ((1, .6), (2, 1.), (3, .7), (4, .35), (5, .15))) * np.sin(np.pi * u) ** .6 * (1 + .25 * np.sin(2 * np.pi * 62 * t)); j = int(t0 * SR); o[j:j + len(y)] += y[:len(o) - j] * (1 - .09 * i); t0 += d + r.uniform(.05, .11)
    return o * .4
def sparrow(seed=0): r = np.random.default_rng(seed); d = r.uniform(.05, .10); t = T(d); u = t / d; f = r.uniform(3300, 4700) + r.uniform(500, 1500) * np.sin(np.pi * u * r.uniform(.8, 1.6) + r.uniform(0, 1)); ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) + .25 * np.sin(2 * ph)) * np.sin(np.pi * u) ** 1.2 * .5
def saveloop(name, y, pk=.85, hp=35): k = SR; n = len(y); save(name, np.concatenate([y[-3 * k:], y, y[:k]]), pk, hp, (2 * k, 2 * k + n + 2 * k)); print('   döngü', [1, round(1 + n / SR, 4)])
def save(name, y, pk=.85, hp=35, cut=None): y = np.stack([flt(y[:, k], 'highpass', hp) for k in range(y.shape[1])], 1); y = np.tanh(y / np.abs(y).max() * 1.25) / np.tanh(1.25) * pk; y = y if cut is None else y[cut[0]:cut[1]]; sf.write(f'{OUT}/{name}.wav', y.astype(np.float32), SR, subtype='PCM_16'); print(name, f'{len(y)/SR:.1f}s', flush=True)
want = lambda n: not ONLY or n in ONLY
B = 146.83  # dügâh: re
S = dict(a=0, b=8, c=13, d=18, e=31, f=35, g=44, h=49, A=53)  # Sabâ
if want('theme'):
    L = 66.; m = Mix(L)
    def pl(t, c, v, d=6., g=.9): m.add(tanbur(hz(c, B), d, v, int(t * 100)), t, g, -.12 + .1 * np.sin(t), .42)
    def low(t, c, v): m.add(tanbur(hz(c, B), 11., v, int(t * 77)), t, .95, .15, .5)
    low(1.0, -53, .55); [pl(t, 18, v) for t, v in ((3.0, .62), (3.95, .5), (4.95, .56))]; pl(6.9, 13, .5); pl(7.35, 18, .34); pl(7.75, 13, .42); pl(8.5, 8, .5); pl(9.55, 13, .30); pl(9.95, 8, .38); pl(11.0, 0, .6, 9); low(11.05, -53, .42)
    [pl(t, 18, v) for t, v in ((17.0, .6), (17.95, .5), (18.95, .58))]; pl(20.6, 31, .62); pl(21.5, 35, .42); pl(21.9, 31, .46); pl(22.9, 18, .55); pl(24.0, 13, .42); pl(24.4, 18, .34); pl(25.3, 13, .5, 9); low(25.4, -40, .45)
    pl(31.0, 44, .6); pl(31.5, 49, .46); pl(31.9, 44, .5); pl(33.2, 35, .52); pl(34.0, 31, .46); pl(34.9, 35, .32); pl(35.3, 31, .44); pl(36.6, 18, .58); pl(38.0, 13, .46); pl(38.4, 18, .30); pl(38.8, 13, .36); pl(39.7, 8, .5); pl(41.3, 0, .62, 10); low(41.35, -53, .5)
    [low(t, -53, v) for t, v in ((49.0, .5), (51.2, .42), (53.4, .36))]; pl(53.5, 13, .26, 8); pl(57.2, 8, .24, 8)
    n = [(13.0, 3.2, 0, .30), (26.6, 3.6, 13, .28), (43.4, 2.2, 8, .24), (45.6, 2.9, 0, .30)]; m.add(ney(n, B * 2, L, 5), 0, .085, .35, .9); pad = strings(((-53, 1.), (-22, .55), (0, .25)), B, L + 6, 3, 420); k = int(6 * SR); w = np.linspace(0, 1, k)[:, None]; pad[:k] = pad[:k] * np.sqrt(w) + pad[int(L * SR):int(L * SR) + k] * np.sqrt(1 - w); m.add(pad[:int(L * SR)], 0, .16, 0, .25); saveloop('theme', m.out(L, .62))
if want('climb'):
    L = 83.2; m = Mix(L); P = 2.6  # kalp: güm … güm
    for k in range(int(L / P)): u = k * P; z = .5 + .5 * np.sin(np.pi * u / L) ** 1.5; m.add(drum(.9 * z, 52, 1.8, k), u + .01, .9, 0, .25); m.add(drum(.45 * z, 50, 1.4, k + 99), u + .40, .8, .08, .25)
    pad = strings(((-53, 1.), (-45, .32), (-22, .5), (0, .35), (5, .16)), B, L + 6, 21, 520); k = int(6 * SR); w = np.linspace(0, 1, k)[:, None]; pad[:k] = pad[:k] * np.sqrt(w) + pad[int(L * SR):int(L * SR) + k] * np.sqrt(1 - w); e = (.55 + .45 * np.sin(np.pi * np.arange(int(L * SR)) / (L * SR)))[:, None]; m.add(pad[:int(L * SR)] * e, 0, .36, 0, .3)
    n = [(7.8, 4.4, 0, .5), (12.3, .5, 8, .4), (12.8, 3.4, 0, .45), (20.8, 1.0, 8, .5), (21.8, 4.2, 13, .6), (26.1, .45, 18, .5), (26.55, .9, 13, .5), (27.5, 3.0, 8, .5), (36.4, .8, 13, .6), (37.2, 4.6, 18, .75), (41.9, .5, 31, .6), (42.4, .6, 18, .6), (43.0, 1.0, 13, .6), (44.0, 3.4, 18, .7), (52.0, 1.0, 18, .7), (53.0, 4.8, 31, .9), (57.9, .5, 35, .75), (58.4, 1.1, 31, .8), (59.5, 1.2, 18, .7), (60.8, 1.0, 13, .6), (61.8, 1.0, 8, .55), (62.9, 5.0, 0, .6)]; m.add(ney(n, B, L, 8), 0, .28, -.2, .75)
    for t0 in (2.6, 33.8, 49.4, 70.2): [m.add(tanbur(hz(18, B / 2), 7, v, int(t0 * 9 + i)), t0 + i * .95, .8, .3, .5) for i, v in enumerate((.5, .4, .46))]
    saveloop('climb', m.out(L, .6))
if want('dawn'):
    L = 74.; m = Mix(L); n = int(L * SR); t = np.arange(n) / SR; pad = strings(((-53, 1.), (-22, .7), (0, .5), (17, .30), (31, .28)), B, L, 41, 950); pad *= (np.clip(t / 14, 0, 1) ** 1.3 * np.clip((L - t) / 12, 0, 1))[:, None]; m.add(pad, 0, .30, 0, .35)
    q = [(3.0, 3.4, 18, .5), (6.5, .6, 13, .45), (7.1, .5, 18, .45), (7.6, 1.2, 13, .5), (8.9, 1.6, 8, .5), (10.6, 4.4, 0, .6), (18.0, .9, 0, .5), (18.9, .8, 9, .5), (19.7, 3.8, 17, .65), (23.6, .5, 22, .6), (24.1, 1.0, 17, .6), (25.2, 3.9, 9, .6), (32.0, .9, 17, .6), (32.9, .7, 22, .65), (33.6, 4.6, 31, .8), (38.3, .5, 40, .7), (38.8, 1.1, 31, .75), (40.0, 1.2, 22, .65), (41.3, 1.1, 17, .6), (42.5, 1.2, 9, .55), (43.8, 6.2, 0, .65)]; m.add(ney(q, B * 2, L, 31, 1.), 0, .20, -.1, .8)
    for (s, c, v) in ((1.0, -53, .5), (10.7, -53, .45), (11.6, 0, .35), (16.0, 31, .34), (16.9, 31, .28), (17.8, 31, .30), (25.3, -44, .42), (26.0, 9, .32), (33.7, -31, .44), (34.5, 22, .30), (35.3, 31, .30), (43.9, -53, .5), (44.8, 17, .34), (45.7, 31, .30), (46.9, 53, .28), (52.0, 31, .30), (53.0, 31, .24), (54.0, 31, .26), (56.0, 17, .28), (58.0, 0, .34)): m.add(tanbur(hz(c, B), 9., v, int(s * 31)), s, .75, .2, .5)
    m.add(flt(horn(6.), 'lowpass', 300), 21.5, .17, -.7, 1.1); m.add(flt(horn(3.4, 2), 'lowpass', 300), 47.5, .09, -.75, 1.1); r = np.random.default_rng(7); [m.add(flt(gull(k), 'lowpass', 2600), s, .028, p, 1.) for k, s, p in ((1, 15., -.5), (2, 29., .6), (3, 40., -.2), (4, 51., .5), (5, 60., -.6))]
    s = 12.
    while s < 68: [m.add(sparrow(int(r.integers(1e6))), s + k * r.uniform(.11, .2), .030 * min(1, (s - 8) / 20), r.uniform(-.8, .8), .55) for k in range(r.integers(1, 5))]; s += r.exponential(.9) + .15
    y = m.out(None, .6)[:int((L + 2) * SR)]; y[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]; save('dawn', y)
if want('radio'):  # 1987 radyosunda bir saz semaisi havası: keman, kanun, def
    bt = .655; D = {-2: -22, -1: -18, 0: -9, 1: 0, 2: 8, 3: 13, 4: 22, 5: 31, 6: 35, 7: 44, 8: 53, 9: 61, 10: 66}
    A1 = '5:1.5 4:.5 5:1|6:1 5:.5 4:.5 5:1|4:1.5 3:.5 4:1|5:.5 4:.5 3:1 2:1|3:1.5 2:.5 3:1|4:.5 3:.5 2:.5 3:.5 1:1|2:1 3:.5 2:.5 1:.5 0:.5|1:3'; A2 = '5:1 6:.5 5:.5 4:1|5:.5 6:.5 7:.5 6:.5 5:1|4:1 5:.5 4:.5 3:1|4:.5 3:.5 2:1 3:1|1:1 2:.5 3:.5 4:1|3:.5 4:.5 3:.5 2:.5 1:1|0:1 1:.5 2:.5 0:1|1:3'; C = '8:1.5 7:.5 8:1|9:.5 8:.5 7:1 6:1|7:1.5 6:.5 7:1|8:.5 7:.5 6:1 5:1|6:1 5:.5 6:.5 7:1|6:.5 5:.5 4:1 5:1|4:.5 5:.5 4:.5 3:.5 2:1|3:2 2:1'
    mel = []; b = 0.
    for bar in '|'.join((A1, C, A2)).split('|'):
        for w in bar.split(): k, du = w.split(':'); mel.append((b, float(du), int(k))); b += float(du)
    L = b * bt; m = Mix(L); r = np.random.default_rng(17); ks = [(s * bt + .012, max(.1, du * bt - (.03 if s < b - 3.5 else .30)), D[k], .75 + .2 * r.random()) for s, du, k in mel]; m.add(keman(ks, 220., L, 3), 0, .62, 0, .10)
    for s, du, k in mel:
        m.add(kanun(hz(D[k], 440.), 1.6, .8, int(s * 50)), s * bt + r.uniform(-.008, .012), .62, 0, .08); m.add(kanun(hz(D[k], 220.), 1.8, .6, int(s * 51)), s * bt + r.uniform(0, .018), .5, 0, .08)
        if du >= 1: [m.add(kanun(hz(D[k] + (0 if j % 2 else 0), 440.), .9, .34, int(s * 53 + j)), (s + .25 * (j + 1)) * bt, .5, 0, .06) for j in range(int(du * 4) - 1)]
    for k in range(int(b)): m.add(tanbur(hz(-53 if k % 3 == 0 else (-22 if k % 3 == 1 else 0), 220.), 1.4, .5, k), k * bt, .55, 0, .06); m.add(drum(.8 if k % 3 == 0 else .22, 84 if k % 3 == 0 else 190, .5, k), k * bt, .30, 0, .05)
    y = m.out(L, .35).mean(1); n = len(y); y = np.concatenate([y[-SR:], y, y[:SR]]); y = flt(y, 'bandpass', [270, 3500], 3); y = y / np.abs(y).max(); q = np.arange(len(y)) / SR / L * 2 * np.pi; y = np.tanh(y * 1.9) * (.90 + .05 * np.sin(5 * q + 1) + .04 * np.sin(13 * q + 2) + .02 * np.sin(31 * q)); y = flt(y, 'lowpass', 4000, 2); y += .012 * flt(np.random.default_rng(3).standard_normal(len(y)), 'bandpass', [600, 4200], 1) * (1.3 + .5 * np.sin(7 * q)); saveloop('radio', np.stack([y[SR:SR + n]], 1), .55, 200)
if want('esik'):  # son: üç vuruş (zil) bu kez cevap bulur, Rast'ta karar eder
    L = 30.; m = Mix(L); n = int(L * SR); t = np.arange(n) / SR; pad = strings(((-53, 1.), (-22, .7), (0, .55), (17, .34), (31, .30)), B, L, 61, 1100); pad *= (np.clip(t / 5, 0, 1) ** 1.2 * np.clip((L - t) / 9, 0, 1))[:, None]; m.add(pad, 0, .26, 0, .35)
    for (q, c, v, d) in ((.4, -53, .5, 11), (1.5, 31, .5, 7), (2.5, 31, .42, 7), (3.5, 31, .46, 7), (5.0, 40, .44, 6), (5.8, 49, .46, 6), (6.7, 53, .60, 10), (6.75, -22, .42, 10), (9.6, 49, .36, 5), (10.1, 40, .38, 5), (10.9, 31, .44, 7), (12.4, 22, .36, 5), (12.9, 17, .40, 6), (14.0, 9, .38, 6), (15.4, 0, .52, 12), (15.45, -53, .46, 12), (18.6, 17, .24, 8), (19.5, 31, .22, 8), (20.6, 53, .20, 9)): m.add(tanbur(hz(c, B), d, v, int(q * 37)), q, .8, .12, .5)
    m.add(ney([(6.9, 2.5, 53, .45), (9.6, .5, 49, .36), (10.1, .8, 40, .38), (10.9, 1.5, 31, .42), (12.4, .5, 22, .34), (12.9, 1.1, 17, .36), (14.0, 1.3, 9, .36), (15.4, 4.6, 0, .46)], B * 2, L, 44, .9), 0, .13, -.15, .9)
    y = m.out(None, .6)[:n]; y[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None]; save('esik', y)
if want('day'):  # gündüz: uzak serçeler, martı, yeniden çalışan vapur, şehrin uğultusu
    L = 32.; m = Mix(L); r = np.random.default_rng(71); n = int((L + 4) * SR); a = np.stack([flt(r.standard_normal(n), 'bandpass', [90, 520], 1) for _ in (0, 1)], 1); a = a / a.std() * (.6 + .4 * slow(n, .25, 72))[:, None]; k = int(4 * SR); w = np.linspace(0, 1, k)[:, None]; a[:k] = a[:k] * np.sqrt(w) + a[int(L * SR):int(L * SR) + k] * np.sqrt(1 - w); m.add(a[:int(L * SR)], 0, .0042, 0, 0); s = .3
    while s < L - .6: [m.add(flt(sparrow(int(r.integers(1e6))), 'lowpass', 6500, 1), min(L - .2, s + j * r.uniform(.11, .2)), r.uniform(.018, .05), r.uniform(-.9, .9), .8) for j in range(r.integers(1, 6))]; s += r.exponential(.75) + .12
    for k_, q, pn in ((11, 6., -.6), (12, 19., .5), (13, 26.5, .1)): m.add(flt(gull(k_), 'lowpass', 2600), q, .030, pn, 1.)
    m.add(flt(horn(4.6, 5), 'lowpass', 320), 11.5, .035, -.7, 1.); saveloop('day', m.out(L, .6))
