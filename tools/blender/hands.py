# Rıza Efendi'nin elleri. Eklemli sağ el: kemik boyları sabit, açılar "parmak uçları nesneye değsin" diye en iyilemeyle bulunur,
# sonra yumuşak birleşimli uzaklık alanından ağ çıkar. Sol el oyunda aynalanır.
#   python hands.py <game/assets/geo> [poz ...]      poz: hold screw press hook pen
# Çıktı doğrudan kavrama uzayındadır (y yukarı, kamera +z'den bakar). Ten: uv.x = ampulden ete sızan ışık, renk = ten × köşe karanlığı.
import sys; sys.path.insert(0,'.')
from sdf import *
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
V3=lambda *a: np.array(a,float)
unit=lambda v: v/max(np.linalg.norm(v),1e-9)
# --- iskelet: x serçe yönü (+), y parmak ucu yönü, z elin sırtı
NAMES='imrp'
MCP=dict(i=V3(-.0290,.0905,.0000),m=V3(-.0088,.0950,.0030),r=V3(.0112,.0890,.0014),p=V3(.0290,.0775,-.0040))
LEN=dict(i=(.0430,.0255,.0200),m=(.0470,.0290,.0210),r=(.0440,.0275,.0210),p=(.0345,.0200,.0185))
RAD=dict(i=(.0104,.0095,.0084,.0074),m=(.0106,.0098,.0086,.0076),r=(.0101,.0092,.0081,.0072),p=(.0090,.0081,.0071,.0062))  # dip, orta boğum, uç boğum, uç
CMC=V3(-.0195,.0235,-.0080); TLEN=(.0440,.0320,.0250); TRAD=(.0150,.0124,.0112,.0092)
def finger(k,a,f1,f2,f3):
    f=V3(np.sin(a),np.cos(a),0); z=V3(0,0,1); P=[MCP[k]]; D=[]; N=[]; t=0
    for l,df in zip(LEN[k],(f1,f2,f3)): t+=df; d=np.cos(t)*f-np.sin(t)*z; n=-np.sin(t)*f-np.cos(t)*z; D.append(d); N.append(n); P.append(P[-1]+d*l)
    return P,D,N   # eklemler, yönler, ayaya bakan yönler
def thumb(az,el,ro,t1,t2):
    d=unit(V3(-np.sin(az)*np.cos(el),np.cos(az)*np.cos(el),-np.sin(el))); p=V3(1,0,0); p=unit(p-d*(p@d)); p=Rot.from_rotvec(d*ro).apply(p); P=[CMC,CMC+d*TLEN[0]]; D=[d]; N=[p]; t=0
    for l,df in zip(TLEN[1:],(t1,t2)): t+=df; q=np.cos(t)*d+np.sin(t)*p; D.append(q); N.append(np.cos(t)*p-np.sin(t)*d); P.append(P[-1]+q*l)
    return P,D,N
def pad(ch,rad,u=.50): P,D,N=ch; return P[-2]+(P[-1]-P[-2])*u+N[-1]*(rad[2]*(1-u)+rad[3]*u),N[-1]   # parmak ucunun değdiği yer ve yönü
REST=dict(i=(-.06,.55,.60),m=(0.,.62,.70),r=(.05,.70,.78),p=(.12,.74,.80))
class Pose: # q: dönme(3) konum(3) [a,f1,f2]×4 başparmak(5)
    def __init__(s,q): s.R=Rot.from_rotvec(q[:3]); s.t=np.array(q[3:6]); s.f={k:finger(k,q[6+i*3],q[7+i*3],q[8+i*3],q[8+i*3]*s.dip(k)) for i,k in enumerate(NAMES)}; s.th=thumb(*q[18:23]); s.q=q
    DIP={}
    def dip(s,k): return Pose.DIP.get(k,.62)
    def w(s,p): return s.R.apply(p)+s.t
    def d(s,v): return s.R.apply(v)
def solve(contacts,obj=None,fa=None,rest=REST,thr=(.60,.62,.25,.30,.35),R0=None,t0=None,dip=None,extra=None,tries=5,wn=.010,wrest=.0016,wpen=3.,wfa=.012,wori=.010,wpos=2.6):
    """contacts: {parmak: (nokta, yüzey dış normali)}; obj(p)->uzaklık; fa: bilekten kola yön. Artıklar metre ölçeğinde."""
    Pose.DIP=dip or {}; q0=np.zeros(23); q0[3:6]=t0
    for i,k in enumerate(NAMES): q0[6+i*3:9+i*3]=rest[k]
    q0[18:23]=thr; r0=q0.copy(); S=np.r_[[.3]*3,[.03]*3,[.3]*17]   # ölçek
    lo=np.r_[[-2]*3,[-.6]*3,[-.32,-.25,.0]*4,[.05,-.2,-1.1,-.15,-.35]]; hi=np.r_[[2]*3,[.6]*3,[.32,1.60,1.85]*4,[1.15,1.2,1.1,.95,1.25]]
    def full(x): q=x*S; q=q.copy(); q[:3]=(Rot.from_rotvec(q[:3])*R0).as_rotvec(); return Pose(q)
    def res(x):
        q=x*S; s=full(x); e=[]
        for k,(pt,nr) in contacts.items(): p,n=pad(s.th,TRAD) if k=='t' else pad(s.f[k],RAD[k]); e+=list((s.w(p)-pt)*wpos)+list((s.d(n)+nr)*wn)
        e+=list((q[6:]-r0[6:])*wrest*np.r_[[1.5,1,.7]*4,[.8]*5])+list(q[:3]*wori)
        if fa is not None: e.append(wfa*max(0,np.cos(.35)-s.d(V3(0,-1,0))@fa))
        if obj is not None:
            pts=[];rr=[]
            for k,ch in [*s.f.items(),('t',s.th)]:
                R_=TRAD if k=='t' else RAD[k]; P=ch[0]
                for j in range(len(P)-1):
                    for u in (.15,.5,.85): pts.append(P[j]*(1-u)+P[j+1]*u); rr.append(R_[min(j,3)]*(1-u)+R_[min(j+1,3)]*u)
            for c in ((-.02,.03),(.0,.03),(.02,.03),(-.02,.06),(0.,.06),(.02,.06)): pts.append(V3(*c,-.004)); rr.append(.0165)
            e+=list(np.minimum(obj(s.w(np.array(pts)))-np.array(rr)+.0008,0)*wpen)
        if extra: e+=extra(s)
        return np.array(e)
    best=None; rng=np.random.default_rng(4)
    for i in range(tries):
        x=q0/S
        if i: x=x+rng.normal(size=23)*np.r_[[.4]*3,[.5]*3,[.45]*17]
        r=least_squares(res,np.clip(x,lo/S+1e-6,hi/S-1e-6),bounds=(lo/S,hi/S),max_nfev=120)
        if best is None or r.cost<best.cost: best=r
    s=full(best.x); e=[float(np.linalg.norm(s.w((pad(s.th,TRAD) if k=='t' else pad(s.f[k],RAD[k]))[0])-pt)*1000) for k,(pt,_) in contacts.items()]
    print('  çözüm',round(best.cost*1e6,2),'değme hatası mm',[round(x,1) for x in e]); return s

# --- alan
def noise3(p,f,seed=0):
    r=np.random.default_rng(seed); a=0.
    for _ in range(7): d=r.normal(size=3); d*=f*(.6+.9*r.random())/np.linalg.norm(d); a=a+np.sin(p[0]*d[0]+p[1]*d[1]+p[2]*d[2]+r.random()*6.28)
    return a/4.
dotp=lambda p,c,d: sum((p[i]-c[i])*d[i] for i in range(3))
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
CUT=.55 # eldiven ilk boğumun burasında biter
class Field:
    def __init__(s,pose,fa,sleeve=.60,tcut=.28): s.P=pose; s.fa=pose.R.inv().apply(unit(fa)); s.len=sleeve; s.tc=tcut
    def loc(s,p): a=np.stack([np.ravel(x) for x in p],1); b=s.P.R.inv().apply(a-s.P.t); return tuple(b[:,i].reshape(p[0].shape) for i in range(3))
    # tek parmağın teni: yuvarlak koniler, boğum şişlikleri, ayadaki yastıklar, kıvrım çizgileri
    def digit(s,p,ch,r,th=False):
        P,D,N=ch; n=len(P); o=1 if th else 0; a=cap(p,P[o],P[o+1],r[o]*(1.0 if th else .97),r[o+1]);
        for j in range(o+1,n-1): a=smin(a,cap(p,P[j],P[j+1],r[j]*(.985),r[j+1]),.0035)
        for j in range(o+1,n-1): c=P[j]-N[j]*r[j]*.10; a=smin(a,ell(p,c,(r[j]*1.07,)*3),.004)
        q=P[-2]+(P[-1]-P[-2])*.62+N[-1]*r[-1]*.20; a=smin(a,ell2(p,q,(D[-1],np.cross(D[-1],N[-1]),N[-1]),(r[-1]*1.55,r[-1]*1.06,r[-1]*.96)),.0035)   # uç yastığı
        for j in range(o,n-2): q=(P[j]*.45+P[j+1]*.55)+N[j]*r[j]*.16; a=smin(a,ell2(p,q,(D[j],np.cross(D[j],N[j]),N[j]),(r[j]*1.5,r[j]*.96,r[j]*.95)),.004)
        g=0.
        for j in range(o+1,n-1): # iç kıvrım ve sırt kırışığı
            m=unit(D[j-1]+D[j]); u=dotp(p,P[j],m); v=dotp(p,P[j],unit(N[j-1]+N[j]));
            g=g+.00075*np.exp(-(u/.0009)**2)*ss(.1,.8,v/r[j]);
            for w,h in ((-.0036,.6),(-.0005,1.),(.0028,.7)): g=g+.00036*h*np.exp(-((u-w-.0003*np.sin(v*700))/.00075)**2)*ss(.25,.85,-v/r[j])
        return a+g
    def nail(s,p,ch,r):
        P,D,N=ch; d=D[-1]; nn=-N[-1]; sd=np.cross(nn,d); c=P[-2]+(P[-1]-P[-2])*.84+nn*r[-1]*.97; x=dotp(p,c,d); y=dotp(p,c,sd); z=dotp(p,c,nn); w=r[-1]*.76; z=z+(y/w)**2*r[-1]*.40+np.clip(x,0,1)**2*26+np.clip(-x,0,1)**2*9
        return smax(ell((x,y,z),(0,0,0),(r[-1]*.98,w,.0012)),x-r[-1]*.70,.0006)
    def palm(s,p):
        a=ell(p,(.000,.0500,-.0030),(.0405,.0560,.0165))
        for k,w in zip(NAMES,((-.0150,.012,.0),(-.0050,.010,.0020),(.0060,.010,.0010),(.0150,.013,-.003))): a=smin(a,cap(p,w,MCP[k],.0130,RAD[k][0]*1.16),.009)
        P=s.P.th[0]; a=smin(a,cap(p,CMC+V3(.004,-.004,.0),P[1],.0185,TRAD[0]*.98),.012); a=smin(a,cap(p,(.0200,.0180,-.0075),(.0290,.0640,-.0075),.0150,.0125),.010)   # baş ve serçe kabartısı
        f=P[1]*.55+CMC*.45; a=smin(a,cap(p,f,MCP['i']*.72+CMC*.28,.0095,.0095),.016)                                                                          # baş-işaret arası perde
        w=s.fa; u=dotp(p,V3(0,.004,0),w); b=unit(V3(1,0,0)-w*w[0]); c=np.cross(w,b); x=dotp(p,V3(0,.004,0),b)/1.28; y=dotp(p,V3(0,.004,0),c); uu=np.maximum(-u-.004,0); a=smin(a,np.maximum(L(x,y,uu*1.25)-.0208,u-.14),.016); return a
    def glove(s,p):
        a=s.palm(p)-.0016; r=.0013; t=s.P.th; hem=1e9
        for k in NAMES:
            P,D,N=s.P.f[k]; R=RAD[k]; E=P[0]+(P[1]-P[0])*CUT; re=R[0]*(1-CUT)+R[1]*CUT; c=smax(cap(p,P[0]-D[0]*.006,P[0]+(P[1]-P[0])*(CUT+.14),R[0]+r,R[0]*(1-CUT-.14)+R[1]*(CUT+.14)+r),dotp(p,E,D[0]),.0010)
            q=dotp(p,E,D[0]); rr=L(*[p[i]-E[i]-q*D[0][i] for i in range(3)]); c=np.minimum(c,L(rr-re-.0011,(q+.0016)*.75)-.0016); a=smin(a,c,.0045) if k=='i' else np.where(c<a+.01,smin(a,c,.0045),a)
        P,D,N=t; R=TRAD; E=P[1]+(P[2]-P[1])*s.tc; re=R[1]*(1-s.tc)+R[2]*s.tc; c=smax(cap(p,P[1]-D[0]*.008,P[1]+(P[2]-P[1])*(s.tc+.16),R[1]+r+.0004,re+r),dotp(p,E,D[1]),.0010); q=dotp(p,E,D[1]); rr=L(*[p[i]-E[i]-q*D[1][i] for i in range(3)]); c=np.minimum(c,L(rr-re-.0011,(q+.0016)*.75)-.0017); a=smin(a,c,.0060)
        u=dotp(p,V3(0,.004,0),s.fa); a=a-.0014*ss(.018,.024,u)                                                                                               # bilek lastiği
        return a+.00022*noise3(p,420,2)
    def skins(s,p):
        out=[]
        for k in NAMES: P,D,N=s.P.f[k]; out.append(np.maximum(s.digit(p,s.P.f[k],RAD[k]),-dotp(p,P[0]+(P[1]-P[0])*(CUT-.10),D[0])))
        P,D,N=s.P.th; out.append(np.maximum(s.digit(p,s.P.th,TRAD,True),-dotp(p,P[1]+(P[2]-P[1])*(s.tc-.10),D[1]))); return out
    def skin(s,p): return np.minimum.reduce(s.skins(p))+.00013*noise3(p,620,5)
    def nails(s,p): return np.minimum.reduce([s.nail(p,s.P.f[k],RAD[k]) for k in NAMES]+[s.nail(p,s.P.th,tuple(x*1.06 for x in TRAD))])
    def slv(s,p): # palto kolu
        w=s.fa; A=V3(0,.004,0)+w*.058; b=unit(V3(1,0,0)-w*w[0]); c=np.cross(w,b); u=dotp(p,A,w); x=dotp(p,A,b)/1.12; y=dotp(p,A,c); an=np.arctan2(y,x); R=.0385+.050*np.clip(u/s.len,0,1)**.8; W=noise3(p,19,3); k=ss(.03,.16,u)
        fold=k*.0050*(np.abs(np.sin(u*31+1.5*np.sin(an+.7)+1.9*W))**.8-.62)+.0011*noise3(p,60,9)*ss(0,.03,u); hem=.0017*np.exp(-((u-.020)/.0016)**2)-.0010*ss(.020,.014,u)
        o=L(x,y)-R-fold+hem; return np.maximum(smax(smax(o,-u,.003),-np.maximum(L(x,y)-R+.0042,u-.05),.0016),u-s.len)
def relax(x,f,k): # köşe değerini komşularla yumuşat
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); n=np.bincount(e.ravel(),minlength=len(x))
    for _ in range(k): x=.4*x+.6*(np.bincount(e[:,0],x[e[:,1]],len(x))+np.bincount(e[:,1],x[e[:,0]],len(x)))/np.maximum(n,1)
    return x
def ell2(p,c,ax,r): q=tuple(dotp(p,c,a) for a in ax); return ell(q,(0,0,0),r)
def box_of(pts,m): a=np.array(pts); return a.min(0)-m,a.max(0)+m

def build(name,pose,fa,lamp=None,obj=None,sleeve=.60,tris=(7800,6200,2600),keep=None,tcut=.28):
    F=Field(pose,fa,sleeve,tcut); W=pose.w; f=lambda fn: (lambda p: fn(F.loc(p))); J=[W(q) for k in NAMES for q in pose.f[k][0]]+[W(q) for q in pose.th[0]]
    wr=W(V3(0,.004,0)); faw=unit(fa); parts=[]
    tip=[W(q) for k in NAMES for q in pose.f[k][0]]+[W(q) for q in pose.th[0][1:]]; lo,hi=box_of(tip,.019); parts.append(('ten',lambda p:np.minimum(F.skin(p),F.nails(p)),lo,hi,.00080,tris[0]))
    lo,hi=box_of([wr,wr+faw*.085,W(V3(-.035,.02,0)),W(V3(.035,.02,0)),W(V3(0,.1,-.02)),W(V3(0,.1,.02)),*[W(pose.f[k][0][j]) for k in NAMES for j in (0,1)],*[W(q) for q in pose.th[0][:3]]],.032); parts.append(('orgu',F.glove,lo,hi,.00115,tris[1]))
    e=wr+faw*(.058+sleeve); lo,hi=box_of([wr+faw*.05],.062); l2,h2=box_of([e],.11); parts.append(('kol',F.slv,np.minimum(lo,l2),np.maximum(hi,h2),.0036,tris[2]))
    allf=lambda p:(lambda q:np.minimum(np.minimum(F.skin(q),F.glove(q)),F.slv(q)))(F.loc(p)); res=[]
    for nm,fn,lo,hi,st,tg in parts:
        g=f(fn); v,fc=mesh(g,lo,hi,st,tg)
        if nm=='orgu': u=dotp(F.loc(tuple(v.T)),V3(0,.004,0),F.fa); ok=(u<.104)[fc].all(1); fc=fc[ok]
        if nm=='kol': u=dotp(F.loc(tuple(v.T)),V3(0,.004,0),F.fa); ok=(u<.058+sleeve-.004)[fc].any(1); fc=fc[ok]
        us,inv=np.unique(fc,return_inverse=True); v=v[us]; fc=inv.reshape(-1,3); n=grad(g,v,3e-4); P=tuple(v.T); Q=F.loc(P)
        ao=np.ones(len(v))
        for h,w in ((.0025,.34),(.006,.26),(.012,.20),(.022,.16)): d=allf(tuple((v+n*h).T)); d=np.minimum(d,obj((v+n*h))) if obj is not None else d; ao-=w*np.clip((h-d)/h,0,1)
        ao=np.clip(ao,.08,1); uv=np.zeros((len(v),2))
        if nm=='ten':
            m=.5+.5*noise3(Q,230,11); m2=.5+.5*noise3(Q,75,12); nl=(F.nails(Q)<F.skin(Q)+.00004); c=np.empty((len(v),4)); c[:]=(.330,.178,.122,.62); red=np.zeros(len(v)); dark=np.zeros(len(v))
            for ch,r,o in [(pose.f[k],RAD[k],0) for k in NAMES]+[(pose.th,TRAD,1)]:
                Pj,D,N=ch; near=np.linalg.norm(np.stack(Q,1)-Pj[-1],axis=1); red+=np.exp(-(near/.011)**2)*.9
                for j in range(o+1,len(Pj)-1):
                    q=np.stack(Q,1)-Pj[j]; l=np.linalg.norm(q,axis=1); md=unit(D[j-1]+D[j]); mn=unit(N[j-1]+N[j]); u=q@md; vv=q@mn/r[j]; in_=l<r[j]*1.9; red+=in_*ss(.1,.9,-vv)*np.exp(-(u/.006)**2)*.8; dark+=in_*(np.exp(-(u/.0011)**2)*ss(.0,.7,vv)*.9+ss(.3,.9,-vv)*.30*sum(np.exp(-((u-w)/.0008)**2) for w in (-.0036,-.0005,.0028)))
            red=np.clip(red,0,1); c[:,0]+=.060*red; c[:,1]-=.018*red; c[:,2]-=.010*red; c[:,:3]*=(.84+.20*m+.12*m2)[:,None]; c[:,:3]*=(1-.42*np.clip(dark,0,1))[:,None]; c[:,3]+=.10*red
            edge=np.clip((F.skin(Q)-F.nails(Q))/.0007,0,1); cn=np.array([.372,.214,.158,1.15]); c=np.where(nl[:,None],cn*np.r_[[1]*3,1]*(.80+.20*edge)[:,None],c); cut=np.exp(-((F.nails(Q)-F.skin(Q))/.00035)**2)*(~nl); c[:,:3]*=(1-.45*cut)[:,None]
            c[:,:3]*=np.stack([ao**.62,ao**.95,ao**1.05],1)
            if lamp is not None: # ışığın ette katettiği yol
                Lp=np.array(lamp,float); k=28; d=v-Lp; l=np.linalg.norm(d,axis=1); inside=np.zeros(len(v))
                for i in range(k): t=.15+.85*(i+.5)/k; q=Lp+d*t; inside+=(F.skin(F.loc(tuple(q.T)))<-.0002)*(l*.85/k)
                x=np.exp(-inside/.0066)*np.clip(.0011/(l*l+.0004),0,1)*ss(.0004,.0030,inside); uv[:,0]=relax(x,fc,6)
        elif nm=='orgu':
            m=.5+.5*noise3(Q,160,7); c=np.empty((len(v),4)); c[:]=(.072,.060,.050,.34); c[:,:3]*=(.78+.44*m)[:,None]*ao[:,None]
        else: m=.5+.5*noise3(Q,90,8); c=np.empty((len(v),4)); c[:]=(.040,.036,.038,.30); c[:,:3]*=(.82+.36*m)[:,None]*np.clip(ao,.3,1)[:,None]
        if nm!='ten': v,n,c,uv,fc=unwrap(F,nm,v,n,c,fc)
        res.append((nm,v,n,c,uv,fc))
    d={}
    for nm,v,n,c,uv,fc in res: save(f'{OUT}/el_{name}.json',v,n,c,fc,uv); d[nm]=json.load(open(f'{OUT}/el_{name}.json'))
    json.dump({'parts':d},open(f'{OUT}/el_{name}.json','w'),separators=(',',':')); print('el_'+name,os.path.getsize(f'{OUT}/el_{name}.json')//1024,'KB')
def unwrap(F,nm,v,n,c,fc): # örgü: el düzlemine iki yönlü izdüşüm; kol: silindir. Dikişte köşeler ayrılır. uv metre × ölçek
    Q=np.stack(F.loc(tuple(v.T)),1); nq=F.P.R.inv().apply(n)
    if nm=='kol':
        w=F.fa; b=unit(V3(1,0,0)-w*w[0]); cc=np.cross(w,b); A=V3(0,.004,0)+w*.058; u=(Q-A)@w; an=np.arctan2(-(Q-A)@cc,(Q-A)@b); t=an[fc]; wrap=(t.max(1)-t.min(1))>np.pi; cls=np.where(wrap,1,0); key=fc*2+((t<0)&wrap[:,None]); base=lambda i,k:(np.where(k==1,an[i]+2*np.pi,an[i])*.045,u[i])
    else: side=(np.abs(nq[fc].mean(1)[:,0])>.72).astype(int); key=fc*2+side[:,None]; base=lambda i,k:(np.where(k==1,Q[i,2],Q[i,0]),Q[i,1])
    us,inv=np.unique(key,return_inverse=True); i=us//2; k=us%2; a,b=base(i,k); uv=np.stack([a,b],1)*6   # metre × 6 (kayıtta ±4 sınırı)
    return v[i],n[i],c[i],uv,inv.reshape(-1,3)

def basis(radial,distal): # elin baş parmak yanı ve parmak ucu yönlerinden dönme
    x=-unit(V3(*radial)); y=V3(*distal); y=unit(y-x*(x@y)); return Rot.from_matrix(np.stack([x,y,np.cross(x,y)],1))
# --- nesneler (kavrama uzayı)
BULB=[(0,.0005),(.0005,.005),(.006,.0130),(.0265,.0124),(.032,.0134),(.041,.0165),(.051,.0222),(.0615,.0278),(.073,.0300),(.085,.0285),(.0945,.0238),(.1012,.0160),(.1046,.0005)]
def bulb(flip=False):
    from scipy.interpolate import PchipInterpolator; g=PchipInterpolator([a for a,_ in BULB],[b for _,b in BULB])
    def d(p): y=-p[:,1] if flip else p[:,1]; r=np.hypot(p[:,0],p[:,2]); yc=np.clip(y,0,.1046); return np.hypot(np.maximum(r-g(yc),0),y-yc)+np.minimum(r-g(yc),0)*.8
    return d
def ring(a,y,r): return V3(np.cos(a)*r,y,np.sin(a)*r),V3(np.cos(a),0,np.sin(a))
OUT=None
def hold(): # ampulü duyundan, mum tutar gibi: baş parmak yakında solda, işaret ve orta uzakta sağda
    fa=unit(V3(.40,-.78,.48)); d=np.deg2rad; c=dict(t=ring(d(150),.0140,.0127),i=ring(d(-34),.0225,.0126),m=ring(d(-84),.0160,.0130)); rest=dict(REST); rest.update(i=(-.06,.70,.80),m=(0.,.78,.85),r=(.06,.98,1.05),p=(.12,1.02,1.05))
    s=solve(c,bulb(),fa,rest=rest,thr=(.45,.75,.25,.15,.20),R0=basis((-.34,.34,.88),(-.26,.88,-.40)),t0=V3(.050,-.085,.03),wori=.06); build('hold',s,fa,lamp=(0,.073,0),obj=bulb())
def screw(): # camını yandan kavra: alttan bakınca cam ile parmaklar birlikte görünsün; ön kol sağdan, omuzdan gelir
    fa=unit(V3(.70,-.50,.50)); d=np.deg2rad; rr=lambda y:float(np.interp(-y,[x for x,_ in BULB],[q for _,q in BULB])); at=lambda a,y:(V3(np.cos(a)*rr(y),y,np.sin(a)*rr(y)),V3(np.cos(a),0,np.sin(a)))
    c=dict(t=at(d(122),-.064),i=at(d(-112),-.056),m=at(d(-122),-.074),r=at(d(-112),-.089)); rest=dict(i=(-.03,.70,.75),m=(0.,.75,.80),r=(.03,.80,.85),p=(.08,.95,.95))
    s=solve(c,bulb(True),fa,rest=rest,thr=(.55,.80,.30,.20,.30),R0=basis((-.28,.90,.30),(-.34,.22,-.92)),t0=V3(.075,-.085,.09),wori=.03,tries=8); build('screw',s,fa,lamp=(0,-.073,0),obj=bulb(True))
def press(): # işaret parmağı düğmede (başlangıç noktası düğme yüzü, duvar normali +z)
    fa=unit(V3(.36,-.50,.79)); R0=basis((-.80,.58,.12),(-.05,.14,-.99))
    rest=dict(i=(-.03,.18,.30),m=(0.,1.05,1.35),r=(.03,1.20,1.40),p=(.06,1.22,1.35)); wall=lambda p:p[:,2]
    s=solve(dict(i=(V3(0,0,.001),V3(0,0,1))),wall,fa,rest=rest,thr=(.42,.78,.45,.45,.55),R0=R0,t0=V3(.03,-.05,.19),wn=.004,wrest=.004,dip=dict(i=.9)); build('press',s,fa,sleeve=.55)
PEN=unit(V3(.44,.70,.56))
def pen(): # üç parmakla kalem; uç başlangıç noktasında, kâğıt y=0, satır +x yönünde akar. Elin serçe kenarı kâğıda dayanır
    fa=unit(V3(.56,.06,.83)); a=PEN; ra=.0042; perp=lambda v:unit(V3(*v)-a*(a@V3(*v))); at=lambda v,l:(a*l+perp(v)*ra,perp(v))
    obj=lambda p:np.minimum(np.where(p@a>0,np.linalg.norm(p-np.outer(p@a,a),axis=1)-ra,.05),p[:,1]+.001)
    rest=dict(i=(-.04,.70,.72),m=(0.,.85,.95),r=(.03,1.05,1.15),p=(.05,1.12,1.20))
    def side(s): # orta parmağın yanı kaleme alttan dayanır
        P=s.f['m'][0]; w=s.w(P[3]*.5+P[2]*.5); c=a*.021+perp((.75,-.50,-.35))*(ra+RAD['m'][2]); u=s.w(V3(.030,.055,-.008)); return list((w-c)*1.2)+[(u[1]-.014)*1.5]
    s=solve(dict(t=at((-.55,.10,.80),.035),i=at((-.35,.62,-.70),.031)),obj,fa,rest=rest,thr=(.50,.70,.30,.35,.45),R0=basis((-.42,.78,.42),(-.60,.10,-.78)),t0=V3(.080,.034,.105),extra=side,tries=10,wori=.03); build('pen',s,fa,obj=obj,sleeve=.45)
def hook(): # ayakkabıları ökçelerinden tutan el (oyunda sol ele aynalanır): parmaklar ağızdan içeri kıvrık
    fa=unit(V3(.42,-.62,.66)); rest=dict(i=(-.02,.95,1.10),m=(0.,1.0,1.15),r=(.02,1.05,1.20),p=(.05,1.10,1.20)); slab=lambda p:np.maximum(np.abs(p[:,2])-.0028,np.maximum(p[:,1]-.0005,np.abs(p[:,0])-.06))
    R0=Rot.from_matrix(np.stack([V3(0,0,-1),V3(0,1,0),V3(1,0,0)],1)); R0=Rot.from_euler('y',-82,degrees=True)*Rot.from_euler('x',20,degrees=True)*R0
    c=dict(i=(V3(-.020,-.014,-.0030),V3(0,0,-1)),m=(V3(.001,-.016,-.0030),V3(0,0,-1)),r=(V3(.021,-.014,-.0030),V3(0,0,-1)),t=(V3(-.006,-.016,.0030),V3(0,0,1)))
    s=solve(c,slab,fa,rest=rest,thr=(.50,.75,.30,.25,.35),R0=R0,t0=V3(.02,.03,.06),tries=14); build('hook',s,fa,obj=slab,sleeve=.50)
if __name__=='__main__':
    OUT=sys.argv[1]
    for w in sys.argv[2:] or ['hold','screw','press','hook','pen']: print(w); globals()[w]()
