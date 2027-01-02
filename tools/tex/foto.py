"""Gazetedeki fotoğraf: karda Haliç. Arka planda puslu tepe ve cami, önünde karlı damlar, iskelede kalmış bir vapur, rıhtımda tek bir adam.
  python foto.py signs.png  ->  'gazete' hücresindeki fotoğraf yerine basar (atlas.mjs'teki svg'nin yeri)
  python foto.py --dene x.png"""
import sys, json, re, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from common import noise, ss
HERE = os.path.dirname(os.path.abspath(__file__)); K = 6; W, H = 250, 190; YER = (26, 242) # hücre içindeki sol üst köşe (piksel)
N = 2048; r = np.random.default_rng(1987); w, h = W * K, H * K
g = lambda seed, beta, lo, hi: noise(N, seed, beta, lo, hi)[:h, :w]
yy, xx = np.mgrid[0:h, 0:w].astype(float)
im = .74 + .10 * ss(0, h * .62, yy) + .035 * g(1, 2.8, 2, 40) # gök: alçak bulut

def kat(ton, ciz, pus=0., bula=0.): # bir derinlik katmanı: çizim siyah-beyaz maske, ton dizisi ya da sayı
    global im; m = Image.new('L', (w, h), 0); ciz(ImageDraw.Draw(m)); m = m.filter(ImageFilter.GaussianBlur(bula)) if bula else m; a = np.asarray(m) / 255.; t = ton * (1 - pus) + .80 * pus; im = im * (1 - a) + t * a; return a

# --- tepe ve cami (Süleymaniye yönü) ---
S = K / 4.0; cx, base = 905 * S, 352 * S; P = lambda *q: [(x * S + cx, base - y * S) for x, y in q]
def tepe(d):
    d.polygon([(0, 405 * S), (190 * S, 378 * S), (420 * S, 356 * S), (620 * S, 346 * S), (790 * S, 352 * S), (1000 * S, 398 * S), (1000 * S, 470 * S), (0, 470 * S)], fill=255)
def kubbe(d, x, y, R, f=255, e=.86): d.pieslice([cx + (x - R) * S, base - (y + R * e) * S, cx + (x + R) * S, base - (y - R * e) * S], 180, 360, fill=f)
cx = 590 * S
def cami(d):
    d.rectangle([cx - 96 * S, base - 40 * S, cx + 96 * S, base + 12 * S], fill=255); d.polygon(P((-70, 40), (70, 40), (58, 64), (-58, 64)), fill=255); d.rectangle([cx - 47 * S, base - 80 * S, cx + 47 * S, base - 62 * S], fill=255); kubbe(d, 0, 79, 47)
    for q in (-1, 1): kubbe(d, q * 56, 52, 27); kubbe(d, q * 82, 38, 17); d.rectangle([cx + q * 47 * S - 6 * S, base - 92 * S, cx + q * 47 * S + 6 * S, base - 60 * S], fill=255); kubbe(d, q * 47, 91, 7, e=1.3)
    for x in range(-150, 151, 25):
        if abs(x) > 96: kubbe(d, x, 14, 13); d.rectangle([cx + (x - 13) * S, base - 15 * S, cx + (x + 13) * S, base + 10 * S], fill=255)
    d.line([(cx, base - 118 * S), (cx, base - 134 * S)], fill=255, width=int(2.4 * S))
def minare(d, x, t, k=1.):
    a = lambda y, e: d.rectangle([cx + (x - e * k) * S, base - y * S, cx + (x + e * k) * S, base + 10 * S], fill=255); a(t * .80, 4.3); a(t * .55, 5.0)
    for y in (.52, .74): d.rectangle([cx + (x - 7.6 * k) * S, base - (t * y + 5) * S, cx + (x + 7.6 * k) * S, base - t * y * S], fill=255)
    d.polygon(P((x - 4.9 * k, t * .80), (x + 4.9 * k, t * .80), (x, t)), fill=255)
t_far = .47 + .10 * ss(base - 150 * S, base + 60 * S, yy)
kat(t_far + .05, tepe, .10, 1.2 * S)
def hepsi(d): cami(d); [minare(d, x, t, k) for x, t, k in ((-118, 176, 1), (118, 176, 1), (-166, 142, .9), (166, 142, .9))]
a = kat(t_far, hepsi, .0, .9 * S)
ust = np.clip(a - np.roll(a, int(5 * S), 0), 0, 1) * (np.roll(a, -int(4 * S), 0) > .5); im += .30 * ust * ss(0, 1, a) # kubbelerin üstünde kar
im += .016 * g(5, 2.0, 30, 500) * a

# --- karlı damlar: arkadan öne dört sıra ---
def evler(y0, bh, n, duvar, kar, pus, bula, seed):
    global im; q = np.random.default_rng(seed); xs = np.sort(q.uniform(-60, 1040, n)); D = Image.fromarray(np.uint8(np.clip(im, 0, 1) * 255)); d = ImageDraw.Draw(D); f = lambda v: int(255 * np.clip(v * (1 - pus) + .80 * pus, 0, 1))
    for x in xs:
        b = bh * q.uniform(.75, 1.5); e = bh * q.uniform(.85, 1.7); y = y0 + q.uniform(-.25, .25) * bh; c = duvar * q.uniform(.75, 1.25); hp = b * q.uniform(.22, .42); ov = e * .07; X0, X1, Yt = x - e / 2, x + e / 2, y - b
        d.rectangle([X0 * S, Yt * S, X1 * S, (y + bh * 2) * S], fill=f(c))
        for i in range(max(2, int(e / (bh * .30)))):
            for j in range(max(1, int(b / (bh * .42)))):
                wx = X0 + e * (i + .5) / max(2, int(e / (bh * .30))); wy = Yt + b * (.18 + j * .40); ww = bh * .055; wh = bh * .10; d.rectangle([(wx - ww) * S, (wy - wh * .2) * S, (wx + ww) * S, (wy + wh) * S], fill=f(c * .45 if q.random() > .10 else .86)); d.line([((wx - ww * 1.3) * S, (wy + wh) * S), ((wx + ww * 1.3) * S, (wy + wh) * S)], fill=f(kar), width=max(1, int(bh * .018 * S)))
        if q.random() < .6: d.polygon([((X0 - ov) * S, Yt * S), ((X1 + ov) * S, Yt * S), ((x + e * .22) * S, (Yt - hp) * S), ((x - e * .22) * S, (Yt - hp) * S)], fill=f(kar * q.uniform(.93, 1.03)))
        else: d.polygon([((X0 - ov) * S, Yt * S), ((X1 + ov) * S, Yt * S), (x * S, (Yt - hp * 1.25) * S)], fill=f(kar * q.uniform(.93, 1.03)))
        d.line([((X0 - ov) * S, (Yt + 1) * S), ((X1 + ov) * S, (Yt + 1) * S)], fill=f(c * .55), width=max(1, int(bh * .03 * S)))
        if q.random() < .7: bx = x + e * q.uniform(-.3, .3); d.rectangle([(bx - bh * .05) * S, (Yt - hp - bh * .16) * S, (bx + bh * .05) * S, (Yt - hp * .3) * S], fill=f(c * .8)); d.rectangle([(bx - bh * .065) * S, (Yt - hp - bh * .20) * S, (bx + bh * .065) * S, (Yt - hp - bh * .15) * S], fill=f(kar))
    im = np.asarray(D.filter(ImageFilter.GaussianBlur(bula))) / 255. if bula else np.asarray(D) / 255.
ust_im = im.copy(); evler(392, 20, 62, .44, .84, .34, .5 * S, 2); evler(415, 27, 50, .38, .87, .22, .4 * S, 3); evler(443, 36, 38, .30, .90, .10, .35 * S, 4)
im = np.where(yy < 340 * S, ust_im, im)

# --- su ---
su0 = 462 * S; su1 = 640 * S; v = ss(su0, su1, yy); dalga = g(8, 1.6, 8, 400); sert = np.asarray(Image.fromarray(np.uint8(128 + 40 * dalga.clip(-3, 3))).resize((w, h // 5)).resize((w, h)).filter(ImageFilter.GaussianBlur(1))) / 255. - .5
im = np.where(yy > su0, .37 - .10 * v + .16 * sert + .05 * np.exp(-((xx - cx) / (130 * S)) ** 2) * (1 - v), im)
im = np.where((yy > su0 - 5 * S) & (yy <= su0), .84, im)

# --- iskelede vapur ---
vx, vy = 330 * S, 560 * S; Q = lambda *q: [(vx + x * S, vy - y * S) for x, y in q]
kat(.13, lambda d: d.polygon(Q((-214, 20), (-226, 38), (196, 34), (214, 46), (188, -4), (-196, -4)), fill=255)); kat(.80, lambda d: d.polygon(Q((-226, 38), (196, 34), (214, 46), (213, 50), (196, 42), (-226, 44)), fill=255))
kat(.70, lambda d: d.rectangle([vx - 186 * S, vy - 76 * S, vx + 150 * S, vy - 42 * S], fill=255)); kat(.64, lambda d: d.rectangle([vx - 150 * S, vy - 108 * S, vx + 96 * S, vy - 80 * S], fill=255)); kat(.60, lambda d: d.rectangle([vx + 60 * S, vy - 136 * S, vx + 104 * S, vy - 110 * S], fill=255))
def cam(d):
    for i in range(19): x = -176 + i * 17; d.rectangle([vx + x * S, vy - 68 * S, vx + (x + 10) * S, vy - 54 * S], fill=255)
    for i in range(13): x = -142 + i * 18; d.rectangle([vx + x * S, vy - 102 * S, vx + (x + 11) * S, vy - 89 * S], fill=255)
    for i in range(3): d.rectangle([vx + (64 + i * 13) * S, vy - 131 * S, vx + (73 + i * 13) * S, vy - 120 * S], fill=255)
kat(.16, cam); kar = lambda d: [d.rectangle([vx + a * S, vy - c * S, vx + b * S, vy - e * S], fill=255) for a, b, c, e in ((-192, 156, 82, 75), (-156, 62, 114, 107), (54, 110, 142, 135), (102, 156, 82, 75))]; kat(.92, kar, 0, .8 * S)
kat(.17, lambda d: d.polygon(Q((-34, 108), (8, 108), (2, 178), (-28, 178)), fill=255)); kat(.78, lambda d: d.polygon(Q((-31, 140), (5, 140), (3, 156), (-30, 156)), fill=255)); kat(.9, lambda d: d.ellipse([vx - 29 * S, vy - 184 * S, vx + 3 * S, vy - 174 * S], fill=255))
kat(.20, lambda d: [d.line(Q((-120, 108), (-120, 206)), fill=255, width=int(3 * S)), d.line(Q((128, 78), (128, 168)), fill=255, width=int(2.6 * S)), d.line(Q((-120, 204), (-14, 178), (128, 166)), fill=255, width=max(1, int(1.1 * S)))])
# baca dumanı
dm = np.zeros((h, w)); 
for i in range(46): t = i / 45; x = vx + (-13 + 250 * t ** 1.25) * S; y = vy - (184 + 60 * t ** .7 + 7 * np.sin(i * 1.9)) * S; s = (7 + 34 * t) * S; dm = np.maximum(dm, np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * s * s)) * (1 - t) ** .8)
dm *= np.clip(.75 + .30 * g(12, 2.2, 8, 200), 0, 1); im = im * (1 - .62 * dm) + .42 * .62 * dm
yan = (yy > vy + 4 * S) & (yy < vy + 62 * S); im = np.where(yan, im * (1 - .45 * ss(vx - 230 * S, vx - 190 * S, xx) * ss(vx + 222 * S, vx + 180 * S, xx) * ss(vy + 62 * S, vy + 4 * S, yy)), im) # sudaki koyu yansıma

# --- rıhtım: kar, ayak izleri, fener, adam ---
ky = 640 * S + 10 * S * np.sin(xx / (170 * S)) + 5 * S * g(20, 2.6, 2, 20)[0][None, :]; ka = ss(-2 * S, 3 * S, yy - ky); ton = .86 + .030 * g(21, 2.4, 4, 120) - .05 * ss(640 * S, 760 * S, yy); im = im * (1 - ka) + ton * ka; im -= .16 * np.exp(-((yy - ky) / (3.2 * S)) ** 2)
iz = lambda d: [d.ellipse([(x - 7 * k) * S, (y - 2.8 * k) * S, (x + 7 * k) * S, (y + 2.8 * k) * S], fill=255) for x, y, k in [(770 - 9 * i + (6 if i % 2 else -6), 676 + 6.4 * i, .7 + .055 * i) for i in range(14)]]; kat(.60, iz, 0, .9 * S)
ax, ay = 786 * S, 672 * S; A = lambda *q: [(ax + x * S, ay - y * S) for x, y in q]
def adam(d): d.polygon(A((-15, 22), (-17, 62), (-9, 74), (9, 74), (17, 62), (15, 22)), fill=255); d.ellipse([ax - 8 * S, ay - 93 * S, ax + 8 * S, ay - 73 * S], fill=255); d.polygon(A((-11, 86), (11, 86), (8, 95), (-8, 95)), fill=255); d.polygon(A((-11, 24), (-2, 24), (-3, 0), (-10, 0)), fill=255); d.polygon(A((2, 24), (11, 24), (12, 1), (5, 1)), fill=255)
kat(.11, adam, 0, .5 * S); kat(.86, lambda d: [d.ellipse([ax - 9 * S, ay - 98 * S, ax + 9 * S, ay - 92 * S], fill=255), d.polygon(A((-16, 66), (-8, 75), (8, 75), (16, 66), (8, 71), (-8, 71)), fill=255)], 0, .7 * S)
fx = 902 * S; kat(.12, lambda d: [d.rectangle([fx - 3.4 * S, 392 * S, fx + 3.4 * S, 690 * S], fill=255), d.rectangle([fx - 7 * S, 640 * S, fx + 7 * S, 692 * S], fill=255), d.line([(fx, 398 * S), (fx - 34 * S, 388 * S)], fill=255, width=int(4 * S)), d.polygon([(fx - 46 * S, 392 * S), (fx - 24 * S, 392 * S), (fx - 29 * S, 404 * S), (fx - 41 * S, 404 * S)], fill=255)], 0, .4 * S); kat(.94, lambda d: [d.ellipse([fx - 48 * S, 383 * S, fx - 22 * S, 393 * S], fill=255), d.ellipse([fx - 15 * S, 681 * S, fx + 15 * S, 697 * S], fill=255)], 0, .8 * S)

# --- yağan kar, mercek, film ---
for n, e, b, al in ((1500, 1.1, .7, .55), (420, 2.3, 1.3, .60), (80, 5.2, 3.2, .50)):
    L = Image.new('L', (w, h), 0); d = ImageDraw.Draw(L); [d.line([(x, y), (x + e * 1.2 * S, y + e * 2.4 * S)], fill=255, width=max(1, int(e * S))) for x, y in zip(r.uniform(0, w, n), r.uniform(0, h, n))]; a = np.asarray(L.filter(ImageFilter.GaussianBlur(b * S))) / 255. * al; im = im * (1 - a) + .95 * a
im *= 1 - .20 * ss(.55, 1.05, np.hypot((xx / w - .5) * 1.1, yy / h - .5) * 1.35); im += .022 * r.standard_normal((h, w))
im = np.clip((im - .12) / .80, 0, 1); im = im * im * (3 - 2 * im) * .55 + im * .45

# --- baskı: 45 derece nokta, kâğıda mürekkep ---
def baski(): # dönüş: 0..255 RGB, W x H
    k = im.reshape(H, K, W, K).mean((1, 3)); T = 3.0; X, Y = np.meshgrid((np.arange(w) + .5) / K, (np.arange(h) + .5) / K); u, v2 = (X + Y) / 1.41421, (X - Y) / 1.41421; ek = (np.cos(u * 2 * np.pi / T) * np.cos(v2 * 2 * np.pi / T)).reshape(H, K, W, K); nokta = (ss(-.30, .30, im.reshape(H, K, W, K) - .5 - .42 * ek)).mean((1, 3))
    t = np.clip(k * .87 + nokta * .13, 0, 1); ink = np.array([38, 35, 31.]); kag = np.array([212, 203, 182.]); return np.uint8(ink + (kag - ink) * (t[..., None] ** 1.05))
if __name__ == '__main__':
    o = baski()
    if sys.argv[1] == '--dene': Image.fromarray(np.uint8(np.clip(im, 0, 1) * 255)).resize((1000, 760), Image.LANCZOS).save(sys.argv[2].replace('.png', '_ham.png')); Image.fromarray(o).save(sys.argv[2])
    else:
        A_ = json.loads(re.search(r'ATLAS = (\{.*\});', open(os.path.join(HERE, '../../game/src/world/atlas.js')).read()).group(1)); x, y = A_['gazete'][:2]; p = Image.open(sys.argv[1]).convert('RGBA'); p.paste(Image.fromarray(o).convert('RGBA'), (x + YER[0], y + YER[1])); p.save(sys.argv[1]); print('fotoğraf basıldı')
