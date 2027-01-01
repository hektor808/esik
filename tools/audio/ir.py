"""Enerji-zaman dağılımından dinlenebilir darbe yanıtı. ir.py <enerji.bin> <çıktı.wav> <saniye>"""
import sys, numpy as np, soundfile as sf
from scipy.signal import firwin, fftconvolve
SR = 44100; raw = np.fromfile(sys.argv[1], dtype=np.int32, count=2); B, NB = raw; E = np.fromfile(sys.argv[1], dtype=np.float32, offset=8).reshape(B, NB, 3); T = float(sys.argv[3]); n = int(T * SR); r = np.random.default_rng(87)
bands = [125, 250, 500, 1000, 2000, 4000, 8000]; m = np.arange(n); bi = np.minimum((m / SR * 1000).astype(int), B - 1)
# erken bölüm seyrek darbeler, geç bölüm yoğun gürültü
def seq(seed):
    q = np.random.default_rng(seed); s = np.zeros(n); t = 0.
    while t < n:
        dens = 900 + 11000 * min(1, (t / SR / .09)) ** 1.6; g = SR / dens; i = int(t + q.random() * g)
        if i < n: s[i] += q.choice([-1, 1]) * np.sqrt(g)
        t += g
    return s
out = np.zeros((n, 2)); S = [seq(k) for k in (1, 2, 3, 4)]  # sol, sağ, çevre-sol, çevre-sağ
def smooth(x, t):  # geç bölümde zarfı yumuşat
    y = x.copy(); c = np.cumsum(np.concatenate([[0], x]))
    for i in range(len(x)): w = int(min(28, i * .045)); a, b = max(0, i - w), min(len(x), i + w + 1); y[i] = (c[b] - c[a]) / (b - a)
    return y
rt = []
for k, f in enumerate(bands):
    lo, hi = f / 2 ** .5, min(f * 2 ** .5, SR / 2 * .98); taps = 1023 if f < 400 else 511 if f < 1500 else 255
    h = firwin(taps, hi, fs=SR) if k == 0 else firwin(taps, lo, fs=SR, pass_zero=False) if k == NB - 1 else firwin(taps, [lo, hi], fs=SR, pass_zero=False)
    bw = (hi - (0 if k == 0 else lo)) / (SR / 2); e = [smooth(E[:, k, j], 0) for j in range(3)]; tot = sum(e); cs = np.cumsum(tot[::-1])[::-1]; db = 10 * np.log10(cs / cs[0] + 1e-12); a, b = np.argmax(db < -5), np.argmax(db < -30); rt.append(60 / 25 * (b - a) / 1000)
    a = [np.sqrt(np.interp(m / SR * 1000, np.arange(B) + .5, q) / SR * 1000 / bw) for q in e]
    F = [fftconvolve(s, h, 'same') for s in S]; out[:, 0] += F[0] * a[0] + .7071 * F[2] * a[2]; out[:, 1] += F[1] * a[1] + .7071 * F[3] * a[2]
k = int(.3 * SR); out[-k:] *= np.linspace(1, 0, k)[:, None] ** 2; out /= np.abs(out).max() * 1.05; sf.write(sys.argv[2], out.astype(np.float32), SR, subtype='FLOAT'); print(sys.argv[2].split('/')[-1], 'RT60 (125..8k):', ' '.join(f'{x:.2f}' for x in rt))
