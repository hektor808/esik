# Gölge gövdeleri: Nebahat Hanım ve Rıza Efendi (eller: hands.py).  Blender: x sağ, y ileri, z yukarı
import sys; sys.path.insert(0,'.')
from sdf import *
OUT=sys.argv[1]; which=sys.argv[2:] or ['lady_body','man_body','man_leg']
def noise3(p,f,seed=0): # ucuz pürüz
    r=np.random.default_rng(seed); a=0.
    for _ in range(7): d=r.normal(size=3); d*=f*(.6+.9*r.random())/np.linalg.norm(d); a=a+np.sin(p[0]*d[0]+p[1]*d[1]+p[2]*d[2]+r.random()*6.28)
    return a/4.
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
