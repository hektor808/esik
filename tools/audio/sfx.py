"""Bütün efektler fiziksel modellerden: kipli (modal) gövdeler, sürtünme, gürültü. Örnek kayıt yok.
   kullanım: sfx.py <çıktı klasörü> [ad ...]"""
import sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve, iirpeak
SR = 44100; OUT = sys.argv[1]; ONLY = set(sys.argv[2:]); os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(1987); J = {}
def T(d): return np.arange(int(d * SR)) / SR
def Z(d): return np.zeros(int(d * SR))
def noise(d, r=None): return (r or R).standard_normal(int(d * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR * .49)], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(d, a, r, p=1.): t = T(d); return np.clip(t / a, 0, 1) ** p * np.exp(-np.maximum(0, t - a) / r)
def add(x, y, at=0., g=1.): i = int(at * SR); n = min(len(y), len(x) - i); x[i:i + n] += y[:n] * g; return x
def modal(f, tau, a, exc, d, split=0.):  # sönümlü rezonatörler; a: her kipin tepe değeri
    o = Z(d); e = np.concatenate([exc, np.zeros(max(0, len(o) - len(exc)))])[:len(o)]
    for fi, ti, ai in zip(f, tau, a):
        y = 0.
        for s in ((-split, split) if split else (0,)):
            w = 2 * np.pi * fi * (1 + s) / SR; r = np.exp(-1 / (ti * SR)); y = y + lfilter([np.sin(w)], [1, -2 * r * np.cos(w), r * r], e)
        o += y * (ai / (np.abs(y).max() + 1e-12))
    m = len(o) // 6; o[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return o
def snap(g=1., lo=900, hi=9000, tau=.0016): return bp(noise(.014), lo, hi, 1) * env(.014, .0002, tau) * g * .4  # geniş bantlı vuruş anı
def pulse(ms, sharp=1.): n = max(3, int(ms * SR / 1000)); return np.sin(np.linspace(0, np.pi, n + 2))[1:-1] ** sharp
def hit(ms, nz=.25, d=.004): e = Z(d); add(e, pulse(ms)); add(e, noise(min(d, ms * .002)) * np.linspace(1, 0, int(min(d, ms * .002) * SR)), 0, nz); return e
def jit(f, k): return np.array(f) * (1 + R.uniform(-k, k, len(f)))
def nrm(x, pk=.9): return x / (np.abs(x).max() + 1e-9) * pk
def fade(x, a=.002, b=.02): n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def save(name, x, pk=.9): J[name] = 1; sf.write(f'{OUT}/{name}.wav', (fade(nrm(x, pk)) if x.ndim == 1 else x).astype(np.float32), SR, subtype='PCM_16')
def grains(d, rate, lo, hi, tau=.0015, r=R, pw=2.2):  # çıtırtı: rastgele minik darbeler
    o = Z(d); n = len(o); t = 0.
    while True:
        k = rate(t) if callable(rate) else rate; t += r.exponential(1 / max(k, .01));
        if t >= d: break
        i = int(t * SR); m = min(int(tau * 6 * SR), n - i); q = np.arange(m) / SR; f = np.exp(r.uniform(np.log(lo), np.log(hi))); o[i:i + m] += r.random() ** pw * r.choice([-1, 1]) * np.exp(-q / (tau * r.uniform(.5, 1.6))) * np.sin(2 * np.pi * f * q + r.uniform(0, 6))
    return o
def friction(d, rate, modes, tau, amp, jitter=.12, r=R):  # tutuk-kaygan sürtünme: gıcırtı
    e = Z(d); t = 0.
    while t < d: f = max(4., rate(t)); i = int(t * SR); e[i:i + 3] += np.array([1, -.6, .2])[:max(0, min(3, len(e) - i))] * r.uniform(.5, 1); t += 1 / f * (1 + r.normal(0, jitter))
    return modal(modes, tau, amp, e, d)
def loopify(x, pre, L):  # [0, pre+L+pre] uzunluğunda, L periyotlu
    n, p = int(L * SR), int(pre * SR); c = int(min(2., L * .2) * SR); y = x[..., :n].copy() if x.ndim == 1 else x[:n].copy(); w = np.linspace(0, 1, c); wi, wo = np.sin(w * np.pi / 2), np.cos(w * np.pi / 2)
    if x.ndim > 1: wi, wo = wi[:, None], wo[:, None]
    y[:c] = x[:c] * wi + x[n:n + c] * wo; return np.concatenate([y[-p:], y, y[:p]])
def slow(d, f, r=R, seed=None):  # yavaş rastgele eğri, 0..1
    r = np.random.default_rng(seed) if seed is not None else r; k = int(d * f) + 4; p = r.random(k); x = np.linspace(0, k - 3.01, int(d * SR)); i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u); return p[i] * (1 - u) + p[i + 1] * u
def want(*n): return not ONLY or any(k in ONLY for k in n)
sfx = (lambda f: f)
# ------------------------------------------------ ayak sesleri
if want('heel'):
    for i in range(5):  # alçak ökçe, mozaik basamak: ökçe, sonra taban. Yaşlı, hafif bir kadın: gümbürtü değil "tak"
        x = Z(.42); f = jit([185, 410, 760, 1420, 2250, 3500, 5200, 7600], .07); add(x, modal(f, [.020, .015, .011, .0080, .0058, .0042, .0030, .0020], [.24, .42, .70, 1., .95, .72, .44, .20], hit(.30, .5), .2)); add(x, snap(1.5)); add(x, modal(jit([94, 146], .05), [.030, .024], [.20, .18], hit(1.2, 0), .25))
        dt = R.uniform(.058, .084); add(x, modal(jit([230, 510, 1050, 1900, 3100], .08), [.014, .010, .007, .005, .003], [.5, .7, .55, .35, .18], hit(.7, .35), .15), dt, .38); add(x, bp(noise(.10), 500, 4200) * env(.10, .003, .016), dt, .09); add(x, bp(noise(.14), 2200, 9000) * env(.14, .02, .035), dt - .015, .022); save('heel' + ('' if not i else str(i + 1)), x)
if want('heel2'):
    for i in range(4):  # ikinci ayak: yumuşak, biraz sürterek
        x = Z(.42); add(x, bp(noise(.11), 1100, 7000) * env(.11, .05, .02), 0, .06); f = jit([175, 380, 690, 1260, 2050, 3000, 4600], .08); add(x, modal(f, [.020, .014, .010, .0075, .005, .0035, .0025], [.28, .55, .85, 1., .78, .50, .26], hit(.5, .35), .2), .075, .9); add(x, snap(.9, 700, 7500), .075); add(x, modal(jit([92, 140], .05), [.028, .022], [.20, .16], hit(1.4, 0), .25), .075); add(x, bp(noise(.09), 400, 3200) * env(.09, .004, .018), .075 + R.uniform(.045, .065), .11); save('heel2' + ('' if not i else str(i + 1)), x)
if want('ring'):
    for i in range(5):  # yüzük, tırabzan demiri: iki ucu tutturulmuş çubuk kipleri, kardeş çubuklarla vuru
        n = np.arange(1, 17); L = R.uniform(.84, .92); base = 72.7 / L ** 2 * .9; f = base * (2 * n + 1) ** 2 / 9; f = jit(f[f < 15000], .012); tau = .62 / (1 + (f / 1300) ** 1.15) * R.uniform(.85, 1.15); pos = R.uniform(.25, .48); a = (.25 + .75 * np.abs(np.sin(np.pi * (np.arange(len(f)) + 1) * pos))) * np.exp(-((np.log(f) - np.log(2700)) / .85) ** 2); e = hit(R.uniform(.10, .15), .15, .002); x = modal(f, tau, a, e, 1.5, split=R.uniform(.0012, .003)); x += modal(jit([5230, 7410, 9650], .03), [.05, .035, .02], [.30, .22, .12], e, 1.5); add(x, snap(.7, 2500, 12000, .0009))
        if i in (1, 3): add(x, x[:int(1.2 * SR)].copy(), R.uniform(.055, .085), .34)  # hafif sekme
        save('ring' + ('' if not i else str(i + 1)), x * np.exp(-T(1.5) / .8), .85)
if want('bare'):
    for i in range(5):  # ıslak çıplak ayak: topuk, tabanın şapı, parmakların yerden kalkışı
        x = Z(.5); add(x, modal(jit([82, 138, 215, 380, 690, 1150], .07), [.026, .020, .014, .010, .007, .0045], [.42, .55, .62, .50, .36, .20], hit(1.8, .15, .008), .3)); sl = lp(bp(noise(.12), 420, 3800, 1), 6000) * env(.12, .0010, .0105); add(x, sl, R.uniform(.016, .026), .42); add(x, bp(noise(.10), 260, 1400, 1) * env(.10, .0015, .016), .004, .55)
        add(x, grains(.16, lambda t: 800 * np.exp(-t / .05), 1000, 5200, .0016, pw=3.6), .018, .26); add(x, grains(.15, lambda t: 620 * np.exp(-((t - .06) / .035) ** 2), 900, 4200, .0022, pw=3.6), R.uniform(.20, .26), .22); add(x, bp(noise(.06), 700, 2400) * env(.06, .02, .012), R.uniform(.24, .28), .05); save('bare' + ('' if not i else str(i + 1)), x)
if want('stone'):
    for i in range(6):  # lastik ökçeli erkek ayakkabısı, mozaik: ökçe vurur, taban kapanır, arada kum tanesi
        x = Z(.4); add(x, modal(jit([92, 158, 285, 500, 930, 1750, 2900], .08), [.024, .018, .012, .008, .0058, .0038, .0024], [.50, .70, .78, .66, .50, .36, .20], hit(1.0, .35, .006), .25)); add(x, lp(bp(noise(.05), 600, 4200, 1), 6500) * env(.05, .0005, .0065), 0, .42); d = R.uniform(.085, .12)
        add(x, modal(jit([125, 265, 560, 1150, 2100], .1), [.014, .010, .007, .0045, .003], [.45, .6, .52, .38, .22], hit(1.3, .4, .006), .2), d, .55); add(x, lp(bp(noise(.07), 500, 3600, 1), 6000) * env(.07, .0012, .010), d, .22); add(x, grains(.15, lambda t: 420 * np.exp(-((t - .05) / .045) ** 2), 1800, 7500, .0007), d - .03, .15); add(x, bp(noise(.12), 1400, 7000) * env(.12, .04, .02), d - .02, .055); save('stone' + ('' if not i else str(i + 1)), x)
if want('wood'):
    for i in range(4):
        x = Z(.5); add(x, modal(jit([74, 118, 196, 330, 610, 1080, 1900], .07), [.050, .042, .030, .020, .012, .007, .004], [.56, .84, .88, .76, .60, .46, .28], hit(1.2, .3, .007), .4)); d = R.uniform(.09, .12); add(x, modal(jit([104, 232, 420, 830], .08), [.040, .025, .015, .008], [.55, .46, .32, .16], hit(1.9, .3, .007), .35), d, .6); add(x, lp(bp(noise(.07), 450, 3200, 1), 6000) * env(.07, .0012, .010), 0, .46); add(x, lp(bp(noise(.09), 400, 2800, 1), 5500) * env(.09, .006, .016), d, .16)
        if i % 2: add(x, friction(.22, lambda t: 62 + 160 * t, jit([410, 830, 1370, 2100], .05), [.008, .006, .004, .003], [.5, .6, .4, .2], .2), .10, .11)
        save('wood' + ('' if not i else str(i + 1)), x)
if want('rug'):
    for i in range(3): x = Z(.35); add(x, modal(jit([70, 112, 180, 300], .08), [.026, .019, .012, .008], [.74, .78, .60, .38], hit(2.6, .08, .010), .25)); add(x, lp(bp(noise(.14), 220, 1700, 1), 5000) * env(.14, .006, .022), .002, .34); add(x, lp(bp(noise(.14), 350, 2600, 1), 6000) * env(.14, .035, .030), R.uniform(.08, .11), .12); save('rug' + ('' if not i else str(i + 1)), x)
if want('steps_in'):
    x = Z(2.0)
    for k, t in enumerate([.0, .46, .90, 1.31]): g = .45 + .18 * k; add(x, modal(jit([68, 110, 190, 330, 560, 920], .05), [.045, .034, .022, .014, .009, .006], [.72, .80, .66, .46, .30, .16], hit(2.6, .12, .01), .35), t, g); add(x, lp(bp(noise(.14), 260, 2200, 1), 5000) * env(.14, .010, .028), t + .006, g * .22)
    save('steps_in', x)
# ------------------------------------------------ otomatik, ziller
if want('switch'):
    x = Z(.35); click = lambda a: modal(jit([1250, 2300, 3700, 5600, 7800], .04), [.006, .005, .004, .003, .002], [.7, 1, .8, .6, .3], hit(.12, .5, .002), .1) * a; add(x, click(.55)); add(x, modal([310, 640], [.010, .007], [.6, .5], hit(.8, .1), .1), .001, .5); add(x, snap(.8), 0); add(x, snap(1.3), .034); add(x, click(1.), .034); add(x, modal([260, 520, 940], [.014, .01, .006], [.6, .7, .5], hit(.9, .2), .1), .035, .7); add(x, modal([3150, 4720], [.05, .035], [.10, .06], hit(.1, 0, .002), .25), .036); add(x, click(.35), .15); save('switch', x)
if want('push'): x = Z(.22); add(x, modal([900, 1900, 3300, 5200], [.006, .005, .003, .002], [1, .8, .5, .3], hit(.2, .4, .002), .1), 0, .6); add(x, modal([700, 1500, 2900], [.007, .005, .003], [1, .6, .4], hit(.25, .3, .002), .1), .11, .45); save('push', x)
if want('relay'):  # kontaktör düşüşü
    x = Z(.6); add(x, modal([72, 138, 246, 420, 760], [.06, .045, .03, .02, .012], [.55, .7, .8, .7, .5], hit(.9, .3), .5)); add(x, snap(1.6)); add(x, snap(.9), .021); add(x, modal([1180, 1920, 2870, 4300, 6100], [.014, .011, .008, .006, .004], [.8, 1., .8, .5, .3], hit(.15, .5, .002), .3), .001, .9); add(x, modal([1400, 2500, 3900], [.008, .006, .004], [.6, .5, .3], hit(.15, .4, .002), .2), .021, .5); add(x, modal([1400, 2500, 3900], [.006, .005, .003], [.6, .5, .3], hit(.15, .4, .002), .2), .034, .22); save('relay', x)
if want('ticks'):  # kurmalı zamanlayıcı: saniyede beş tık
    L = 4.; x = Z(L + 2)
    for k in range(int((L + 2) * 5)):
        t = k / 5; q = np.random.default_rng(k % 20); add(x, bp(q.standard_normal(400), 1800, 9000, 1) * np.exp(-np.arange(400) / 34), t + .001, .16); even = k % 2 == 0; f = np.array([1850, 2940, 4380, 6350]) * (1. if even else .86); add(x, modal(f * (1 + q.uniform(-.01, .01, 4)), [.0055, .0042, .003, .002], [1, .9, .6, .3], pulse(.10), .05), t + q.uniform(0, .004), (.9 if even else .7)); add(x, modal([330, 610], [.010, .007], [.8, .6], pulse(.5), .05), t + .001, .22); add(x, modal(f[:2] * 1.1, [.003, .002], [.5, .4], pulse(.10), .03), t + .016, .25)
    p = int(1 * SR); save('ticks', np.concatenate([x[int(3 * SR):int(4 * SR)], x[:int(4 * SR)], x[:p]]))
def gong(f0, d, e, k=1.): return modal(f0 * np.array([1, 1.0035, 2.71, 2.722, 5.02, 7.92, 11.1]), np.array([.55, .5, .32, .30, .16, .08, .04]) * k, [1, .8, .62, .5, .42, .22, .10], e, d)
if want('kbell'):  # tablo zili: bobin, paletin vuruşu, küçük çelik çan
    d = 2.4; e = Z(d); coil = Z(d); t = .012; on = 1.02
    while t < on: a = R.uniform(.72, 1.); add(e, pulse(.13), t, a); add(coil, modal([620, 1350, 2400], [.006, .005, .003], [1, .7, .4], hit(.3, .4, .002), .05), t + .004, .5 * a); t += 1 / R.normal(23.5, .9)
    b = gong(1046, d, e, .85); z = np.sign(np.sin(2 * np.pi * 100 * T(d))) * .5 + np.sin(2 * np.pi * 100 * T(d)); z = bp(z, 180, 3000) * ((T(d) > .006) & (T(d) < on)); x = nrm(b) * .8 + nrm(coil) * .28 + nrm(z) * .045; x = np.tanh(x * 1.6) / 1.1; save('kbell', x * np.clip((2.4 - T(d)) / .5, 0, 1))
if want('dbell'):  # ding dong
    d = 2.6; x = Z(d); bar = lambda f: modal(f * np.array([1, 2.756, 5.404, 8.933]), [.62, .25, .10, .05], [1, .35, .16, .06], hit(.5, .1), 2.0); add(x, bar(659.3), 0, 1); add(x, bar(523.3), .48, .95); add(x, modal([180, 410], [.03, .02], [1, .5], hit(1.2, .2), .2), 0, .12); add(x, modal([180, 410], [.03, .02], [1, .5], hit(1.2, .2), .2), .48, .12); save('dbell', x)
if want('dbell2'):  # kuş sesli zil
    d = 1.9; x = Z(d); t0 = 0.02; r = np.random.default_rng(5)
    for rep in range(3):
        for k in range(5):
            q = T(.085); f = 2650 + 900 * np.sin(np.linspace(0, np.pi, len(q))) + 180 * k + r.uniform(-60, 60); ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + .35 * np.sin(2 * ph) + .12 * np.sin(3 * ph)) * np.sin(np.linspace(0, np.pi, len(q))) ** .7; add(x, y, t0 + k * .098, .8 - .06 * k)
        t0 += .62
    save('dbell2', bp(x, 900, 8000))
if want('dbell3'):  # cızırtılı zil
    d = .95; t = T(d); z = np.sign(np.sin(2 * np.pi * 50 * t)) * np.abs(np.sin(2 * np.pi * 50 * t)) ** .2; x = modal([410, 870, 1630, 2700], [.006, .005, .004, .003], [1, .9, .7, .4], np.diff(z, prepend=0), d) + .15 * bp(z, 200, 4000); x *= np.clip(t / .006, 0, 1) * np.clip((.72 - t) / .03, 0, 1); save('dbell3', x)
if want('flap'):
    for i in range(3): x = Z(.3); add(x, modal(jit([820, 1710, 2980, 4700], .06), [.008, .006, .004, .003], [1, .9, .6, .3], hit(.18, .5, .002), .1)); add(x, modal(jit([820, 1710, 2980], .06), [.007, .005, .003], [1, .8, .5], hit(.2, .4, .002), .1), .052, .42); add(x, modal(jit([820, 1710], .06), [.006, .004], [1, .7], hit(.2, .4, .002), .1), .084, .2); add(x, modal([240, 430], [.012, .009], [.4, .4], hit(.9, .1), .1), 0, .6); add(x, snap(1.), 0); add(x, snap(.4), .052); save('flap' + ('' if not i else str(i + 1)), x)
# ------------------------------------------------ kapılar
WD = [92, 148, 231, 366, 540, 820, 1260]
def thud(g=1., r=.05): return modal(jit(WD, .04), np.array([.075, .06, .045, .032, .022, .014, .008]) * g, [.8, .95, 1., .8, .6, .38, .2], hit(1.6, .25, .007), .5)
def latch(g=1.): x = Z(.16); add(x, modal(jit([940, 1720, 2850, 4300, 6200], .05), [.010, .008, .006, .004, .003], [.8, 1, .8, .5, .3], hit(.15, .5, .002), .12)); add(x, snap(1.1, 1200, 9000, .0012)); add(x, modal(jit([1100, 2100, 3600], .05), [.008, .006, .004], [.8, .8, .5], hit(.15, .4, .002), .1), .028, .5); return x * g
if want('door_open'): x = Z(1.3); add(x, latch(.55), .01); add(x, latch(.75), .10); add(x, thud(.55), .13, .22); add(x, bp(noise(.30), 250, 2200) * env(.30, .08, .08), .14, .08); add(x, friction(.75, lambda t: 46 + 50 * np.sin(t * 3.4) + 22 * t, jit([520, 910, 1480, 2260, 3300], .03), [.010, .008, .006, .005, .003], [.6, 1, .8, .5, .25], .10) * np.sin(np.linspace(0, np.pi, int(.75 * SR))) ** 1.5, .30, .16); save('door_open', x)
if want('door_close'): x = Z(.95); add(x, bp(noise(.16), 120, 900) * env(.16, .12, .01), .0, .16); add(x, thud(1.25), .15, 1.); add(x, bp(noise(.06), 500, 6500, 1) * env(.06, .0006, .0085), .150, .36); add(x, modal(jit([620, 1180, 1960, 3100], .04), [.016, .011, .007, .004], [.50, .42, .30, .18], hit(.5, .4), .2), .1505, .8); add(x, latch(1.), .158, .55); add(x, modal([210, 430, 980], [.05, .03, .012], [.5, .4, .25], hit(.8, .3), .3), .176, .4); add(x, latch(.5), .21, .26); save('door_close', x)  # ahşap kasaya vuruş: gümbürtü, üstünde kuru "çat"
if want('latch'): x = Z(.5); add(x, latch(1.), 0); add(x, thud(.5), .004, .30); add(x, latch(.6), .15, .5); save('latch', x)
if want('kilit'): # içeriden iki kez dönen anahtar: dişlerin tıkırtısı, sonra sürgünün oturması
    x = Z(1.5); r = np.random.default_rng(61); [add(x, latch(.35), t, g) for t, g in ((0, .28), (.07, .40))]
    for t0, g in ((.20, .85), (.66, 1.)):
        sc = bp(noise(.20), 1400, 5200) * np.sin(np.linspace(0, np.pi, int(.20 * SR))) ** .7 * (.35 + .65 * slow(.20, 60, seed=int(t0 * 100))); add(x, sc, t0, .050 * g)
        for k in range(4): add(x, modal(jit([1350, 2600, 4100], .06, ), [.007, .005, .003], [.8, 1., .6], hit(.12, .4, .002), .08), t0 + .03 + k * .042 + r.normal(0, .004), .13 * g)
        add(x, latch(1.), t0 + .215, .95 * g); add(x, modal(jit([210, 385, 640, 1080], .04), [.045, .034, .022, .013], [.7, 1., .8, .5], hit(1.1, .3, .006), .35), t0 + .218, .62 * g)
    save('kilit', x)
if want('tv_off'): # lambalı televizyonun düğmesi; ekran sönerken durgun elektrik çıtırdar
    x = Z(1.4); add(x, latch(.9), 0, .8); add(x, modal(jit([240, 430, 760, 1300], .05), [.030, .022, .014, .008], [.6, 1., .8, .5], hit(.9, .3, .005), .25), .003, .55); add(x, grains(1.1, lambda t: 210 * np.exp(-t / .20), 2600, 9000, .0012, np.random.default_rng(62), 2.4), .03, .16)
    add(x, np.sin(2 * np.pi * np.cumsum(1500 * np.exp(-T(.35) / .09) + 90) / SR) * np.exp(-T(.35) / .07), .012, .05); save('tv_off', x)
if want('creak'):
    d = 2.1; t = T(d); rate = lambda s: 27 + 34 * np.sin(s * 1.35) ** 2 + 9 * np.sin(s * 7.1); x = friction(d, rate, [330, 615, 940, 1490, 2230, 3080, 4400], [.016, .013, .010, .008, .006, .004, .003], [.5, .8, 1., .8, .55, .3, .15], .07); x *= (np.clip(t / .25, 0, 1) * np.clip((d - t) / .5, 0, 1) * (.35 + .65 * slow(d, 3, seed=8))); save('creak', x)
if want('locked'): x = Z(.9); [add(x, latch(.9), s, g) for s, g in ((0, .7), (.10, 1), (.19, .5), (.34, .9), (.42, .6))]; [add(x, thud(.6), s, g) for s, g in ((.10, .5), (.35, .65), (.43, .4))]; save('locked', x)
# ------------------------------------------------ oda
if want('stool'): x = Z(.8); add(x, friction(.30, lambda t: 95 + 60 * t, [260, 480, 850, 1390], [.014, .010, .007, .005], [1, .9, .5, .25], .25) * env(.30, .05, .12), 0, .42); add(x, modal([168, 312, 540, 930, 1560, 2600], [.045, .032, .022, .014, .008, .004], [.6, .9, 1., .7, .45, .25], hit(.8, .3), .4), .30, 1.); add(x, snap(.8), .30); add(x, modal([168, 312, 540, 930], [.035, .025, .016, .010], [.9, .8, .5, .3], hit(1.1, .3), .3), .36, .45); save('stool', x)
DR = [118, 197, 316, 455, 672, 931, 1310, 1840, 2570, 3600, 4950, 6700]  # galvaniz sac: tizi olmayan teneke, teneke değildir
def sheet(g, d=1.2, e=None): return modal(jit(DR, .02), np.array([.15, .14, .13, .12, .105, .09, .074, .058, .045, .034, .024, .016]) * g, [.34, .55, .78, .95, 1., .97, .90, .80, .68, .54, .40, .25], hit(.22, .4) if e is None else e, d, split=.004)
if want('lid'): x = Z(1.3); add(x, sheet(.5), .0, .40); fr = noise(.5) * env(.5, .2, .15) * (.3 + .7 * slow(.5, 22, seed=2)); add(x, sheet(.7, 1.2, bp(fr, 300, 3500)), .05, .28); add(x, sheet(.9), .46, .35); save('lid', x)
if want('lid_close'): x = Z(1.7); add(x, sheet(1.5, 1.5), 0, 1.); add(x, modal([64, 103], [.12, .09], [1, .8], hit(3, .1, .008), .6), 0, .45); add(x, snap(1.6, 700, 9000, .003)); add(x, sheet(.9, 1.), .105, .36); add(x, sheet(.7, .8), .165, .18); save('lid_close', x)
def rustle(d, k, seed): r = np.random.default_rng(seed); en = slow(d, 9, seed=seed) ** 2; return grains(d, lambda t: k * (.15 + en[min(len(en) - 1, int(t * SR))] * 1.6), 1500, 9500, .0011, r, 2.6) + bp(noise(d), 2200, 8000) * en * .020
if want('bag'): x = rustle(1.0, 520, 3) * env(1.0, .05, .35); save('bag', x, .8)
if want('bag_drop'): x = Z(1.3); add(x, rustle(.35, 500, 5) * env(.35, .2, .05), 0, .30); add(x, modal([58, 96, 151], [.07, .05, .03], [.8, .9, .6], hit(5, .2, .014), .5), .22, .7); add(x, sheet(.55, .9, hit(3, .3, .008)), .225, .55); add(x, rustle(.5, 420, 6) * env(.5, .01, .12), .23, .30); save('bag_drop', x)
if want('glass'): x = Z(.7); add(x, bp(noise(.18), 500, 3000) * env(.18, .05, .05) * slow(.18, 40, seed=4), 0, .06); add(x, modal([2850, 4630, 6900, 9100], [.045, .032, .020, .012], [1, .7, .5, .3], hit(.12, .2, .002), .4), .16, .5); add(x, modal([2850, 4630, 6900], [.035, .025, .015], [1, .6, .4], hit(.12, .2, .002), .4), .235, .22); add(x, grains(.25, 30, 3800, 7600, .006, np.random.default_rng(3)), .16, .05); save('glass', x, .7)
if want('screw'):
    for i in range(3): d = .5; t = T(d); q = [88, 104, 76][i]; x = friction(d, lambda s: q + 50 * s + 14 * np.sin(s * 31), jit([1240, 1980, 2860, 4150, 5900], .05), [.007, .006, .005, .003, .002], [.5, .9, 1, .6, .3], .16) * np.sin(np.pi * np.clip(t / .42, 0, 1)) ** .8; x = x + .010 * bp(noise(d), 1800, 7000) * np.sin(np.pi * np.clip(t / .42, 0, 1)); save('screw' + ('' if not i else str(i + 1)), x, .7)
if want('filament'): d = 1.1; x = Z(d); r = np.random.default_rng(11); t = .01; [add(x, modal([r.uniform(4200, 7800)], [r.uniform(.012, .05)], [1.], pulse(.06), .2), r.uniform(0, .75) ** 1.4, r.uniform(.1, 1)) for _ in range(38)]; z = np.sin(2 * np.pi * 100 * T(d)) ** 15 * env(d, .05, .30); save('filament', nrm(x) * .8 + .06 * nrm(bp(z, 400, 5000), 1.), .7)
if want('pop'): x = Z(1.4); add(x, noise(.012) * np.exp(-T(.012) / .0016), 0, 1.3); add(x, modal([130, 290, 620], [.022, .014, .008], [.5, .6, .5], hit(.7, .2), .2), 0, .6); add(x, modal([3120, 4870, 7200, 9800], [.10, .07, .04, .02], [1, .7, .5, .3], hit(.10, .2, .002), .8), .001, .55); add(x, grains(.9, lambda t: 46 * np.exp(-t / .22), 3600, 9000, .009, np.random.default_rng(12)), .03, .32); save('pop', np.tanh(x * 1.4))
if want('hum'): d = 2.2; t = T(d); x = sum(np.sin(2 * np.pi * 50 * k * t + k) / k ** .8 for k in (1, 2, 3, 4, 6, 8, 12, 20)); x = x * (.5 + .5 * np.sin(2 * np.pi * 2.6 * t) ** 2) * np.clip(t / .2, 0, 1) * np.clip((d - t) / .8, 0, 1); save('hum', lp(x, 1800), .6)
if want('pen'): x = Z(.65); s = lambda d, g: bp(noise(d), 1100, 6500) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** .5 * (.5 + .5 * slow(d, 60, seed=5)) * g; add(x, modal([420, 980, 1900], [.008, .005, .003], [1, .6, .4], hit(.5, .3), .1), .0, .10); add(x, s(.085, .7), .01); add(x, s(.20, 1.), .125); add(x, modal([380, 900], [.008, .005], [1, .5], hit(.6, .3), .1), .34, .05); save('pen', x)
# ------------------------------------------------ dokuz numara
if want('cloth'):
    for i in range(2): d = [1.5, 1.1][i]; t = T(d); e = slow(d, 7, seed=20 + i) ** 1.6 * np.sin(np.pi * t / d) ** .7; x = bp(noise(d), 260, 2400) * e + .35 * bp(noise(d), 2400, 7500) * e * slow(d, 30, seed=30 + i); x += grains(d, lambda s: 90, 700, 3200, .002) * .12 * e; save('cloth' + ('' if not i else '2'), x, .8)
CH = [143, 262, 417, 690, 1120, 1790]
if want('chair'): x = Z(1.7); add(x, modal(jit(CH, .03), [.06, .05, .035, .022, .013, .007], [.6, .9, 1., .8, .55, .3], hit(.8, .3), .5), 0, .5); add(x, friction(.55, lambda t: 58 + 40 * np.sin(t * 6), CH[1:], [.02, .016, .012, .008, .005], [1, .9, .7, .4, .2], .2) * np.sin(np.linspace(0, np.pi, int(.55 * SR))), .10, .50); add(x, friction(.5, lambda t: 34 + 26 * t, [480, 880, 1420, 2300], [.014, .010, .007, .004], [1, .8, .5, .25], .12) * env(.5, .1, .2), .75, .38); save('chair', x)
if want('chair_set'): x = Z(.8); [(add(x, modal(jit(CH + [2750], .04), [.05, .04, .03, .018, .011, .007, .004], [.52, .84, 1., .90, .70, .46, .26], hit(.6, .35), .4), s, g), add(x, lp(bp(noise(.05), 500, 3600, 1), 6000) * env(.05, .0006, .008), s, g * .26)) for s, g in ((0, 1.), (.055, .55), (.13, .35))]; add(x, snap(1.)); add(x, modal([66, 104], [.08, .05], [1, .6], hit(3, .1, .008), .4), 0, .45); save('chair_set', x)
if want('armchair'): d = 2.3; x = Z(d); add(x, modal([58, 92, 145], [.10, .07, .04], [.8, .9, .6], hit(8, .1, .02), .7), .0, .42); add(x, friction(1.0, lambda t: 21 + 15 * t, [740, 1180, 1930, 2810, 4200], [.030, .024, .016, .010, .006], [.7, 1, .8, .5, .25], .10) * env(1.0, .08, .38), .05, .70); add(x, friction(.7, lambda t: 15 + 9 * t, [610, 1010, 1660, 2500], [.032, .025, .016, .010], [.8, 1, .7, .4], .12) * env(.7, .1, .25), 1.05, .42); add(x, lp(noise(1.2), 900) * env(1.2, .06, .35), .02, .30); save('armchair', x)
if want('shoe'): x = Z(.9); [(add(x, modal(jit([112, 215, 420, 860, 1700, 2900, 4300], .05), [.028, .023, .016, .0095, .006, .004, .0026], [.46, .74, 1., .90, .68, .44, .24], hit(.6, .35), .25), s, g), add(x, lp(bp(noise(.05), 600, 4200, 1), 7000) * env(.05, .0006, .007), s, g * .36)) for s, g in ((0, .8), (.05, .45), (.36, 1.), (.415, .5))]; save('shoe', x)  # deri ayakkabı, taş zemin
def vocal(d, F, e, lo=250, hi=7500, seed=3):  # sessiz soluk, ağız boşluğundan
    n = np.random.default_rng(seed).standard_normal(int(d * SR)); n = bp(n, lo, hi, 1); o = np.zeros_like(n)
    for f, b, g in F: r = np.exp(-np.pi * b / SR); w = 2 * np.pi * f / SR; o += lfilter([g * (1 - r)], [1, -2 * r * np.cos(w), r * r], n)
    return o * e
if want('breath'):
    for i in range(2): d = [1.5, 1.8][i]; t = T(d); e = np.sin(np.pi * np.clip(t / (d * .93), 0, 1)) ** 1.5 * (.88 + .12 * slow(d, 24, seed=40 + i)); F = [(640, 180, 1), (1480, 240, .9), (2650, 320, .8), (3900, 500, .5)] if i else [(820, 200, 1), (1720, 260, .9), (2900, 340, .7), (4300, 600, .45)]; save('breath' + ('' if not i else '2'), vocal(d, F, e, seed=7 + i), .75)
if want('exhale'): d = 3.2; t = T(d); e = np.clip(t / .35, 0, 1) ** 1.3 * np.exp(-np.maximum(0, t - .5) / .95) * (.9 + .1 * slow(d, 17, seed=44)); save('exhale', vocal(d, [(560, 170, 1), (1250, 220, .9), (2500, 320, .6), (3700, 500, .35)], e, seed=12), .8)
if want('gasp'): d = .75; t = T(d); e = np.clip(t / .30, 0, 1) ** 2.2 * np.exp(-np.maximum(0, t - .34) / .05); save('gasp', vocal(d, [(900, 200, .8), (1900, 260, 1), (3100, 360, .9), (4600, 700, .5)], e, seed=15), .8)
# ------------------------------------------------ sürekli sesler
if want('neon'): L = 4; t = T(14); x = sum(np.sin(2 * np.pi * 100 * k * t + k * k) / k ** .75 for k in range(1, 30)); x = bp(x, 300, 4200) * (1 + .1 * np.sin(2 * np.pi * .5 * t)); save('neon', x[int(7 * SR):int(13 * SR)], .5)
def st(a, b): return np.stack([a, b], 1)
def svst(name, x, pk=.8): J[name] = 1; sf.write(f'{OUT}/{name}.wav', (x / np.abs(x).max() * pk).astype(np.float32), SR, subtype='PCM_16')
if want('wind'):
    d = 19.; g = slow(d, .35, seed=51) ** 1.3 * .8 + .2; g2 = slow(d, .9, seed=52) * .5 + .5; ch = []
    for k in range(2): r = np.random.default_rng(60 + k); n = r.standard_normal(int(d * SR)); low = lp(n, 170, 2); mid = bp(n, 180, 620, 1) * g2; hi = bp(r.standard_normal(len(n)), 620, 1900, 1) * g ** 2 * slow(d, 2, seed=62 + k); ch.append((low / low.std() * .9 + mid / mid.std() * .55 + hi / hi.std() * .16) * (.35 + .65 * g))
    svst('wind', loopify(st(*ch), 1, 16))
if want('whistle'):  # pencere aralığında ıslık
    d = 19.; n = noise(d, np.random.default_rng(70)); o = np.zeros_like(n); blk = 256
    for m, (c, sp, a) in enumerate(((430, 130, 1.), (655, 170, .6), (1180, 260, .18))):
        f = c + sp * (slow(d, .28, seed=71 + m) * 2 - 1) + 14 * (slow(d, 3, seed=75 + m) - .5); y1 = y2 = 0.; r_ = np.exp(-np.pi * (c * .035) / SR); y = np.empty_like(n); zi = np.zeros(2)
        for i in range(0, len(n), blk): w = 2 * np.pi * f[i] / SR; y[i:i + blk], zi = lfilter([1 - r_], [1, -2 * r_ * np.cos(w), r_ * r_], n[i:i + blk], zi=zi)
        o += y / y.std() * a * slow(d, .5, seed=80 + m) ** 2.4
    save('whistle', loopify(o + .05 * bp(noise(d), 500, 2500, 1) * slow(d, .5, seed=80) ** 2, 1, 16), .8)
if want('tone'):  # boşluğun kendi sesi
    d = 15.; ch = []
    for k in range(2): r = np.random.default_rng(90 + k); n = r.standard_normal(int(d * SR)); a = lp(n, 90, 2); b = bp(n, 105, 260, 2); t = T(d); h = sum(np.sin(2 * np.pi * f * t + k) * g for f, g in ((50, .5), (100, .35), (150, .12), (62.5, .3), (93.75, .2))); c = bp(n, 700, 2400, 1); ch.append(a / a.std() + .42 * b / b.std() + .18 * h + .035 * c / c.std())
    svst('tone', loopify(st(*ch), 1, 12), .6)
if want('stove'):
    d = 17.; r = np.random.default_rng(95); g = slow(d, .7, seed=96); roar = lp(r.standard_normal(int(d * SR)), 210, 2); roar = roar / roar.std() * (.5 + .5 * slow(d, 3, seed=97)) * .20; cr = grains(d, lambda t: 9 + 46 * g[min(len(g) - 1, int(t * SR))] ** 3, 700, 5200, .0016, r, 3.5); big = Z(d)
    for _ in range(17): add(big, modal(jit([290, 640, 1240, 2300], .25), [.006, .005, .004, .002], [.8, 1, .7, .4], hit(.3, .6, .002), .06), r.uniform(0, d - .1), r.uniform(.2, 1) ** 2)
    ket = bp(r.standard_normal(int(d * SR)), 2300, 5200, 1); ket = ket / ket.std() * .010 * (.6 + .4 * slow(d, 5, seed=98)); x = roar + cr * .9 + big * .55 + ket; save('stove', loopify(np.tanh(x * 1.2), 1, 14), .85)
if want('hiss'):  # boş dalga
    d = 9.; r = np.random.default_rng(99); n = bp(r.standard_normal(int(d * SR)), 420, 3600, 2); t = T(d); n = n / n.std() * (.6 + .4 * slow(d, 4, seed=100)) * .30; f = 1150 + 340 * np.sin(2 * np.pi * t / 6) + 90 * np.sin(2 * np.pi * t / 2); wh = np.sin(2 * np.pi * np.cumsum(f) / SR) * .05 * (.5 + .5 * np.sin(2 * np.pi * t / 3)); cr = grains(d, 14, 600, 3000, .0012, r) * .8; save('hiss', loopify(n + wh + cr + .05 * np.sin(2 * np.pi * 100 * t), 1, 6), .7)
if want('drone'):  # yaklaşma: cam kenarı, alçak vuru
    d = 24.; t = T(d); ch = []
    for k in range(2):
        r = np.random.default_rng(110 + k); x = sum(np.sin(2 * np.pi * (f + (k - .5) * df) * t + r.uniform(0, 6)) * g * (.55 + .45 * slow(d, .4, seed=int(f) + k)) for f, df, g in ((41.2, .15, 1.), (61.8, .2, .45), (82.4, .3, .55), (87.3, .4, .42), (164.8, .5, .12), (174.6, .9, .13), (311.1, 1.3, .045), (329.6, 1.1, .035))); n = lp(r.standard_normal(len(t)), 130, 2); gl = bp(r.standard_normal(len(t)), 1480, 1560, 1); gl2 = bp(r.standard_normal(len(t)), 2190, 2290, 1); ch.append(x + .5 * n / n.std() * slow(d, .6, seed=120 + k) + .07 * gl / gl.std() * slow(d, .35, seed=122) ** 2 + .035 * gl2 / gl2.std() * slow(d, .3, seed=124) ** 2)
    svst('drone', loopify(st(*ch), 1, 20), .8)
if want('swell'):  # ürperti: mikrotonal yaylı yığını, hızlı gelir, yavaş gider
    d = 6.; t = T(d); ch = []
    for k in range(2):
        r = np.random.default_rng(130 + k); x = np.zeros_like(t)
        for f, g in ((146.8, .8), (155.0, .8), (174.6, .55), (220.0, .5), (233.1, .5), (293.7, .4), (305.0, .42), (440.0, .22), (459.0, .2), (622.3, .10)): v = 1 + .004 * np.sin(2 * np.pi * r.uniform(4.6, 6.2) * t + r.uniform(0, 6)) * np.clip(t / 1.2, 0, 1) + (r.uniform(-.004, .004)); ph = 2 * np.pi * np.cumsum(f * v * (1 + .010 * np.exp(-t / .5))) / SR; s = sum(np.sin(h * ph + r.uniform(0, 6)) / h ** 1.15 for h in range(1, 13)); x += s * g * (.7 + .3 * slow(d, 9, seed=140 + int(f)))
        x = bp(x, 110, 4200, 1); n = bp(r.standard_normal(len(t)), 1400, 6000, 1); e = np.clip(t / .55, 0, 1) ** 2.4 * np.exp(-np.maximum(0, t - .6) / 1.25); ch.append(x / np.abs(x).max() * e + .10 * n / np.abs(n).max() * np.clip(t / .6, 0, 1) ** 4 * np.exp(-np.maximum(0, t - .6) / .25) + .5 * np.sin(2 * np.pi * 41.2 * t) * e)
    x = st(*ch); x[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR))[:, None]; svst('swell', x, .85)
# ------------------------------------------------ defter, kâğıt, kibrit
if want('write'):
    for i in range(3):  # tükenmez kalem, tahta masada kâğıt: kısa çekişler, arada minik kalkışlar
        d = .78; x = Z(d); r = np.random.default_rng(200 + i); t = .01
        while t < d - .12: q = r.uniform(.045, .095); y = bp(noise(q, r), 1000, 6200) * np.sin(np.linspace(0, np.pi, int(q * SR))) ** .6 * (.55 + .45 * slow(q, 70, r)); add(x, y / (np.abs(y).max() + 1e-9), t, r.uniform(.45, 1.)); add(x, modal(jit([340, 720, 1400], .08), [.008, .005, .003], [1, .6, .3], hit(.5, .25), .06), t, .05 * r.random()); t += q + (r.uniform(.05, .09) if r.random() < .22 else r.uniform(.004, .018))
        save('write' + ('' if not i else str(i + 1)), x, .7)
if want('paper'):
    for i in range(2): d = [.62, .5][i]; r = np.random.default_rng(210 + i); e = slow(d, 11, seed=212 + i) ** 1.8 * np.sin(np.linspace(0, np.pi, int(d * SR))) ** .6; x = bp(noise(d, r), 1500, 8800) * e * .5 + bp(noise(d, r), 320, 1300) * e * .35 + grains(d, lambda s: 240, 1800, 7800, .0009, r, 2.4) * e * .9; add(x, modal(jit([190, 410, 780], .1), [.012, .008, .005], [1, .7, .4], hit(1.6, .5), .1), .02, .10); save('paper' + ('' if not i else '2'), x, .75)
if want('match'):  # kibrit çöpünü düğmenin kenarına sıkıştır
    x = Z(.55); add(x, friction(.20, lambda t: 210 + 260 * t, jit([1450, 2380, 3620, 5200], .05), [.005, .004, .003, .002], [.7, 1, .7, .4], .25) * np.sin(np.linspace(0, np.pi, int(.20 * SR))) ** .7, .02, .40); add(x, modal(jit([980, 1870, 3050, 4700], .04), [.008, .006, .004, .003], [.8, 1, .7, .4], hit(.18, .5, .002), .1), .215, .9); add(x, snap(.9), .215); save('match', x, .7)
if want('snap'):  # çöp kırılır, taşa düşer, iki kere seker
    x = Z(.9); add(x, modal([1760, 2930, 4480, 6900], [.009, .007, .004, .003], [.8, 1, .8, .4], hit(.10, .7, .002), .1), 0, 1.); add(x, snap(1.6, 1500, 11000, .0011)); [add(x, modal(jit([2350, 3880, 6100], .06), [.006, .004, .003], [1, .8, .4], hit(.10, .4, .002), .06), s, g) for s, g in ((.34, .34), (.45, .20), (.515, .11))]; save('snap', x, .8)
# ------------------------------------------------ kapı arkası: apartmanın hayatı
PL = [1180, 2140, 3460, 5080, 6900]; SP = [2380, 4060, 6250, 8800]; CG = [2950, 5210, 7820, 10400]
if want('spoon'):
    for i in range(4):  # ince belli bardakta çay karıştırmak
        d = 1.9; x = Z(d); r = np.random.default_rng(220 + i); t = .02; n = r.integers(5, 10); w = 1 / r.uniform(5.4, 7.2); g0 = r.uniform(.97, 1.04)
        for k in range(n): a = (.55 + .45 * r.random()) * (1. if k % 2 else .78); add(x, modal(np.array(CG) * g0 * (1 + .004 * k), [.15, .09, .055, .03], [1, .62, .38, .2], hit(.10, .2, .002), .5), t, a); add(x, modal(jit(SP, .02), [.05, .035, .02, .012], [.5, .6, .4, .2], hit(.10, .2, .002), .2), t, a * .35); t += w * r.uniform(.88, 1.14)
        if i % 2: add(x, modal(np.array(CG) * g0 * .97, [.22, .13, .07, .04], [1, .55, .3, .15], hit(.12, .2, .002), .7), min(t + .16, d - .75), .9)  # kaşık bardağa bırakılır
        save('spoon' + ('' if not i else str(i + 1)), x, .7)
if want('dishes'):
    for i in range(3):  # lavaboda tabak çanak
        d = 2.2; x = Z(d); r = np.random.default_rng(230 + i); t = .04
        while t < d - .5: big = r.random() < .6; add(x, modal(jit(PL if big else SP, .07), [.085, .065, .045, .03, .02] if big else [.10, .07, .05, .03], [.7, 1, .8, .5, .3] if big else [.6, 1, .7, .4], hit(.22 if big else .12, .3, .002), .4), t, r.uniform(.3, 1.) ** 1.4); add(x, modal([165, 340], [.02, .014], [1, .6], hit(1.4, .1), .1), t, .12); t += r.exponential(.20) + .05
        save('dishes' + ('' if not i else str(i + 1)), x, .75)
if want('run'):
    for i in range(2):  # üst katta ya da koridorda koşan çocuk
        d = 2.4; x = Z(d); r = np.random.default_rng(240 + i); t = .03; k = 0
        while t < d - .3: g = (.55 + .45 * np.sin(np.pi * t / d)) * r.uniform(.75, 1.) * (1 if k % 2 else .82); add(x, modal(jit([78, 128, 205, 340, 590, 980], .07), [.042, .032, .020, .012, .008, .005], [.76, .84, .62, .40, .26, .14], hit(2.2, .12, .01), .3), t, g); add(x, lp(bp(noise(.07), 350, 2600, 1), 5000) * env(.07, .0015, .011), t, g * .22); t += r.normal(.175, .016); k += 1
        save('run' + ('' if not i else '2'), x, .85)
if want('pipe'):
    for i in range(2):  # duvardaki borudan su geçer, vana kapanınca boru vurur
        d = 4.2; t = T(d); r = np.random.default_rng(250 + i); e = np.clip(t / .5, 0, 1) * np.clip((d - .5 - t) / .7, 0, 1); n = noise(d, r); x = (bp(n, 260, 900, 1) * 1. + bp(n, 900, 2600, 1) * .35 * (.6 + .4 * slow(d, 6, seed=252 + i))) * e; x = x / x.std() * .10; x += sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6) + .6 * np.sin(2 * np.pi * 3.1 * t)) * a for f, a in ((231, .05), (462, .03), (694, .015))) * e
        for s, g in (((.02, .5), (3.55, 1.), (3.68, .55), (3.80, .28)) if not i else ((3.5, .8), (3.62, .4))): add(x, modal(jit([118, 231, 462, 695, 1180], .02), [.14, .11, .07, .045, .02], [.8, 1, .7, .4, .2], hit(.9, .2), .6), s, .55 * g)
        save('pipe' + ('' if not i else '2'), x, .8)
if want('drip'):
    for i in range(3):  # saçaktan eriyen kar
        d = .5; t = T(d); f = [1180, 940, 1420][i]; fr = f * (1 + .55 * (1 - np.exp(-t / .018))); x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .020) * np.clip(t / .0012, 0, 1); add(x, bp(noise(.02), 2200, 9000) * np.exp(-T(.02) / .003), 0, .16); add(x, np.sin(2 * np.pi * f * 1.7 * T(.1)) * np.exp(-T(.1) / .012), .062, .22); save('drip' + ('' if not i else str(i + 1)), x, .7)
# mırıltılar: oyundaki sözlerden doğranıp karıştırılmış, tek sözcüğü seçilmeyen konuşma (VOX: çözülmüş sözlerin klasörü)
VOX = os.environ.get('VOX')
def gibber(d, names, seed, rate=1., gap=.35):  # 90-230 ms'lik parçalar, soluk araları
    r = np.random.default_rng(seed); src = [sf.read(f'{VOX}/v_{n}.wav')[0] for n in names]; src = [(s if s.ndim == 1 else s.mean(1)) for s in src]; src = [s / (np.sqrt((s ** 2).mean()) + 1e-9) * .12 for s in src]; o = Z(d); t = r.uniform(0, .6)
    while t < d - .3:
        for _ in range(r.integers(5, 15)):  # bir cümle
            s = src[r.integers(len(src))]; k = int(r.uniform(.09, .23) * SR); i = r.integers(0, max(1, len(s) - k * 2)); g = s[i:i + int(k * rate)]
            if np.sqrt((g ** 2).mean()) < .035: continue
            g = np.interp(np.linspace(0, len(g) - 1, k), np.arange(len(g)), g); m = int(.014 * SR); g[:m] *= np.linspace(0, 1, m); g[-m:] *= np.linspace(1, 0, m)
            if r.random() < .5: g = g[::-1]
            add(o, g, t, r.uniform(.6, 1.)); t += k / SR - .012
            if t > d - .3: break
        t += r.exponential(gap) + .12
    return o
if want('tv') and VOX:  # kapı arkasında televizyon
    d = 14.; x = gibber(d, ['r1', 'r5', 'n2', 'k6'], 260, 1.02, .5); m = sf.read(f'{VOX}/radio.wav')[0]; m = m if m.ndim == 1 else m.mean(1); m = np.tile(m, 2)[int(9 * SR):int((9 + d) * SR)]; x = bp(x, 160, 3400) + m / m.std() * .020 * (.4 + .6 * slow(d, .4, seed=262)); save('tv', loopify(np.tanh(x * 3) / 3, 1, 11), .8)
if want('crowd') and VOX:  # cuma: içeride alçak sesle konuşan kalabalık
    d = 19.; ch = []
    lay = [(['f1', 'f2', 'f3', 'f5'], 1.0), (['k2', 'k3', 'f4'], .94), (['n1', 'n2', 'n3'], 1.), (['k1', 'k7', 'k8'], 1.05), (['c1', 'c3', 'c4'], .97), (['f3', 'k4'], 1.12), (['n4', 'k6', 'n5'], .92), (['k8', 'c2'], 1.18)]
    for c in range(2): x = Z(d); [add(x, gibber(d, n, 270 + 7 * j, q, 1.5), 0, (.9 if (j + c) % 2 else .45) * (.5 + .5 * slow(d, .3, seed=280 + j))) for j, (n, q) in enumerate(lay)]; x = bp(x, 170, 3600); ir = noise(.5, np.random.default_rng(290 + c)) * np.exp(-T(.5) / .13); x = x + .55 * bp(fftconvolve(x, ir)[:len(x)], 200, 2600) / 9; ch.append(x)
    svst('crowd', loopify(st(*ch), 1, 16), .8)
print(len(J), 'dosya')
