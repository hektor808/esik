# Halılar (geyikli duvar halısı, kilim, paspaslar), balıksırtı parke, rulo desen, tül, perde
import os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from common import *
N=1024
OUT=sys.argv[1]; which=sys.argv[2:] or ['rugs','parquet','roller','tulle','sky']
C=lambda h: tuple(int(h[i:i+2],16) for i in (1,3,5))
def weave_up(im,k,seed=1,amp=.16): # küçük deseni ilmek dokusuyla büyüt
    a=np.asarray(im.convert('RGB')).astype(float)/255; h,w,_=a.shape; r=R(seed); a=a*(1+.10*r.standard_normal((h,w,1))*.6); a=np.repeat(np.repeat(a,k,0),k,1); yy,xx=np.mgrid[0:h*k,0:w*k]
    t=(np.abs(np.sin(np.pi*(xx+.5)/k))**.6)*(np.abs(np.sin(np.pi*(yy+.5+((xx//k)%2)*k/2)/k))**.6); a=a*(1-amp+amp*1.3*t[...,None]); n=nd.gaussian_filter(r.standard_normal((h*k,w*k)),14); n/=n.std(); a*=(1+.05*n[...,None]); return np.clip(a,0,1)
def deer():
    W,H=300,200; S=4; im=Image.new('RGB',(W*S,H*S),C('#5d6f72')); d=ImageDraw.Draw(im); q=lambda *p:[(x*S,y*S) for x,y in p]
    for y in range(0,110): t=y/110; c=tuple(int(a+(b-a)*t) for a,b in zip(C('#41525c'),C('#c9a065'))); d.rectangle([0,y*S,W*S,(y+1)*S],fill=c)
    d.ellipse([210*S,38*S,236*S,64*S],fill=C('#e8cf95'))
    d.polygon(q((0,110),(0,70),(34,44),(58,66),(88,30),(124,74),(150,56),(186,86),(222,62),(262,88),(300,66),(300,110)),fill=C('#3d4b45')); d.polygon(q((72,46),(88,30),(101,46),(94,50),(86,43),(80,52)),fill=C('#d8d2be')); d.polygon(q((24,52),(34,44),(43,53),(35,51)),fill=C('#d8d2be'))
    d.rectangle([0,104*S,W*S,134*S],fill=C('#6f8b8d'))
    for i in range(16): y=107+i*1.7; x=R(i).uniform(0,260); d.line(q((x,y),(x+R(i+50).uniform(14,50),y)),fill=C('#9bb0a8'),width=3)
    d.polygon(q((0,128),(60,120),(140,130),(220,122),(300,130),(300,200),(0,200)),fill=C('#4a4a22')); d.polygon(q((0,150),(90,140),(190,152),(300,146),(300,200),(0,200)),fill=C('#35381b'))
    def tree(x,b,h,c): 
        d.rectangle([(x-1.6)*S,(b-h*.3)*S,(x+1.6)*S,b*S],fill=C('#2a1a10'))
        for i in range(6): w=h*.30*(1-i/7); y=b-h*.18-i*h*.135; d.polygon(q((x-w,y),(x+w,y),(x,y-h*.26)),fill=c)
    for x,b,h in [(18,150,86),(44,142,64),(278,148,92),(252,140,66),(6,142,58),(294,140,60)]: tree(x,b,h,C('#1f3022'))
    def stag(x,y,s,f=1,c='#7a4520',ant=True):
        P=lambda *p:[((x+f*a*s)*S,(y-b*s)*S) for a,b in p]; c1=C(c); dk=C('#43230f'); lt=C('#c79f6a')
        d.polygon(P((-22,26),(-20,36),(-8,38),(8,36),(17,40),(24,52),(31,50),(28,38),(22,26),(14,21),(-4,20),(-16,20)),fill=c1)     # gövde, boyun
        d.polygon(P((23,50),(26,58),(34,60),(44,54),(44,51),(34,50),(30,47)),fill=c1); d.polygon(P((25,57),(19,62),(24,60)),fill=c1); d.polygon(P((-22,35),(-27,30),(-21,29)),fill=lt)
        for a,b,e in [(-19,0,-1),(-13,0,2),(11,0,0),(17,0,3)]: d.polygon(P((a-3,24),(a+4,24),(a+1.6+e*.4,12),(a+1.4+e,0),(a-1.2+e,0),(a-1+e*.3,12)),fill=dk if e in(2,3) else c1)
        d.polygon(P((-10,21),(8,22),(12,24),(-12,24)),fill=lt)
        if ant:
            for o in (0,5):
                d.line(P((27+o*.4,59),(22+o,68),(24+o,78),(32+o,86)),fill=dk,width=int(2.0*S*s))
                for a,b,a2,b2 in [(22,68,30,73),(24,77,16,84),(25,80,33,79)]: d.line(P((a+o,b),(a2+o,b2)),fill=dk,width=int(1.6*S*s))
    stag(120,176,1.05); stag(204,172,.82,-1,'#8a5a30',False); stag(168,160,.55,1,'#8a5a30',False)
    im=im.resize((W,H),Image.LANCZOS); b=Image.new('RGB',(W+44,H+44),C('#5c1713')); d=ImageDraw.Draw(b)
    d.rectangle([5,5,W+38,H+38],outline=C('#c39a55'),width=2); d.rectangle([17,17,W+26,H+26],outline=C('#c39a55'),width=2)
    for x in range(12,W+34,11):
        for y in (12,H+31): d.polygon([(x-3,y),(x,y-3),(x+3,y),(x,y+3)],fill=C('#d8b874'))
    for y in range(12,H+34,11):
        for x in (12,W+31): d.polygon([(x-3,y),(x,y-3),(x+3,y),(x,y+3)],fill=C('#d8b874'))
    b.paste(im,(22,22)); return b.quantize(28,dither=Image.Dither.FLOYDSTEINBERG).convert('RGB')
def kilim(w,h,pal,seed=3):
    im=Image.new('RGB',(w,h),C(pal[0])); d=ImageDraw.Draw(im); y=0; r=R(seed); k=0
    while y<h:
        t=k%6; bh=[6,26,6,40,6,26][t]; c=C(pal[1+(k%(len(pal)-1))])
        if t in(0,2,4): d.rectangle([0,y,w,y+bh],fill=c); d.line([0,y+bh//2,w,y+bh//2],fill=C(pal[-1]),width=2)
        else:
            d.rectangle([0,y,w,y+bh],fill=C(pal[0] if t==3 else pal[2])); n=bh//2; st=bh+6
            for x in range(-st,w+st,st):
                cx=x+st//2
                for q in range(n,0,-2): col=C(pal[1+((q//6)+k)%(len(pal)-1)]); d.polygon([(cx-q,y+n),(cx,y+n-q),(cx+q,y+n),(cx,y+n+q)],fill=col)
        y+=bh; k+=1
    for x in range(0,w,8): d.line([(x,0),(x,3)],fill=C('#d9cbb0')); d.line([(x,h-4),(x,h)],fill=C('#d9cbb0'))
    return im
def rubber(h=224,w=340): # oluklu kauçuk: kabartılar, kalkık kenar, kuruyan kar suyunun tuz izleri, basılmış orta
    yy,xx=np.mgrid[0:h,0:w].astype(float); g=noise(512,90,2.2,2,60)[:h,:w]; f=noise(512,91,1.0,30,250)[:h,:w]; d=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy)); u=(xx+yy)/9.; v=(xx-yy)/9.; rib=np.clip(1-np.abs((u%1)-.5)*3.2,0,1)*(np.floor(v)%2==0)+np.clip(1-np.abs((v%1)-.5)*3.2,0,1)*(np.floor(u)%2==0)
    a=.125+.085*ss(.1,.9,rib)+.012*f; a=np.where(d<9,.17+.05*ss(0,3,d)*ss(9,6,d)+.01*f,a); mid=np.exp(-(((xx-w/2)/95)**2+((yy-h/2)/58)**2)); a*=1-.16*mid; salt=ss(.55,1.5,g+.35*f)*(.35+.65*mid)*ss(6,26,d); ring=ss(.25,.55,g)*ss(.95,.6,g)*.5; c=a[...,None]*np.array([1.,.985,.97]); c=c+(np.array([.40,.385,.36])-c)*np.clip(.55*salt+.22*ring*ss(6,26,d),0,1)[...,None]; return np.clip(c,0,1)
def rugs():
    A=np.zeros((1024,1024,3)); put=lambda a,x,y: A.__setitem__((slice(y,y+a.shape[0]),slice(x,x+a.shape[1])),a)
    d=weave_up(deer(),2,1); put(d,0,0); print('geyik',d.shape)                                   # 688x488
    k=weave_up(kilim(160,250,['#5b1a17','#1e2a45','#c8a15a','#2e4a3a','#8f3a22','#d9cbb0']),2,2); put(k,696,0); print('kilim',k.shape) # 320x500
    def mat(w,h,f): return weave_up(f(w,h),2,5,.30)
    def coir(w,h): im=Image.new('RGB',(w,h),C('#7a5a34')); dd=ImageDraw.Draw(im); dd.rectangle([5,5,w-6,h-6],outline=C('#3a2412'),width=4); return im
    def hos(w,h): # şablonla basılmış iki satır; ortası basıla basıla aşınmış
        im=Image.new('L',(w,h),0); dd=ImageDraw.Draw(im); dd.rectangle([5,5,w-6,h-6],outline=255,width=3); dd.rectangle([11,11,w-12,h-12],outline=255,width=1)
        for t,y in (('HOŞ',48),('GELDİNİZ',86)):
            fs=[stencil(c,25) for c in t]; g=2; L=sum(f.getlength(c) for c,f in zip(t,fs))+g*(len(t)-1); x=(w-L)/2
            for c,f in zip(t,fs): dd.text((x,y),c,font=f,fill=255,anchor='ls'); x+=f.getlength(c)+g
        yy,xx=np.mgrid[0:h,0:w]; m=np.asarray(im)/255.*np.clip(1.02-.34*np.exp(-(((xx-w/2)/46)**2+((yy-h*.62)/30)**2))+.16*noise(256,33,1.6,4,128)[:h,:w],.35,1); a=np.array(C('#7a5a34'))*(1-m[...,None])+np.array(C('#2a180c'))*m[...,None]; return Image.fromarray(a.astype(np.uint8))
    def strip(pal):
        def f(w,h): im=Image.new('RGB',(w,h)); dd=ImageDraw.Draw(im); [dd.rectangle([i*w//22,0,(i+1)*w//22,h],fill=C(pal[i%len(pal)])) for i in range(22)]; return im
        return f
    ms=[coir,hos,strip(['#7c2b22','#d2b98a','#2b4038','#d2b98a','#9a6a2c']),strip(['#31405e','#b9b09a','#31405e','#7a2420'])]
    for i,f in enumerate(ms): a=mat(170,112,f); put(a,(i%3)*342,508+(i//3)*228)
    put(rubber(),342,736)
    cv=np.ones((228,340,3))*np.array([.70,.66,.56]); put(cv,684,736)  # düz keten
    Image.fromarray(dith(A)).save(f'{OUT}/rugs.webp',quality=86,method=6)
def parquet(): # balıksırtı, 1 m karo
    n=N; yy,xx=np.mgrid[0:n,0:n]; L,Wd=256,64 # 25 x 6.25 cm
    col=np.zeros((n,n,3)); hh=np.zeros((n,n)); rr=np.zeros((n,n)); r=R(71); a0=lin('#6b3f1f'); b0=lin('#a8713d')
    fib=noise(n,72,1.0,10,400,ax=1,ay=22); fibT=fib.T; big=noise(n,73,2.2,1,12)
    # klasik balıksırtı: (i,j) adımları W boyunca kayar
    P=L*2; lab=np.zeros((n,n),int)-1; ori=np.zeros((n,n),int); u=np.zeros((n,n)); v=np.zeros((n,n)); idx=0
    for i in range(-24,40):
        for j in range(-6,10):
            x0=i*Wd+j*L*2*0; 
    # döşenebilir basit hasır-balıksırtı: 4 tahta x 4 tahta bloklar
    bx,by=xx//L,yy//L; H_=((bx+by)%2==0); k=np.where(H_,yy//Wd,xx//Wd); lab=(bx*64+by*16+k%4).astype(int)
    u=np.where(H_,xx%L,yy%L); v=np.where(H_,yy%Wd,xx%Wd); tone=r.uniform(0,1,lab.max()+1)[lab]; f=np.where(H_,fib.T,fib); ring=np.sin(v*.16+tone*40+f*1.1+np.sin(u*.012+tone*9)*2.2)
    k_=np.clip(.30+.42*tone+.13*f+.10*ring,0,1.2); col=lerp(a0,b0,k_[...,None]); e=np.minimum(np.minimum(v,Wd-1-v),np.minimum(u,L-1-u)); gap=np.exp(-(e/1.6)**2); col*=(1-.80*gap)[...,None]; wear=ss(-.5,2,big); col*=(1-.14*wear)[...,None]
    h=-.0012*gap+.00010*f+.0006*(r.uniform(-1,1,lab.max()+1)[lab]); rough=.34+.20*gap+.05*f+.16*wear+.05*r.uniform(-1,1,lab.max()+1)[lab]
    save_rgb(f'{OUT}/parquet_c.webp',col,84); save_nr(f'{OUT}/parquet_n.webp',h,1024,rough,82)
def roller(): # desenli rulo boya: solgun gül tonu üzerine kirli altın küçük çiçek
    n=N; im=Image.new('L',(n*2,n*2),0); d=ImageDraw.Draw(im)
    def flower(cx,cy,s):
        for dx in(-2*n,0,2*n):
            for dy in(-2*n,0,2*n):
                X,Y=cx+dx,cy+dy
                for i in range(6): a=i/6*6.283+.3; d.ellipse([X+np.cos(a)*s*.62-s*.36,Y+np.sin(a)*s*.62-s*.36,X+np.cos(a)*s*.62+s*.36,Y+np.sin(a)*s*.62+s*.36],fill=235)
                d.ellipse([X-s*.2,Y-s*.2,X+s*.2,Y+s*.2],fill=0)
                for m in(-1,1):
                    pts=[(X+m*(s*.9+t*s*2.1),Y+s*.9*np.sin(t*2.6)*(-1)+t*s*.9) for t in np.linspace(0,1,14)]; d.line(pts,fill=210,width=max(2,int(s*.13)))
                    for t in(.35,.6,.85): px,py=pts[int(t*13)]; d.ellipse([px-s*.26,py-s*.15,px+s*.26,py+s*.15],fill=215)
    st=n*2//8
    for i in range(8):
        for j in range(8): flower((i+.5*(j%2))*st+st*.25,j*st+st*.5,st*.13)
    m=np.asarray(im.resize((n,n),Image.BOX)).astype(float)/255; m*=ss(-1.6,.2,noise(n,81,1.5,6,300))*(.75+.25*ss(-1,1,noise(n,82,2.,1,10)))
    base=lin('#b59a84')*(1+.05*noise(n,83,2.6,1,20)[...,None]+.02*noise(n,84,.8,60,400)[...,None]); g=lin('#8a6a3a'); c=lerp(base,g,(m*.62)[...,None]); cr=noise(n,85,2.2,2,60); c*=(1-.10*ss(.8,2.2,cr))[...,None]
    save_rgb(f'{OUT}/roller_c.webp',c*.9,84)
def tulle(): # alfa = iplik; ince ağ üstüne dal ve çiçek işlemesi
    n=512; yy,xx=np.mgrid[0:n,0:n]; p=8; net=np.maximum(np.abs(np.cos(np.pi*(xx+yy)/p))**8,np.abs(np.cos(np.pi*(xx-yy)/p))**8)*.42
    K=4; im=Image.new('L',(n*K,n*K),0); d=ImageDraw.Draw(im); c=lambda x,y,r,f: [d.ellipse([(x+ox-r)*K,(y+oy-r)*K,(x+ox+r)*K,(y+oy+r)*K],fill=f) for ox in(-n,0,n) for oy in(-n,0,n)]
    def leaf(x,y,a,l,w,f):
        pts=[]; 
        for i in range(13): t=i/12; pts.append((t*l,np.sin(np.pi*t)**.8*w))
        for i in range(12,-1,-1): t=i/12; pts.append((t*l,-np.sin(np.pi*t)**.8*w))
        ca,sa=np.cos(a),np.sin(a)
        for ox in(-n,0,n):
            for oy in(-n,0,n): d.polygon([((x+ox+u*ca-v*sa)*K,(y+oy+u*sa+v*ca)*K) for u,v in pts],fill=f)
    def flower(x,y,r,rot):
        for i in range(5): a=rot+i/5*6.283; leaf(x+np.cos(a)*r*.18,y+np.sin(a)*r*.18,a,r,r*.36,205)
        for i in range(5): a=rot+i/5*6.283; leaf(x+np.cos(a)*r*.35,y+np.sin(a)*r*.35,a,r*.5,r*.10,120)
        c(x,y,r*.20,255)
    for bx,by,m in((128,128,1),(384,384,-1)): # dalgalı dal
        pr=None
        for i in range(61):
            t=i/60; x=bx+m*np.sin(t*6.283)*46; y=by-128+t*256
            if pr is not None: [d.line([((pr[0]+ox)*K,(pr[1]+oy)*K),((x+ox)*K,(y+oy)*K)],fill=215,width=int(3.4*K)) for ox in(-n,0,n) for oy in(-n,0,n)]
            pr=(x,y)
            if i%10==5: s=1 if (i//10)%2 else -1; leaf(x,y,(0 if s>0 else np.pi)+.5*s*m,34,9,190)
        flower(bx+m*46,by-64,40,.3); flower(bx-m*46,by+64,30,.9)
    r=R(3)
    for i in range(8):
        for j in range(8):
            x,y=32+i*64,32+j*64
            if min(abs(x-128),abs(x-384))>70: c(x,y,4.5,225)
    fl=np.asarray(im.resize((n,n),Image.BOX)).astype(float)/255; a=np.clip(np.maximum(net,fl*.92)+.07,0,1); rgb=np.ones((n,n,3))*.93
    Image.fromarray(np.dstack([dith(rgb),dith(a[...,None])])).save(f'{OUT}/tulle.webp',quality=84,alpha_quality=88,method=6)
def sky(): # pencereden: karlı çatılar, minare, bacalar. R: gece parlaklığı, G: kar/çatı maskesi, B: pencere ışığı
    W,H=1024,512; im=np.zeros((H,W,3)); lay=[]; r=R(91); yy,xx=np.mgrid[0:H,0:W]
    base=.30+.22*(yy/H)+.03*nd.gaussian_filter(r.standard_normal((H,W)),(18,60),mode='wrap')*60; A=base.copy(); wn=np.zeros((H,W)); sn=np.zeros((H,W))
    for L,(y0,amp,dk) in enumerate([(300,40,.20),(345,55,.13),(400,70,.075)]):
        x=-40
        while x<W:
            w=int(r.uniform(60,150)*(1+.35*L)); top=int(y0-r.uniform(0,amp)); pitch=r.random()<.6; 
            for X in range(max(0,x),min(W,x+w)):
                t=(X-x)/w; ty=top-(int((1-abs(t*2-1))*w*.24) if pitch else 0); A[ty:,X]=dk; sn[ty:,X]=0; s=int(7+4*L); A[ty:ty+s,X]=.62-.10*L; sn[ty:ty+s,X]=1
            for _ in range(int(r.integers(1,3))): cx=int(x+r.uniform(.2,.8)*w); cw=int(6+4*L); 
            if 0<cx<W-cw: ct=top-int(w*.20)-14-6*L; A[ct:top,cx:cx+cw]=dk*1.1; A[ct-4:ct+2,cx-1:cx+cw+1]=.66-.1*L; sn[ct-4:ct+2,cx-1:cx+cw+1]=1
            for j in range(1+L):
                for i in range(int(w/(18+6*L))):
                    wx=x+10+i*(18+6*L); wy=top+26+12*L+j*(30+8*L)
                    if wy<H-20 and 0<wx<W-12 and r.random()<.045: wn[wy:wy+9+3*L,wx:wx+6+2*L]=r.uniform(.5,1)
            x+=w+int(r.uniform(-6,10))
        if L==0: # minare ve kubbe
            mx=690; A[120:330,mx:mx+11]=.17; A[176:184,mx-4:mx+15]=.17; A[172:176,mx-4:mx+15]=.6
            for k in range(50): A[120-k,mx+5-int((50-k)*.11):mx+6+int((50-k)*.11)]=.17
            yy2,xx2=np.ogrid[0:H,0:W]; dm=((xx2-770)**2/62**2+(yy2-300)**2/50**2)<1; A[dm]=.17; rim=dm&~(((xx2-770)**2/62**2+(yy2-306)**2/50**2)<1); A[rim]=.6
    A=nd.gaussian_filter(A,.8); im=np.dstack([A,nd.gaussian_filter(sn,.8),nd.gaussian_filter(wn,1.0)]); save_rgb(f'{OUT}/sky.webp',im,84,False)
import glob
def stencil(c,n): # Saira Stencil One (atlas.mjs ile aynı @fontsource klasörü: FONTSOURCE=.../node_modules); yoksa sistemdeki kalın yazı
    from PIL import ImageFont; d=os.environ.get('FONTSOURCE',''); f=f"{d}/@fontsource/saira-stencil-one/files/saira-stencil-one-{'latin' if ord(c)<256 else 'latin-ext'}-400-normal.woff2"
    return ImageFont.truetype(f if d and os.path.exists(f) else FONT,n)
FONT=(glob.glob('/usr/share/fonts/**/*Bold*.ttf',recursive=True)+glob.glob(str(__import__('pathlib').Path(sys.prefix)/'lib/python3*/site-packages/**/DejaVuSans-Bold.ttf'),recursive=True)+[''])[0]
for w in which: globals()[w](); print(w)
