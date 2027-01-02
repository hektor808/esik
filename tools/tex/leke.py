"""Duvar ve zemin lekeleri: rutubet, pas, su. Boyanmaz, oluşur: su birkaç kez sızar, her kuruyuşunda kenarında tortu halkası bırakır;
tuz çiçeklenir, boya kabarıp dökülür, ağır damlalar aşağı akar.
  python leke.py signs.png   ->  atlasın ilgili hücrelerine yazar (yerler game/src/world/atlas.js'ten)
  python leke.py --dene DIR  ->  tek tek görüntüler"""
import sys, re, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from common import noise, ss, lin, srgb, blur
HERE = os.path.dirname(os.path.abspath(__file__)); ATLAS = json.loads(re.search(r'ATLAS = (\{.*\});', open(os.path.join(HERE, '../../game/src/world/atlas.js')).read()).group(1))
K = 4 # üst örnekleme

class Kat: # önceden çarpılmış alfa ile üst üste binen katmanlar (doğrusal ışıkta)
    def __init__(s, h, w): s.c = np.zeros((h, w, 3)); s.a = np.zeros((h, w))
    def ust(s, renk, al): al = np.clip(al, 0, 1)[..., None]; r = renk if isinstance(renk, np.ndarray) and renk.ndim == 3 else lin(renk); s.c = r * al + s.c * (1 - al); s.a = al[..., 0] + s.a * (1 - al[..., 0])
    def cik(s, w, h):
        f = lambda q: q.reshape(h, K, w, K, -1).mean((1, 3)); c, a = f(s.c), f(s.a[..., None])[..., 0]; return np.dstack([srgb(c / np.maximum(a, 1e-4)[..., None]), a])

def alan(w, h, mw): # metre ızgarası ve döşenebilir gürültüden kesit
    W, H = w * K, h * K; x = (np.arange(W) + .5) / W * mw; y = (np.arange(H) + .5) / H * mw * h / w; N = 2048
    def g(seed, beta, lo, hi, ax=1, ay=1): return noise(N, seed, beta, lo, hi, ax, ay)[:H, :W]
    return W, H, *np.meshgrid(x, y), g, mw / W

def rutubet(w, h, mw):
    W, H, X, Y, g, px = alan(w, h, mw); S = Kat(H, W); mh = mw * h / w; cx = mw * .5
    buk = g(1, 2.6, 2, 90); ince = g(2, 2.0, 10, 400); tane = g(3, .9, 60, 1000); cok = g(4, 3.0, 2, 14)
    # sızıntının kaynağı: üstte yatay bir çatlak. Ön, aşağı doğru daha kolay ilerler
    dx = np.maximum(np.abs(X - cx - .05 * cok) - .20, 0) / .40; dy = np.where(Y < .30, (.30 - Y) / .24, (Y - .30) / .52); f = np.hypot(dx, dy) + .125 * buk + .022 * ince
    soldur = ss(0, .07, X) * ss(0, .07, mw - X) * ss(0, .05, Y) * ss(0, .05, mh - Y)
    govde = ss(1.02, .35, f); S.ust('#6a5632', govde * (.16 + .07 * cok) * soldur) # bir ton koyu, ıslak kalan gövde
    for i, (r, ko, renk) in enumerate([(.98, .62, '#5f4018'), (.87, .42, '#6e4d20'), (.72, .74, '#42290f'), (.55, .46, '#543a1a'), (.36, .50, '#35230e')]): # kuruma halkaları: dışı keskin, içe doğru açılır
        u = f + .035 * g(20 + i, 2.4, 3, 120) - r; ring = (.62 * np.exp(-np.maximum(-u, 0) / .016) + .38 * np.exp(-np.maximum(-u, 0) / (.075 + .012 * i))) * ss(.010, -.006, u); kop = ss(-1.5, .5, g(30 + i, 2.2, 2, 20)); S.ust(renk, ring * ko * (.35 + .65 * kop) * soldur)
    # akıntılar: halkanın alt ucundan iner, ucunda damla koyulaşır
    r = np.random.default_rng(11); ak = np.zeros((H, W)); uc = np.zeros((H, W))
    for _ in range(13):
        x0 = cx + r.uniform(-.40, .40); y0 = .52 + r.uniform(-.12, .12); L = r.uniform(.12, .46); e = r.uniform(.0035, .009); yol = x0 + .006 * np.sin(Y * r.uniform(9, 22) + r.uniform(0, 6)) + .004 * ince[:, :1]; t = (Y - y0) / L; m = np.exp(-((X - yol) / (e * (1 + .5 * np.clip(t, 0, 1)))) ** 2) * ss(0, .25, t); ak = np.maximum(ak, m * ss(1.02, .55, t) * r.uniform(.5, 1)); uc = np.maximum(uc, m * np.exp(-((t - .97) / .05) ** 2))
    S.ust('#54391a', ak * .34 * soldur); S.ust('#3a2610', uc * .42 * soldur)
    # küf: ıslak ortada kümelenen küçük koyu benekler
    kum = ss(.25, 1.3, g(5, 2.2, 4, 60) + 1.1 * ss(.75, .25, f) - .35) * ss(.92, .60, f); ben = ss(1.25, 1.75, tane + .35 * ince) * kum; S.ust('#171a12', nd.gaussian_filter(ben, .9) * .62 * soldur); S.ust('#23281a', kum * ss(.8, .3, f) * .12 * soldur)
    # tuz çiçeği: dış halkanın hemen içinde tebeşir gibi
    tuz = np.exp(-((f - .90) / .075) ** 2) * ss(.35, 1.5, g(6, 1.7, 14, 500)) * ss(-.3, .9, cok); S.ust('#d9d3c4', nd.gaussian_filter(tuz, .8) * .50 * soldur)
    # kabaran boya: düzensiz pullar; içinden sıva görünür, üst kenarı gölgede, alt kenarı ışıkta
    p = (g(7, 2.9, 7, 220) + 1.05 * ss(.78, .30, f)) * ss(.90, .66, f); m = nd.gaussian_filter((p > 2.28).astype(float), 1.0); sh = lambda d: np.roll(m, d, 0)
    golge = np.clip(m - sh(5), 0, 1); isik = np.clip(m - sh(-4), 0, 1); kalk = np.clip(nd.maximum_filter(m, 9) - m, 0, 1)
    S.ust('#1d150b', nd.gaussian_filter(kalk, 1.2) * .30 * soldur); siva = lin('#b7a583') * (1 + .07 * tane + .05 * ince)[..., None]; S.ust(np.clip(siva, 0, 1), m * .88 * soldur); S.ust('#20170c', golge * .72 * soldur); S.ust('#e6dcc4', isik * .38 * soldur)
    return S.cik(w, h)

def pas(w, h, mw): # duvarda kalmış demir dübel ve altından akan pas. Üst yarı boş: pencerede denizliğin arkasında kalıyor
    W, H, X, Y, g, px = alan(w, h, mw); S = Kat(H, W); mh = mw * h / w; y0 = mh * .505; Yb = Y - y0; r = np.random.default_rng(5); ince = g(2, 2.0, 10, 400); tane = g(3, 1.2, 40, 900); A = np.zeros((H, W)); B = np.zeros((H, W)); cx = mw * .5
    for k in range(13):
        x0 = cx + np.clip(r.normal(0, .0085), -.018, .018); L = mh * r.uniform(.12, .47); e = r.uniform(.0014, .0040); yol = cx + (x0 - cx) * (.55 + .45 * np.clip(Yb / .10, 0, 1)) + .0016 * np.sin(Y * r.uniform(18, 46) + r.uniform(0, 6)); t = Yb / L; m = np.exp(-((X - yol) / (e * (1 + .8 * np.clip(t, 0, 1)))) ** 2) * ss(1.03, .35, t); A = np.maximum(A, m * r.uniform(.45, 1)); B = np.maximum(B, np.exp(-((X - yol) / (e * 2.6)) ** 2) * ss(1.06, .2, t))
    ust = ss(.004, .016, Yb); S.ust('#8a4a1c', B * .30 * ust); S.ust('#5b2a0c', A * (.62 + .10 * ince) * ust); S.ust('#2c1306', A * ss(.16, 0, Yb) * (.45 + .2 * tane) * ust)
    d = np.hypot(X - cx, Yb - .013); S.ust('#6b3410', ss(.030, .009, d + .002 * ince) * .55); S.ust('#1a0d06', ss(.0098, .0088, d) * .92); S.ust('#5a341c', ss(.0074, .0066, d) * (.75 + .12 * tane)); S.ust('#a0744c', np.exp(-(np.hypot(X - cx + .0022, Yb - .0108) / .0022) ** 2) * .55)
    return S.cik(w, h)

def su(w, h, mw): # zemindeki ıslaklık: koyu, kenarı belirgin, çevresinde kuruyan halka
    W, H, X, Y, g, px = alan(w, h, mw); S = Kat(H, W); buk = g(8, 2.9, 2, 40); ince = g(9, 2.0, 8, 200); f = np.hypot(X - mw / 2, Y - mw / 2) / (mw * .5) + .11 * buk + .018 * ince
    S.ust('#15110c', ss(.80, .66, f) * .20); S.ust('#2a2013', np.exp(-np.maximum(.76 - f, 0) / .03) * ss(.77, .755, f) * .32); S.ust('#04060a', ss(.60, .57, f) * .58); S.ust('#020304', ss(.55, .26, f) * .22); kenar = ss(0, .03, mw / 2 - np.maximum(np.abs(X - mw / 2), np.abs(Y - mw / 2))); S.c *= kenar[..., None]; S.a *= kenar
    return S.cik(w, h)

HEP = {'rutubet': rutubet, 'pas': pas, 'su': su}
if __name__ == '__main__':
    dene = sys.argv[1] == '--dene'; im = None if dene else np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy()
    for n, f in HEP.items():
        x, y, w, h, mw, mh = ATLAS[n]; o = np.round(np.clip(f(w, h, mw), 0, 1) * 255).astype(np.uint8); print(n, o.shape, 'ort alfa %.2f' % (o[..., 3].mean() / 255))
        if dene: Image.fromarray(o, 'RGBA').save(os.path.join(sys.argv[2], n + '.png'))
        else: im[y:y + h, x:x + w] = o
    if not dene: Image.fromarray(im, 'RGBA').save(sys.argv[1])
