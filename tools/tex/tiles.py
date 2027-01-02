import sys, numpy as np
from PIL import Image, ImageDraw
from common import *
OUT=sys.argv[1]; which=sys.argv[2:] or ['terrazzo','paint','plaster','wood','grunge','weave']
N=1024
def terrazzo():
    SS=2; n=N*SS; r=R(4); base=Image.new('L',(n,n),0); col=np.zeros((n,n,3),np.float32); occ=np.zeros((n,n),bool)
    pal=[('#2a2826',.24),('#d9d2c2',.25),('#8d8478',.17),('#7a4a34',.13),('#a98a5c',.10),('#4a5148',.06),('#b9b2a6',.05)]
    P=np.array([p for _,p in pal]); P/=P.sum(); C=[lin(c) for c,_ in pal]
    sizes=np.concatenate([r.uniform(15,27,150),r.uniform(8,15,700),r.uniform(4,8,2600),r.uniform(1.6,4,9000)])*SS/2*1.0
    idm=np.zeros((n,n),np.int32); k=0; cols=[np.zeros(3)]
    for s in sizes:
        m=int(s*1.7)+3
        for _ in range(7):
            cx,cy=r.integers(0,n,2); yy=(np.arange(cy-m,cy+m))%n; xx=(np.arange(cx-m,cx+m))%n
            im=Image.new('L',(2*m,2*m),0); K=r.integers(5,9); a=np.sort(r.random(K)+np.arange(K))/K*2*np.pi; rr=s*r.uniform(.62,1.12,K); e=r.uniform(.6,1.,1)[0]; th=r.uniform(0,np.pi)
            x=np.cos(a)*rr; y=np.sin(a)*rr*e; X=x*np.cos(th)-y*np.sin(th)+m; Y=x*np.sin(th)+y*np.cos(th)+m
            ImageDraw.Draw(im).polygon(list(zip(X,Y)),fill=255); mk=np.asarray(im)>0; sub=np.ix_(yy,xx)
            big=nd.binary_dilation(mk,iterations=2 if s>6 else 1)
            if occ[sub][big].any(): continue
            occ[sub]|=mk; k+=1; t=idm[sub]; t[mk]=k; idm[sub]=t; c=C[r.choice(len(C),p=P)]; cols.append(c*r.uniform(.72,1.25)); break
    cols=np.array(cols); chip=idm>0; col=cols[idm]
    f=noise(n,11,1.2,8); f2=noise(n,12,0.6,80); cem=lin('#a59a86')*(1+.07*noise(n,13,2.2,2)[...,None]+.05*f2[...,None])
    vein=1+.10*f[...,None]+.05*f2[...,None]; a=np.where(chip[...,None],col*vein,cem)
    edge=nd.gaussian_filter(chip.astype(np.float32),1.1,mode='wrap'); gap=np.where(chip,1,1-.16*np.exp(-((edge-.25)/.16)**2)); a=a*gap[...,None]
    pits=ss(2.5,3.1,noise(n,14,.5,60)); a*=1-.55*pits[...,None]
    a=a.reshape(N,SS,N,SS,3).mean((1,3)); ch=chip.reshape(N,SS,N,SS).mean((1,3)); pt=pits.reshape(N,SS,N,SS).mean((1,3))
    wear=noise(N,15,2.4,1,40); scr=np.zeros((N,N)); im=Image.new('L',(N*2,N*2),0); d=ImageDraw.Draw(im); q=R(6)
    for _ in range(260): x,y=q.uniform(0,2*N,2); L=q.uniform(20,260); t=q.uniform(0,np.pi*2); d.line([x,y,x+np.cos(t)*L,y+np.sin(t)*L],fill=int(q.uniform(40,150)))
    scr=np.asarray(im.resize((N,N),Image.BOX)).astype(float)/255; scr=np.maximum(scr,np.roll(scr,N//2,0))
    rough=.30+.10*(1-ch)+.07*wear+.5*pt+.28*scr+.03*noise(N,16,.8,40)
    h=-.0005*pt+.00006*noise(N,17,2.0,6)+.00002*ch
    save_rgb(f'{OUT}/terrazzo_c.webp',a,84); save_nr(f'{OUT}/terrazzo_n.webp',h,1024,rough,82)
def paint():
    # 2 m karo. Yağlı boya: rulo dokusu, akıntı, çizik, kabuk kalkması
    low=noise(N,21,2.6,1,24); mid=noise(N,22,1.8,10,120); peel=noise(N,23,.4,120,420); brush=noise(N,24,1.5,6,300,ax=1.0,ay=9)
    h=.0011*low+.00022*mid+.00010*peel+.00012*brush
    r=R(25); im=Image.new('L',(N*2,N*2),0); d=ImageDraw.Draw(im)
    for _ in range(46): # çizikler
        x,y=r.uniform(0,2*N,2); t=r.normal(0,.5)+(np.pi/2 if r.random()<.3 else 0); L=r.uniform(20,220); pts=[(x+np.cos(t)*L*s+r.normal(0,1.5),y+np.sin(t)*L*s+r.normal(0,1.5)) for s in np.linspace(0,1,6)]; d.line(pts,fill=int(r.uniform(90,255)),width=int(r.integers(1,3)))
    scr=np.asarray(im.resize((N,N),Image.BOX)).astype(float)/255
    a=noise(N,26,2.1,3,200); b=noise(N,27,1.2,20,400); chips=ss(2.45,2.62,a+.35*b)
    ring=ss(.02,.35,blur(chips,2.2))*(1-chips)
    im=Image.new('L',(N,N),0); d=ImageDraw.Draw(im) # akıntılar
    for _ in range(16):
        x,y=r.uniform(0,N,2); L=r.uniform(30,170); w=r.uniform(1.2,2.6)
        d.line([(x,y),(x+r.normal(0,2),y+L)],fill=150,width=max(1,int(w))); d.ellipse([x-w*1.3,y+L-w*2.4,x+w*1.3,y+L+w*1.6],fill=255)
    drip=blur(np.asarray(im).astype(float)/255,1.3)
    h+=.00045*drip-.00055*chips+.00012*ring-.00035*scr
    v=1+.035*low+.03*mid+.02*brush+.05*drip
    c=np.ones((N,N,3))*v[...,None]; c=lerp(c,np.array([1.9,1.55,1.50]),(chips*.9)[...,None]); c=lerp(c,np.array([1.35,1.30,1.28]),(scr*.55)[...,None]); c*=(1-.16*ring)[...,None]
    rough=.33+.05*low+.05*mid+.04*peel+.45*chips+.25*scr-.05*drip
    kal=np.clip(ss(.04,.45,blur(chips,1.6))+ring*.5,0,1) # saydamlık: kabuğun kalktığı yer; gölgelendirici bir kısmını kapatır ki karo tekrarı görünmesin
    save_rgba(f'{OUT}/paint_c.webp',c*.42,1-kal,84); save_nr(f'{OUT}/paint_n.webp',h,512,rough,84)
def cracks(seed,n=6):
    r=R(seed); im=Image.new('L',(N*2,N*2),0); d=ImageDraw.Draw(im)
    def walk(x,y,t,L,w):
        p=[(x,y)]
        while L>0:
            s=r.uniform(6,22); t+=r.normal(0,.42); x+=np.cos(t)*s; y+=np.sin(t)*s; p.append((x,y)); L-=s
            if r.random()<.045 and w>1: walk(x,y,t+r.choice([-1,1])*r.uniform(.5,1.2),L*.5,w-1)
        for ox in(-2*N,0,2*N):
            for oy in(-2*N,0,2*N): d.line([(a+ox,b+oy) for a,b in p],fill=255,width=w)
    for _ in range(n): walk(*r.uniform(0,2*N,2),r.uniform(0,6.28),r.uniform(400,1500),int(r.integers(1,4)))
    return np.asarray(im.resize((N,N),Image.BOX)).astype(float)/255
def plaster():
    low=noise(N,31,2.8,1,20); mid=noise(N,32,2.0,6,160); fine=noise(N,33,.7,80,500); tro=noise(N,34,1.7,5,200,ax=.35,ay=1)
    cr=cracks(35,7); patch=ss(.9,1.15,noise(N,36,2.6,2,40)+.12*mid)
    h=.0016*low+.0005*mid+.00010*fine+.00025*tro-.0012*cr+.0005*patch
    c=np.ones((N,N,3))*(1+.035*low+.03*mid+.02*fine)[...,None]; c*=lerp(np.ones(3),np.array([1.03,1.02,.99]),patch[...,None]); yel=ss(.3,2.2,noise(N,37,2.6,1,18)); c*=lerp(np.ones(3),np.array([.97,.91,.80]),yel[...,None]); c*=(1-.62*cr)[...,None]
    rough=np.clip(.86+.03*mid+.02*fine,0,1); save_rgb(f'{OUT}/plaster_c.webp',c*.70,84); save_nr(f'{OUT}/plaster_n.webp',h,512,rough,84)
def wood():
    # 1 m karo, damar dikey: koyu cilalı kaplama
    yy,xx=np.mgrid[0:N,0:N]/N
    w1=noise(N,41,3.0,1,6,ax=1,ay=3.0); w2=noise(N,42,2.4,3,40,ax=1,ay=9); w3=noise(N,47,1.8,20,300,ax=1,ay=26)
    ph=xx*15+1.15*w1+.22*w2+.035*w3; saw=ph%1.0; rings=np.where(saw<.78,(saw/.78)**2.2,1-(saw-.78)/.22)
    fib=noise(N,43,.9,12,500,ax=1,ay=34); pore=ss(1.35,2.2,noise(N,44,.35,90,512,ax=1,ay=22)); tone=noise(N,45,2.6,1,7,ax=1,ay=2.5); ray=noise(N,48,1.4,10,160,ax=.5,ay=1)
    a=lin('#3a1b0e'); b=lin('#7a4324'); k=np.clip(.62-.50*rings+.15*fib+.10*tone+.05*ray,0,1)
    c=lerp(a,b,k[...,None]); c*=(1-.62*pore)[...,None]; c*=(1+.05*fib)[...,None]
    h=.00009*fib-.00028*pore+.0003*tone; rough=.29+.05*noise(N,46,2.2,2,80)+.25*pore+.03*fib
    save_rgb(f'{OUT}/wood_c.webp',c,84); save_nr(f'{OUT}/wood_n.webp',h,1024,rough,82)
def grunge():
    # R: bulut kir, G: dikey akıntı izi, B: ince leke
    a=noise(N,51,2.3,1,200); r=R(52); st=np.zeros((N,N)); col=noise(N,53,1.6,4,300,ax=1,ay=30); m=ss(-.2,1.6,noise(N,54,2.4,1,16)); st=ss(.4,2.2,col)*m
    sp=ss(1.5,2.6,noise(N,55,1.3,12,300)); save_rgb(f'{OUT}/grunge.webp',np.stack([np.clip(a*.18+.5,0,1),st,sp],-1),84,False)
def weave():
    n=512; yy,xx=np.mgrid[0:n,0:n]; p=8; cx=np.sin(np.pi*xx/p*2)*.5+.5; cy=np.sin(np.pi*yy/p*2)*.5+.5; chk=((xx//(p//1)+yy//(p//1))%2); h=np.where(chk,cx,cy)
    nn=noise(n,61,1.2,3); h=h*.00035+nn*.00012; c=np.ones((n,n,3))*(.80+.10*np.where(chk,cx,cy)+.035*nn)[...,None]
    save_rgb(f'{OUT}/weave_c.webp',c,82); save_nr(f'{OUT}/weave_n.webp',h,2600,.92+.02*nn,82)
def knit():
    # 27 mm karo, 8 × 9 ilmek: düz örgü eldiven. Her ilmek iki bacaklı bir V; bacaklar alt sıranın içinden çıkar
    n=256; SS=4; m=n*SS; yy,xx=(np.mgrid[0:m,0:m]+.5)/m; U=xx*8; V=(1-yy)*9; h=np.zeros((m,m)); tw=np.zeros((m,m))
    for row in (-1,0,1):
        for sd in (-1,1):
            u=U%1.0-.5; v=V%1.0-row; t=np.clip((v+.42)/1.50,0,1); xc=sd*(.055+.235*np.sin(t*np.pi*.62)**1.15); r=.185*np.clip(np.sin(np.clip(t,.02,.98)*np.pi),0,1)**.38; d=(u-xc)/np.maximum(r,1e-3); ok=(np.abs(d)<1)&(v>-.42)&(v<1.08)
            z=np.where(ok,np.sqrt(np.clip(1-d*d,0,1))*r/.185*(.58+.42*np.sin(t*np.pi*.85)),0); up=z>h; ply=np.sin((v*2.1-sd*d*.55)*2*np.pi*1.6)*.5+.5; tw=np.where(up,ply,tw); h=np.maximum(h,z)
    f=lambda a:a.reshape(n,SS,n,SS).mean((1,3)); h=f(h); tw=f(tw); fz=noise(n,71,.9,10); H=h*.00085+tw*h*.00010+.00003*fz
    c=np.ones((n,n,3))*((.34+.66*h**.8)*(.90+.14*tw)*(1+.06*fz))[...,None]; save_rgb(f'{OUT}/knit_c.webp',c*.9,80); save_nr(f'{OUT}/knit_n.webp',H,n/.0272*.55,np.clip(.95-.05*h,0,1),80)
for w in which: globals()[w](); print(w)
