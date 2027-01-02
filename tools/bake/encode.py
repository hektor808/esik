# out.bin -> assets/lm/<modül>.webp (gri, 3x2 kanal + 2 renk + AO = 3x3 karo) ve <modül>.json (köşe ışığı)
import re, sys, json, base64, numpy as np
from PIL import Image
from scipy import ndimage as nd
import oidn
name, src, dst = sys.argv[1:4]; q=int(sys.argv[4]) if len(sys.argv)>4 else 88
EMAX=2.0; GAM=3.0
with open(src,'rb') as f:
    S,nvl,NF,_=np.fromfile(f,np.int32,4); d=np.fromfile(f,np.float32,S*S*NF).reshape(S,S,NF); v=np.fromfile(f,np.float32,nvl*NF).reshape(nvl,NF)
NC=(NF-2)//3
import os
if os.environ.get('MERGE'): # ikinci pişirmeden tek kanal al
    with open(os.environ['MERGE'],'rb') as f:
        np.fromfile(f,np.int32,4); d2=np.fromfile(f,np.float32,S*S*NF).reshape(S,S,NF); v2=np.fromfile(f,np.float32,nvl*NF).reshape(nvl,NF); d[...,12:15]=d2[...,12:15]; v[:,12:15]=v2[:,12:15]
ok=(d[...,NF-1]>0.5)
VLONLY=bool(os.environ.get('SHEET')) # yalnız köşe ışığı (inmiş örtü)
def fill(a):  # geçersiz/boş teksellere en yakın geçerliyi yay
    i=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); return a[i[0],i[1]]
lum=lambda c:c@np.array([0.2126,0.7152,0.0722],np.float32)
den=[]
for c in range(NC if not VLONLY else 0):
    im=fill(d[...,c*3:c*3+3]); im=oidn.denoise(np.clip(im,0,64)); den.append(np.maximum(im,0))
enc=lambda e:np.clip((e/EMAX),0,1)**(1/GAM)
if not VLONLY:
    ao=fill(d[...,NC*3:NC*3+1]); ao=oidn.denoise(np.repeat(ao,3,2))[...,0]
    tiles=[enc(lum(x)) for x in den]
    tot=sum(den[:5]); Y=np.maximum(lum(tot),1e-5); cr=np.clip(tot[...,0]/Y*0.5,0,1); cb=np.clip(tot[...,2]/Y*0.5,0,1)
    # tamamen karanlık yerde renk tanımsızdır (0/0 yeşile çalar): en yakın aydınlık yerin rengini al
    dk=Y<3e-4
    if dk.any() and not dk.all():
        i=nd.distance_transform_edt(dk,return_distances=False,return_indices=True); cr=cr[i[0],i[1]]; cb=cb[i[0],i[1]]
    # renk sapması yavaş değişir: gürültüyü yumuşat
    cr=nd.gaussian_filter(cr,1.0); cb=nd.gaussian_filter(cb,1.0)
    tiles+= [cr,cb,np.clip(ao,0,1)]
    at=np.zeros((S*3,S*3),np.float32)
    for i,t in enumerate(tiles): at[(i//3)*S:(i//3+1)*S,(i%3)*S:(i%3+1)*S]=t
    rng=np.random.default_rng(1); im=Image.fromarray(np.clip(at*255+rng.random(at.shape),0,255).astype(np.uint8),'L').convert('RGB')
    im.save(f'{dst}/{name}.webp',quality=q,method=6)
# köşe ışığı
def smooth(x): return x
vv=np.zeros((nvl,12),np.uint8)
L=[v[:,c*3:c*3+3] for c in range(NC)]
for c in range(NC): vv[:,c]=np.round(enc(lum(L[c]))*255)
def vfill(y,x,lim=300): # karanlık köşeler: dizide en yakın aydınlık köşenin rengi, uzaksa ortalama
    g=np.flatnonzero(y>=3e-4); q=np.arange(len(y)); j=np.clip(np.searchsorted(g,q),1,len(g)-1); n=np.where(q-g[j-1]<g[j]-q,g[j-1],g[j]); d=np.abs(n-q); o=x[n]; o[d>lim]=x[g].mean(); return np.where(y>=3e-4,x,o)
T=sum(L[:5]); Yv=lum(T); Y=np.maximum(Yv,1e-5); vv[:,6]=np.round(vfill(Yv,np.clip(T[:,0]/Y*.5,0,1))*255); vv[:,7]=np.round(vfill(Yv,np.clip(T[:,2]/Y*.5,0,1))*255); vv[:,8]=np.round(np.clip(v[:,NC*3],0,1)*255)
try: IZ={'iz':int(open(re.sub(r'\.out$','.bin.iz',sys.argv[2])).read())} # geometrinin parmak izi (export.mjs)
except OSError: IZ={}
json.dump({'n':int(nvl),'size':int(S),**IZ,'vl':base64.b64encode(vv[:,:9].tobytes()).decode()},open(f'{dst}/{name}.json','w'))
if VLONLY: print(name,nvl,'köşe'); sys.exit()
print(name,'webp',os.path.getsize(f'{dst}/{name}.webp')//1024,'KB json',os.path.getsize(f'{dst}/{name}.json')//1024,'KB', 'maks',[round(float(lum(x).max()),2) for x in den],'ort',[round(float(lum(x)[ok].mean()),4) for x in den])
