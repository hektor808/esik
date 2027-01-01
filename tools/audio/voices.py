"""Türkçe konuşmalar: Piper (fahrettin, fettah; CC0) -> WORLD ile perde ve gırtlak boyu -> karakterler.
   Fısıltılar aynı kayıttan, ses telleri susturularak (yalnız nefes) çıkarılır.
   kullanım: voices.py <tts klasörü> <çıktı klasörü> [ad ...]"""
import sys, re, os, numpy as np, soundfile as sf, sherpa_onnx, pyworld as pw
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly, fftconvolve
TTS, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(OUT, exist_ok=True); SR = 44100
src = open(os.path.join(os.path.dirname(__file__), '../../game/src/story/lines.js'), encoding='utf8').read()
LINES = dict(re.findall(r"(\w+): \{ who: (?:null|'[^']*'), t: '([^']*)' \}", src))
eng = {}
def tts(voice, text, speed, noise, seed_w):
    if voice not in eng:
        d = f'{TTS}/{voice}'
        eng[voice] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/tr_TR-{voice}-medium.onnx', tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data', noise_scale=noise, noise_scale_w=seed_w, length_scale=1.0), num_threads=1)))
    a = eng[voice].generate(text, sid=0, speed=speed); return np.array(a.samples, dtype=np.float64), a.sample_rate
def trim(x, sr, pre=0.06, post=0.10, th=-46):
    e = np.sqrt(np.convolve(x * x, np.ones(int(sr * .01)) / int(sr * .01), 'same') + 1e-12); i = np.where(20 * np.log10(e / e.max()) > th)[0]
    a, b = max(0, i[0] - int(pre * sr)), min(len(x), i[-1] + int(post * sr)); y = x[a:b].copy(); n = int(.02 * sr); y[:n] *= np.linspace(0, 1, n); m = int(post * sr * .9); y[-m:] *= np.linspace(1, 0, m) ** 1.5; return y
def warp(sp, k):  # zarfı frekansta k kat ger (gırtlak boyu)
    n = sp.shape[1]; f = np.arange(n); g = np.clip(f / k, 0, n - 1); i = np.floor(g).astype(int); j = np.minimum(i + 1, n - 1); w = g - i
    L = np.log(np.maximum(sp, 1e-18)); return np.exp(L[:, i] * (1 - w) + L[:, j] * w)
def voice(x, sr, f0k=1, fk=1, rng=1, breath=0, tremor=0, whisper=False, stretch=1, tilt=0):
    f0, t = pw.harvest(x, sr, f0_floor=60, f0_ceil=380, frame_period=5); f0 = pw.stonemask(x, f0, t, sr); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    v = f0 > 0; m = np.exp(np.mean(np.log(f0[v]))) if v.any() else 120; g = f0.copy(); g[v] = np.exp(np.log(m) + (np.log(f0[v]) - np.log(m)) * rng) * f0k
    if tremor: r = np.random.default_rng(4); n = len(g); w = sosfilt(butter(2, 7, fs=200, output='sos'), r.standard_normal(n)); g[v] *= 1 + tremor * (np.sin(np.arange(n) * .005 * 2 * np.pi * 5.1)[v] * .6 + w[v] / (w.std() + 1e-9) * .5)
    if fk != 1: sp = warp(sp, fk); ap = np.clip(warp(ap, fk), 1e-4, .9999)
    if tilt: n = sp.shape[1]; f = np.arange(n) / n * sr / 2; sp = sp * 10 ** (tilt * np.log2(np.maximum(f, 200) / 1000) / 10)[None, :]
    if breath: ap = np.clip(ap + (1 - ap) * breath * np.linspace(.25, 1, ap.shape[1])[None, :], 1e-4, .9999)
    if whisper:  # tel yok: gürültü uyarımı, alçaklar düşük
        g = np.zeros_like(f0); ap = np.full_like(ap, .9999); n = sp.shape[1]; f = np.arange(n) / n * sr / 2; sp = sp * (1 / (1 + (600 / np.maximum(f, 20)) ** 2.2))[None, :] * (1 + f / 2600)[None, :]; vu = v.astype(float); vu = np.convolve(vu, np.ones(5) / 5, 'same'); sp *= (1 - .55 * (1 - vu))[:, None]
    return pw.synthesize(np.ascontiguousarray(g), np.ascontiguousarray(sp), np.ascontiguousarray(ap), sr, 5 * stretch)
def sos(k, f, x, sr, o=2): return sosfilt(butter(o, f, k, fs=sr, output='sos'), x)
def comp(x, th=-20, ratio=3, sr=SR):  # hafif sıkıştırma
    e = np.abs(x); a = np.exp(-1 / (.004 * sr)); r = np.exp(-1 / (.09 * sr)); y = np.empty_like(e); p = 0.
    for i, v in enumerate(e): p = v + (p - v) * (a if v > p else r); y[i] = p
    d = 20 * np.log10(y / (np.abs(x).max() + 1e-9) + 1e-6); return x * 10 ** (np.minimum(0, (th - d)) * (1 - 1 / ratio) / 20)
def radio(x, sr):  # 1987 transistörlü radyo
    y = sos('bandpass', [330, 3300], x, sr, 3); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 2.6); y = y + .25 * sos('bandpass', [700, 1500], y, sr, 2); r = np.random.default_rng(1); n = sos('bandpass', [900, 4200], r.standard_normal(len(y)), sr, 2) * .012; n *= 1 + .8 * np.convolve(r.standard_normal(len(y)), np.ones(900) / 900, 'same') * 20; return sos('lowpass', 4200, y * .5 + n, sr, 2)
def close(x, sr):  # kulağın dibinde
    lo = sos('lowpass', 260, x, sr, 2); return x + lo * .8
CH = {  # ad: (ses, hız, perde, gırtlak, tını aralığı, nefes, titreme)
    'feride': ('fettah', 1.00, 1.72, 1.17, 1.15, .10, .004), 'nihat': ('fahrettin', .88, .90, .955, .95, .14, .016), 'emine': ('fahrettin', .93, 1.62, 1.14, 1.1, .20, .022), 'adam1': ('fettah', 1.0, .96, .97, 1, .04, .003), 'adam2': ('fahrettin', 1.02, 1.05, 1.0, 1.05, .03, .003), 'kadin2': ('fettah', .97, 1.85, 1.20, 1.0, .12, .004), 'radyo': ('fettah', .94, .93, .965, .86, 0, 0) }
W = {  # satır -> karakter
    'f': 'feride', 'n': 'nihat', 'r': 'radyo', 'k1': 'adam1', 'k2': 'emine', 'k3': 'kadin2', 'k4': 'feride', 'k6': 'nihat', 'k7': 'adam2', 'k8': 'adam1', 'c1': 'emine', 'c2': 'feride', 'c3': 'nihat', 'c4': 'adam2' }
SPEED = {'c1': .86, 'c2': .84, 'c3': .80, 'c4': .86, 'f6': .84, 'r4': .88, 'r5': .90, 'f4': .9}
SAY = {'w1': 'Rıza Efendi.', 'w2': 'Ampul patladı.', 'w3': 'Helal olsun.', 'w4': 'Neden çıkmadın?', 'n1': 'Kim o? Rıza Efendi?'}
def make(k, text):
    t = SAY.get(k, text)
    if k[0] == 'w':
        x, sr = tts('fahrettin', t, .74 if k != 'w4' else .82, .5, .6); x = trim(x, sr); y = voice(x, sr, fk=1.13, whisper=True, stretch=1.04); y = close(y, sr); y = comp(y, -18, 2.5, sr)
    else:
        c = CH[W.get(k) or W[k[0]]]; x, sr = tts(c[0], t, c[1] * SPEED.get(k, 1), .62, .78); x = trim(x, sr); y = voice(x, sr, c[2], c[3], c[4], c[5], c[6], stretch=1, tilt=-.9 if c[2] > 1.4 else 0)
        y = comp(y, -18, 2.6, sr); y = sos('highpass', 75, y, sr)
        if k[0] == 'r': y = radio(y, sr)
    y = resample_poly(y, SR, sr); y = y / (np.abs(y).max() + 1e-9); rms = np.sqrt(np.mean(y[np.abs(y) > .02] ** 2)); y *= min(.95, .155 / rms * (1.25 if k[0] == 'w' else 1)); pad = np.zeros(int(SR * .05)); return np.concatenate([pad, y, pad])
# ASR=<whisper klasörü> verilirse her cümle birkaç kez okutulur, en anlaşılır okuma seçilir
rec = None
if os.environ.get('ASR'):
    d = os.environ['ASR']; rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d + '/base-encoder.int8.onnx', decoder=d + '/base-decoder.int8.onnx', tokens=d + '/base-tokens.txt', language='tr', task='transcribe', num_threads=2)
def norm(t):
    t = t.replace('İ', 'i').replace('I', 'ı').lower()
    for a, b in (('24', 'yirmi dört'), ('9', 'dokuz'), ('3', 'üç'), ('2', 'iki'), ('â', 'a')): t = t.replace(a, b)
    return re.sub(r'[^a-zçğıöşü]', '', t)
def cer(a, b):
    p = list(range(len(b) + 1))
    for i, x in enumerate(a): q = [i + 1]; [q.append(min(p[j] + (x != y), p[j + 1] + 1, q[j] + 1)) for j, y in enumerate(b)]; p = q
    return p[-1] / max(1, len(a))
def hear(y): s = rec.create_stream(); s.accept_waveform(16000, resample_poly(y, 16000, SR)); rec.decode_stream(s); return s.result.text.strip()
N = int(os.environ.get('TAKES', 6)) if rec else 1
for k, text in LINES.items():
    if ONLY and k not in ONLY: continue
    best = None
    for i in range(N):
        y = make(k, text)
        if not rec: best = (0, '', y); break
        h = hear(y); e = cer(norm(text), norm(h)); best = (e, h, y) if best is None or e < best[0] else best
        if best[0] < .03: break
    e, h, y = best; sf.write(f'{OUT}/v_{k}.wav', y.astype(np.float32), SR, subtype='PCM_16'); print(f'{k:3} {e:.2f} {len(y)/SR:.2f}s {text}' + (f'  → {h}' if e > .05 else ''), flush=True)
