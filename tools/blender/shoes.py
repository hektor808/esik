# Ayakkabılar. Yerel eksen: x yan, y topuktan (0) buruna, z yukarı. Çıktı: y-yukarı, burun -z yönünde... (to_y_up ile burun -z)
import sys; sys.path.insert(0,'.')
from sdf import *
OUT=sys.argv[1]; which=sys.argv[2:]
def outline(Ls,wl,wr): # boy boyunca sol/sağ yarı genişlikler
    return spline(Ls,wl),spline(Ls,wr)
def shoe(name,len_,ys,wl,wr,zb,top,topline,heel,sole_t=.004,heel_w=.86,rim=.0026,colors=None,extra=None,target=5200,bump=None,square=.5,step=.0016,hollow=True,welt=.0016,toe=2.3):
    fl,fr=outline(ys,wl,wr); fzb=spline(*zb); ft=spline(*top); ftl=spline(*topline)
    def side(p,g=0.): # taban çizgisine yatay uzaklık (yaklaşık), içeri negatif
        x,y,z=p; yy=np.clip(y,0,len_); w=np.where(x<0,fl(yy),fr(yy))-g; 
        # uçlarda elips kapanış
        yb=.022; ye=.052; e0=np.clip((yb-y)/yb,0,3); e1=np.clip((y-(len_-ye))/ye,0,3); k=np.power(np.clip(1-e0**2.2,0,1),1/2.2)*np.power(np.clip(1-e1**toe,0,1),1/toe)
        d=np.abs(x)-np.maximum(w*k,0); dy=np.maximum(-y+g,y-len_+g); g1=np.where((e0>0)|(e1>0),.72,1.0); return np.where(dy>0,np.hypot(np.maximum(d,0),dy),np.maximum(d*g1,dy))
    def last(p,o=0.):
        x,y,z=p; zz=z-fzb(y); t=(np.minimum(ft(y-o),ft(y+o))-o) if o>0 else ft(y); sl=(ft(y+.002)-ft(y-.002))/.004; lim=side(p,o)+np.clip(zz,0,.1)*.10+np.clip(.010-zz,0,.01)*.12
        wn=np.where(x<0,fl(y),fr(y)); crown=t*(1-.52*np.clip(np.abs(x)/np.maximum(wn,1e-3),0,1.1)**2.1); cz=(zz-crown)/np.sqrt(1.3+sl*sl)
        return smax(smax(lim,cz,.016),-(zz)+0.,.003)
    ys_=np.linspace(0,len_,400); thr=ys_[np.argmax(ftl(ys_)>ft(ys_)+.0005)] if (ftl(ys_)>ft(ys_)+.0005).any() else len_   # ağız bitişi
    def cavity(p):
        x,y,z=p; zz=z-fzb(y); return np.maximum(np.maximum(last(p,rim),-(zz-.0038)),y-min(thr+.040,len_*.78))
    def upper(p):
        x,y,z=p; zz=z-fzb(y); f=last(p); tl=(zz-ftl(y))*.9
        return smax(smax(f,-cavity(p),.0010),tl,.0022)
    def sole(p):
        x,y,z=p; zz=z-fzb(y); return smax(side(p,-welt),np.maximum(zz-.0012,-zz-sole_t),.0016)
    def heelb(p):
        x,y,z=p; h=heel; 
        if h is None: return np.full(x.shape,1.0)
        t=np.clip(1-z/np.maximum(fzb(0.),.004),0,1); g=(1-heel_w)*.5*.06*t+.0004; d=side(p,g); return smax(smax(d,y-h-.004*(1-t),.003),np.maximum(-z,z-fzb(y)+.001),.0012)
    parts=[upper,sole,heelb]+([extra] if extra else [])
    fdg=ft
    def f(p):
        a=np.minimum(upper(p),sole(p)); a=np.minimum(a,heelb(p)); 
        if extra: a=smin(a,extra(p,last,fzb,ft),.0012)
        return a
    m=max(max(wl),max(wr))+.006; v,fc=mesh(f,(-m,-.006,-.003),(m,len_+.006,max(top[1])+max(zb[1])+.008),step,target)
    n=grad(f,v); P=tuple(v.T); d=np.stack([upper(P),sole(P),heelb(P)]+([extra(P,last,fzb,ft)] if extra else []),1); k=np.argmin(np.abs(d),1); C=np.array(colors['parts'])[k]
    # iç astar: iç yüzeye bakan noktalar
    x,y,z=P; zz=z-fzb(y); ins=(last(P)<-.0011)&(k==0)&(np.abs(cavity(P))<.0012)
    if hollow: C[ins]=colors['in']; C[(ins)&(zz<.006)]=colors['insole']
    # hafif yıpranma: burun ve kenarda
    wear=np.clip((y-len_*.86)/(len_*.14),0,1)*np.clip(n[:,1],0,1); C=C.copy(); C[:,:3]*=(1+.8*wear*(k==0)*(~ins))[:,None]; C[:,:3]+=(.010*wear*(k==0)*(~ins))[:,None]
    save(f'{OUT}/{name}.json',to_y_up(v),to_y_up(n),C,fc)
cm=lambda a:[x/100 for x in a]
def lady(name='shoe_lady',target=6200,step=.0014):
    bow=lambda p,last,zb,ft: smin(smin(ell((p[0],p[1]-.152,p[2]-zb(p[1])-ft(.152)+.0005),(-.0115,.0,.0),(.0120,.0062,.0042)),ell((p[0],p[1]-.152,p[2]-zb(p[1])-ft(.152)+.0005),(.0115,.0,.0),(.0120,.0062,.0042)),.002),ell((p[0],p[1]-.152,p[2]-zb(p[1])-ft(.152)-.0005),(0,0,0),(.0045,.0062,.0050)),.0015)
    shoe(name,.240,cm([0,2,5,9,13,16,18.5,21,24]),cm([2.4,2.75,2.8,2.65,3.25,3.85,3.85,3.35,2.5]),cm([2.4,2.75,2.85,3.05,3.9,4.25,4.0,3.3,2.5]),
      (cm([0,3,5.5,9,13,16,20,24]),cm([3.3,3.25,3.0,1.9,.72,.45,.5,1.0])),(cm([0,3,7,11,14.5,18,21,24]),cm([5.9,5.7,5.4,5.1,4.25,3.35,2.85,2.3])),(cm([0,1.5,4,7.5,10.5,13,14.3,15.3,24]),cm([5.2,4.95,4.2,3.75,3.7,3.85,4.1,5.5,6.])),heel=.052,heel_w=.70,
      colors={'parts':[[.0085,.0075,.0075,1.55],[.016,.011,.009,1.0],[.010,.008,.008,1.3],[.010,.009,.009,1.5]],'in':[.15,.095,.055,.7],'insole':[.235,.155,.090,.75]},extra=bow,target=target,step=step)
def nebahat(): lady('nebahat',15000,.0011)   # oyunda hareket eden asıl çift: elde ve eşikte yakından görülür
def man():
    def laces(p,last,zb,ft):
        a=np.full(p[0].shape,1.0)
        for i in range(4):
            y=.122+.0165*i; h=zb(y)+ft(y)-.0008; a=np.minimum(a,cap(p,(-.0125,y,h-.002),(.0125,y+.003,h-.0012),.0026))
        return a
    shoe('shoe_man',.292,cm([0,2.5,6,11,16,20,23,26,29.2]),cm([3.0,3.35,3.35,3.2,3.9,4.5,4.55,4.0,3.0]),cm([3.0,3.35,3.45,3.8,4.75,5.15,4.85,4.05,3.0]),
      (cm([0,3,7,11,16,20,25,29.2]),cm([2.6,2.6,2.4,1.5,1.05,.95,1.0,1.5])),(cm([0,3,8,12,13.8,18,22,26,29.2]),cm([8.4,8.2,7.6,7.7,7.5,6.0,4.6,3.9,3.1])),(cm([0,2,5,8.5,11.5,13.5,15,29.2]),cm([6.8,6.3,5.3,5.2,6.3,7.6,8.5,9.])),heel=.070,heel_w=.95,sole_t=.007,welt=.0035,rim=.0042,
      colors={'parts':[[.030,.014,.007,1.3],[.012,.009,.008,.8],[.010,.008,.007,.8],[.012,.008,.006,.8]],'in':[.10,.065,.040,.6],'insole':[.16,.105,.065,.6]},extra=laces,target=4200,step=.002)
def kid():
    shoe('boot_kid',.185,cm([0,2,4.5,8,11,13.5,16,18.5]),cm([2.5,2.8,2.85,2.8,3.3,3.6,3.3,2.4]),cm([2.5,2.8,2.9,3.1,3.75,3.95,3.5,2.4]),
      (cm([0,3,6,9,14,18.5]),cm([1.5,1.5,1.3,.95,.9,1.1])),(cm([0,3,6,7.5,8.6,10,13,16,18.5]),cm([19,19,19,18.6,13.0,7.0,5.3,4.5,3.4])),(cm([0,18.5]),cm([17.2,17.2])),heel=.048,heel_w=1.,sole_t=.007,welt=.003,rim=.0046,
      colors={'parts':[[.33,.022,.016,1.5],[.55,.52,.46,.8],[.55,.52,.46,.8]],'in':[.42,.36,.28,.5],'insole':[.30,.26,.20,.5]},target=3600,step=.002)
def slipper():
    shoe('slipper',.262,cm([0,2.5,6,11,15,19,22,26.2]),cm([3.1,3.5,3.5,3.4,4.0,4.4,4.1,2.8]),cm([3.1,3.5,3.6,3.9,4.6,4.8,4.4,2.8]),
      (cm([0,4,8,13,20,26.2]),cm([1.9,1.9,1.7,1.25,1.0,1.1])),(cm([0,9,12,16,20,23,26.2]),cm([6.9,6.9,6.9,6.5,5.3,4.4,3.3])),(cm([0,10.5,11.5,12.5,26.2]),cm([.62,.62,5.,9.,9.])),heel=.066,heel_w=1.,sole_t=.009,welt=.0025,rim=.0046,
      colors={'parts':[[.055,.045,.075,.6],[.16,.11,.07,.6],[.16,.11,.07,.6]],'in':[.28,.20,.13,.5],'insole':[.22,.15,.09,.5]},target=3000,step=.002)
def lastik(): # kapıcının kara lastikleri
    shoe('shoe_rubber',.286,cm([0,2.5,6,11,16,20,23,26,28.6]),cm([3.1,3.45,3.5,3.4,4.1,4.6,4.6,4.0,2.9]),cm([3.1,3.45,3.6,3.95,4.8,5.15,4.9,4.05,2.9]),
      (cm([0,4,8,13,20,28.6]),cm([1.7,1.7,1.5,1.0,.9,1.4])),(cm([0,3,8,12,13.6,16,20,24,28.6]),cm([7.4,7.0,6.4,6.6,6.6,6.1,5.1,4.3,3.2])),(cm([0,2,5,9,12,13.6,15,28.6]),cm([5.9,5.3,4.5,4.4,4.9,5.9,7.6,9.])),heel=.068,heel_w=1.,sole_t=.008,welt=.0042,rim=.0044,
      colors={'parts':[[.014,.0135,.014,.95],[.018,.017,.017,.6],[.016,.015,.015,.6]],'in':[.060,.035,.028,.4],'insole':[.085,.06,.045,.4]},target=4600,step=.0018)
for w in (which or ['lady','nebahat','man','kid','slipper','lastik']): globals()[w]()
