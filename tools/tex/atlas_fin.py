# signs.png -> signs.webp (rgb: kenar taşırmalı, doğrusal sqrt yerine sRGB; alfa ayrı kalır). Önce: leke.py signs.png, foto.py signs.png. Sonra: ayir.py signs.webp
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy(); a=im[...,3]
i=nd.distance_transform_edt(a<8,return_distances=False,return_indices=True); rgb=im[...,:3][i[0],i[1]]; rgb[a>=8]=im[...,:3][a>=8]
Image.fromarray(np.dstack([rgb,a])).save(sys.argv[2],quality=86,alpha_quality=92,method=6,exact=True)
import os; print(sys.argv[2],os.path.getsize(sys.argv[2])//1024,'KB')
