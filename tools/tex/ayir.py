# Saydamlığı olan dokuyu iki opak dosyaya ayırır: python ayir.py game/assets/tex/signs.webp ...
# WebKit (Safari, bütün iPhone tarayıcıları) saydamlığı 0 olan pikselin rengini siler; renk ile saydamlık ayrı durup ekran kartında birleşir (Building.texture).
# Kayıplı renk katmanı yeniden sıkıştırılmaz, webp kabından olduğu gibi alınır: x.webp -> x.webp (renk) + x_a.webp (kayıpsız gri)
import sys, struct, io, os
import numpy as np
from PIL import Image
for p in sys.argv[1:]:
    b = open(p, 'rb').read(); assert b[:4] == b'RIFF' and b[8:12] == b'WEBP', p
    at, K = 12, {}
    while at < len(b): k, n = b[at:at + 4], struct.unpack('<I', b[at + 4:at + 8])[0]; K[k] = b[at + 8:at + 8 + n]; at += 8 + n + (n & 1)
    if b'ALPH' not in K or b'VP8 ' not in K: print(p, 'ayrılacak saydamlık yok'); continue
    im = Image.open(io.BytesIO(b)).convert('RGBA'); v = K[b'VP8 ']; c = b'VP8 ' + struct.pack('<I', len(v)) + v + (b'\0' if len(v) & 1 else b''); renk = b'RIFF' + struct.pack('<I', 4 + len(c)) + b'WEBP' + c
    a = np.asarray(im)[..., 3]; q = p[:-5] + '_a.webp'; Image.fromarray(a, 'L').convert('RGB').save(q, 'WEBP', lossless=True, quality=100, method=6, exact=True)
    assert (np.asarray(Image.open(q).convert('RGB'))[..., 0] == a).all() and (np.asarray(Image.open(io.BytesIO(renk)).convert('RGB')) == np.asarray(im)[..., :3]).all(), 'birleşince aynı değil'
    open(p, 'wb').write(renk); print(os.path.basename(p), len(b) // 1024, 'KB ->', len(renk) // 1024, '+', os.path.getsize(q) // 1024, 'KB')
