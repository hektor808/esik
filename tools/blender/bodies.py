# Eldivenli el (ampulü tutan), gölge gövdeleri: Nebahat Hanım ve Rıza Efendi.  Blender: x sağ, y ileri, z yukarı
import sys; sys.path.insert(0,'.')
from sdf import *
OUT=sys.argv[1]; which=sys.argv[2:] or ['hand','lady_body','man_body','man_leg']
def noise3(p,f,seed=0): # ucuz pürüz
    r=np.random.default_rng(seed); a=0.
    for _ in range(7): d=r.normal(size=3); d*=f*(.6+.9*r.random())/np.linalg.norm(d); a=a+np.sin(p[0]*d[0]+p[1]*d[1]+p[2]*d[2]+r.random()*6.28)
    return a/4.
def hand():
    F=[(.0125,.0094,0.),(-.0070,.0097,.002),(-.0262,.0092,.001),(-.0440,.0082,-.003)] # yükseklik, yarıçap, ileri kayma
    def fing(p,k): # k: 0 eldiven (ilk boğum), 1 ten
        a=np.full(p[0].shape,1.)
        for z,r,o in F:
            K=(.043,.013+o,z-.002); P1=(.013,.0385+o,z); P2=(-.0195,.0255+o,z-.001); P3=(-.0205,.0035+o,z-.002)
            if k==0: M=(.0045,.0352+o,z); s=np.minimum(cap(p,K,P1,r+.0026,r+.0018),cap(p,P1,M,r+.0018,r+.0016))
            else:
                s=smin(cap(p,(.018,.036+o,z),P1,r*.97,r),smin(cap(p,P1,P2,r*.99,r*.93),cap(p,P2,P3,r*.93,r*.80),.003),.003)
                for J,rj in ((P1,r*1.03),(P2,r*.985)): s=smin(s,ell(p,J,(rj,rj,rj*.98)),.004)                       # boğumlar
                pad=(-.0188,.0075+o,z-.0016); s=smin(s,ell(p,pad,(r*.90,r*1.02,r*.90)),.003)
            a=np.minimum(a,s)
        return a
    def thumb(p,k):
        A=(.040,-.012,-.040); B=(.026,-.0265,-.006); C=(.002,-.0262,.0095); D=(-.0165,-.0190,.0135)
        if k==0: M=(.013,-.0264,.0024); return smin(cap(p,A,B,.0175,.0135),cap(p,B,M,.0135,.0126),.006)
        return smin(cap(p,(.015,-.0264,.001),C,.0108,.0108),smin(cap(p,C,(-.008,-.0226,.0118),.0108,.0110),cap(p,(-.008,-.0226,.0118),D,.0110,.0090),.004),.004)
    def palm(p):
        x,y,z=p; a=box(p,(.0335,.004,-.018),(.0150,.0270,.0370),.0135); a=smin(a,ell(p,(.030,-.014,-.032),(.019,.018,.026)),.012); a=smin(a,cap(p,(.036,-.006,-.050),(.046,-.040,-.096),.0255,.0245),.016); return a
    def ribs(p): # bilek lastiği
        d=np.array([.010,-.034,-.046]); d/=np.linalg.norm(d); o=np.array([.036,-.006,-.050]); q=[p[i]-o[i] for i in range(3)]; t=sum(q[i]*d[i] for i in range(3)); R=[q[i]-t*d[i] for i in range(3)]; an=np.arctan2(R[2],R[0]); return t,an
    def glove(p):
        a=smin(palm(p),fing(p,0),.0055); a=smin(a,thumb(p,0),.008); t,an=ribs(p); rb=np.clip((t-.022)/.006,0,1); return a-.0010*rb*np.cos(an*26)-.0012*rb+.00030*noise3(p,520,2)*(1-rb)
    def skin(p): return np.minimum(fing(p,1),thumb(p,1))+.00022*noise3(p,420,5)
    ax=np.array([-.93,.36,.20]); ax/=np.linalg.norm(ax); nn=np.array([-.34,-.90,.28]); nn-=ax*(nn@ax); nn/=np.linalg.norm(nn); ay=np.cross(nn,ax)
    def nail(p):
        c=np.array([-.0108,-.0213,.0124])+nn*.0089; q=[sum((p[i]-c[i])*A[i] for i in range(3)) for A in (ax,ay,nn)]; return ell((q[0],q[1],q[2]+(q[1]/.0062)**2*.0022),(0,0,0),(.0074,.0060,.0016))
    def sleeve(p): # palto kolu: omza kadar uzar, dirsekte kıvrımlı
        A=np.array([.045,-.046,-.090]); d=np.array([.075,-.179,-.195]); d/=np.linalg.norm(d); B=A+d*.66; t=sum((p[i]-A[i])*d[i] for i in range(3)); R=[p[i]-A[i]-t*d[i] for i in range(3)]; an=np.arctan2(R[2],R[0])
        W=noise3(p,21,3); k=np.clip((t-.05)/.10,0,1); a=cap(p,A,B,.040,.078); a=a-k*.0046*(np.abs(np.sin(t*33+1.5*np.sin(an+.7)+1.9*W))**.8-.62)-.0016*np.exp(-((t-.012)/.008)**2)+.0015*noise3(p,58,9)*np.clip(t/.03,0,1)
        c=cap(p,A,B,.0345,.060); a=np.maximum(a,-t-.004); a=smax(a,-np.maximum(c,t-.05),.003); return np.maximum(a,t-.63)
    V=[];N=[];C=[];T=[];o=0
    for fn,lo,hi,st,tg,col in ((glove,(-.03,-.10,-.135),(.075,.066,.034),.00115,7600,[.050,.046,.044,.35]),(lambda p:np.minimum(skin(p),nail(p)),(-.040,-.044,-.064),(.032,.060,.034),.0009,6400,None),(sleeve,(-.02,-.56,-.65),(.34,.03,-.02),.0034,5200,[.034,.030,.031,.28])):
        v,fc=mesh(fn,lo,hi,st,tg); n=grad(fn,v); P=tuple(v.T); m=.5+.5*noise3(P,210,11)
        if col: c=np.tile(np.array(col,float),(len(v),1)); c[:,:3]*=(.80+.40*m)[:,None]
        else:
            nl=nail(P)<skin(P)+.0001; c=np.where(nl[:,None],np.array([.47,.30,.225,1.3]),np.array([.345,.185,.125,.70])); tip=np.clip(1-np.abs(v[:,0]+.021)/.012,0,1); c[:,0]+=.045*tip*(~nl); c[:,:3]*=(.86+.28*m)[:,None]
            cr=np.exp(-((v[:,0]-.013)/.0016)**2)*(v[:,1]>.03)+np.exp(-((v[:,0]+.010)/.0012)**2)*(v[:,1]>.02); c[:,:3]*=(1-.30*cr*(~nl))[:,None]
        V.append(v);N.append(n);C.append(c);T.append(fc+o);o+=len(v)
    v=np.concatenate(V); save(f'{OUT}/hand.json',to_y_up(v),to_y_up(np.concatenate(N)),np.concatenate(C),np.concatenate(T))
def lady_body(): # sol eli korkulukta; iniyor
    def f(p):
        x,y,z=p; q=(np.abs(x),y,z)
        sk=ell(p,(0,-.02,.86),(.205,.175,.24)); h=np.clip((z-.20)/.66,0,1); w=.195-.030*h+.010*np.sin(np.arctan2(y+.02,x)*7)*(1-h); skirt=np.maximum(L(x/1.06,(y+.02)/.92)-w,np.maximum(.205+.012*np.sin(np.arctan2(y,x)*3)-z,z-.95)); a=smin(sk,skirt*.9,.05)
        a=smin(a,ell(p,(0,.02,1.08),(.195,.150,.22)),.09); a=smin(a,ell(p,(0,-.030,1.21),(.185,.125,.125)),.07)            # gövde ve kambur
        a=smin(a,cap(p,(0,.06,1.26),(0,.155,1.335),.058),.04); a=smin(a,ell(p,(0,.200,1.385),(.078,.100,.108)),.03)            # boyun, baş
        a=smin(a,ell(p,(0,.170,1.400),(.094,.098,.108)),.02); a=smin(a,cap(p,(0,.235,1.285),(0,.245,1.245),.022,.010),.02)      # tülbent ve düğümü
        a=smin(a,cap(p,(0,.292,1.375),(0,.304,1.362),.012,.010),.02)                                                            # burun
        a=smin(a,cap(p,(.175,.02,1.20),(.225,.00,.95),.060,.050),.05); a=smin(a,cap(p,(.225,.00,.95),(.150,.17,.86),.046,.034),.03); a=smin(a,ell(p,(.13,.20,.855),(.034,.045,.030)),.02) # sağ kol karnında
        a=smin(a,cap(p,(-.175,.02,1.20),(-.290,.06,1.03),.060,.048),.05); a=smin(a,cap(p,(-.290,.06,1.03),(-.395,.25,.985),.044,.030),.03)   # sol kol korkulukta
        a=smin(a,cap(p,(-.395,.25,.985),(-.420,.325,.965),.026,.020),.015)
        return a
    v,fc=mesh(f,(-.47,-.26,.18),(.33,.37,1.53),.011,2600); n=grad(f,v); save(f'{OUT}/lady_body.json',to_y_up(v),to_y_up(n),np.tile([.02,.02,.024,.3],(len(v),1)),fc)
def man_body():
    def f(p):
        x,y,z=p; q=(np.abs(x),y,z)
        a=ell(p,(0,0,1.20),(.215,.150,.30)); a=smin(a,ell(p,(0,-.01,1.40),(.235,.125,.13)),.08); coat=np.maximum(L(x/1.15,y/.86)-(.205-.02*np.clip((z-.62)/.5,0,1)),np.maximum(.60-z,z-1.25)); a=smin(a,coat,.06)
        a=smin(a,cap(p,(0,.0,1.48),(0,.03,1.58),.060),.03); a=smin(a,ell(p,(0,.045,1.655),(.078,.100,.118)),.02)
        cp=smax(ell(p,(0,.035,1.735),(.108,.128,.050)),1.715-z,.01); a=smin(a,np.minimum(cp,ell(p,(0,.150,1.716),(.082,.062,.012))),.008)   # kasket
        a=smin(a,cap(q,(.225,-.01,1.40),(.285,-.02,1.12),.066,.056),.05); a=smin(a,cap(q,(.285,-.02,1.12),(.270,.06,.86),.052,.042),.03); a=smin(a,ell(q,(.268,.075,.80),(.032,.042,.058)),.02)
        return a
    v,fc=mesh(f,(-.37,-.20,.57),(.37,.24,1.80),.012,2400); n=grad(f,v); save(f'{OUT}/man_body.json',to_y_up(v),to_y_up(n),np.tile([.02,.02,.024,.3],(len(v),1)),fc)
def man_leg(): # merkez kalça; aşağı doğru
    def f(p): a=cap(p,(0,0,0),(0,.01,-.43),.088,.066); a=smin(a,cap(p,(0,.01,-.43),(0,-.01,-.80),.064,.050),.03); return smin(a,ell(p,(0,.07,-.845),(.050,.135,.050)),.02)
    v,fc=mesh(f,(-.11,-.13,-.92),(.11,.23,.11),.012,700); n=grad(f,v); save(f'{OUT}/man_leg.json',to_y_up(v),to_y_up(n),np.tile([.02,.02,.024,.3],(len(v),1)),fc)
for w in which: globals()[w]()
