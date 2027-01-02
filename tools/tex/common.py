import numpy as np
from PIL import Image
from scipy import ndimage as nd
R=np.random.default_rng
def noise(n, seed, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0):
    """Döşenebilir 1/f^beta gürültü (ortalama 0, sapma 1). ax/ay: yönlü esnetme."""
    hi=hi or n/2; r=R(seed); f=np.fft.fft2(r.standard_normal((n,n)))
    fy=np.fft.fftfreq(n)[:,None]*n*ay; fx=np.fft.fftfreq(n)[None,:]*n*ax; k=np.sqrt(fx*fx+fy*fy); k[0,0]=1
    w=k**(-beta/2)*(k>=lo)*np.exp(-(k/hi)**4); w[0,0]=0; a=np.fft.ifft2(f*w).real; return (a-a.mean())/a.std()
def blur(a,s): return nd.gaussian_filter(a,s,mode='wrap')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def normal(h, k): # h: metre/teksel oranlı yükseklik
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*k
    l=1/np.sqrt(dx*dx+dy*dy+1); return -dx*l, dy*l   # +y yukarı
def srgb(a): a=np.clip(a,0,1); return np.where(a<=0.0031308,a*12.92,1.055*a**(1/2.4)-0.055)
def lin(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def dith(a,seed=9): return np.clip(np.floor(a*255+R(seed).random(a.shape)),0,255).astype(np.uint8)
def save_rgb(p,a,q=86,lin_in=True): Image.fromarray(dith(srgb(a) if lin_in else a)).save(p,quality=q,method=6)
def save_rgba(p,a,al,q=86): Image.fromarray(np.dstack([dith(srgb(a)),np.round(np.clip(al,0,1)*255).astype(np.uint8)]),'RGBA').save(p,quality=q,method=6,exact=True)
def save_nr(p,h,k,rough,q=88): nx,ny=normal(h,k); save_rgb(p,np.stack([nx*.5+.5,ny*.5+.5,np.clip(rough,0,1)],-1),q,False)
