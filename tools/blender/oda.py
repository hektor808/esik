# Kapıcı odasının yumuşak eşyası. python oda.py <çıktı> <battaniye|yastik|minder|palto|yorgan|kasket|canta> [hızlı]
# Eksenler: x yan, y derinlik, z yukarı; çıktı y-yukarı (oyundaki z = -y).
import sys; sys.path.insert(0,'.')
from kumas import *
which=sys.argv[2]; sc.gravity=(0,0,-9.81)
def area_mix(v,f): return vnorm(v,f)
def pad(nx,ny,sx,sy,t=.012): # kenarları ortak iki ızgara: içi boş yastık yüzü
    v=[];f=[];ix={}
    def V(i,j,k):
        b=i in(0,nx) or j in(0,ny); key=(i,j,0 if b else k)
        if key not in ix: u,w=i/nx*2-1,j/ny*2-1; r=.10; x,y=(1-.5*r*w**6)*u,(1-.5*r*u**6)*w; ix[key]=len(v); v.append((x*sx/2,y*sy/2,0 if b else (t if k else -t)))
        return ix[key]
    for k in(0,1):
        for j in range(ny):
            for i in range(nx): q=(V(i,j,k),V(i+1,j,k),V(i+1,j+1,k),V(i,j+1,k)); f.append(q if k else q[::-1])
    return v,f
def inflate(o,press,mass,bend,stiff,shrink=-.0,dist=.004):
    m=cloth(o,mass=mass,bend=bend,stiff=stiff,air=2.,q=9,dist=dist); s=m.settings; s.use_pressure=True; s.uniform_pressure_force=press; s.pressure_factor=1; s.shrink_min=shrink; s.shear_stiffness=stiff*.7; return m
def tri(o): return np.array([[p.vertices[a],p.vertices[b],p.vertices[c]] for p in o.data.polygons for a,b,c in (((0,1,2),(0,2,3)) if len(p.vertices)==4 else ((0,1,2),))])
def lap(v,f,k=1,w=.5,pin=None): # kenarları yerinde tutan yumuşatma
    from collections import defaultdict
    E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); n=len(v); S=np.sort(E,1); u,c=np.unique(S,axis=0,return_counts=True); bd=np.zeros(n,bool); bd[u[c==1].ravel()]=True
    if pin is not None: bd|=pin
    for _ in range(k): a=np.zeros_like(v); d=np.zeros(n); np.add.at(a,u[:,0],v[u[:,1]]); np.add.at(a,u[:,1],v[u[:,0]]); np.add.at(d,u[:,0],1); np.add.at(d,u[:,1],1); t=a/np.maximum(d,1)[:,None]; v=np.where(bd[:,None],v,v*(1-w)+t*w)
    return v

if which=='battaniye': # sedirin üstündeki çizgili kilim: duvar x=0, ön kenar x=.84, boyu y
    collide(rbox('duvar',(-.05,0,.5),(.1,2.6,1.4),.01),.004,20); collide(rbox('dosek',(.42,0,.315),(.84,2.0,.19),.055),.006,26); collide(rbox('kasa',(.42,0,.17),(.80,1.98,.10),.01),.004,20)
    nx,ny=40,66; sx,sy=1.13,1.80; o=sheet((.022+sx/2,.08),sx,sy,nx,ny,.428); me=o.data
    for q in me.vertices: x,y,z=q.co; k=min(1,max(0,(x-.05)/.2)); q.co.z=z+k*(.016+.012*math.sin(x*9+y*4.3)+.009*math.sin(y*13-x*5+1)+.006*math.sin(y*27+2))
    vg=o.vertex_groups.new(name='pin'); vg.add([j*(nx+1) for j in range(ny+1)],1,'REPLACE') # duvar kenarı döşeğin arkasına sıkışık
    k=cloth(o,mass=.45,bend=.55,air=1.4,stiff=22,q=9,dist=.005); k.settings.vertex_group_mass='pin'; k.settings.shrink_min=-.022; R=run(o,120); w=smooth(R[120],nx,ny,1); out('battaniye',w,faces(o),nx,ny,sx,sy,col=(1,1,1,.5))
elif which in('yastik','minder'):
    Y=which=='yastik'; nx,ny,sx,sy=(26,18,.68,.44) if Y else (24,18,.62,.46); v,f=pad(nx,ny,sx,sy); o=from_data('yastik',v,f)
    collide(rbox('dosek',(.42,0,.33),(.9,2.2,.19),.05),.004,40); wall=collide(rbox('duvar',(-.05,0,.8),(.1,2.6,1.4),.01),.004,30)
    if Y: o.rotation_euler=(0,0,math.pi/2+.10); o.location=(.42,0,.50)
    else: o.rotation_euler=(0,math.radians(-66),0); bpy.context.view_layer.update(); o.rotation_mode='QUATERNION'; from mathutils import Quaternion as Q; o.rotation_quaternion=Q((0,1,0),math.radians(72))@Q((0,0,1),math.pi/2); o.location=(.185,0,.66)
    bpy.context.view_layer.update(); M=np.array(o.matrix_world); bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bm.to_mesh(o.data); bm.free(); o.matrix_world=__import__('mathutils').Matrix.Identity(4)
    m=inflate(o,4 if Y else 7,.05,.8 if Y else 2.,14 if Y else 22,-.03 if Y else -.01)
    R=run(o,110); w=R[110]; F=tri(o); w=lap(w,F,1,.35); V=to_y_up(w); uv=np.array([(a[0]/2+(0 if a[2]>=0 else 1),a[1]/2) for a in v])
    C=np.tile([1,1,1,.4],(len(V),1)); print('kutu',V.min(0).round(3),V.max(0).round(3)); save(f'{OUT}/{which}.json',V,to_y_up(vnorm(w,F)),C,F,uv)
# ---- yontulan eşya
def boya(v,n,c,name,f,uv=None): save(f'{OUT}/{name}.json',to_y_up(v),to_y_up(n),c,f,uv)
if which=='yorgan': # dörde katlanmış saten yorgan: ön kenarda iki yuvarlak kat, uçlarda beyaz astar
    r=.0205; gap=.0425; X0,X1=-.20,.205; hy=.235; seg=[]; x1=lambda i: X1-.006*(i//2)
    for i in range(4):
        z=.021+i*gap; a,b=(X0+.004*i,z),(x1(i),z); seg.append((a,b) if i%2==0 else (b,a))
        if i<3: # dönüş
            c=(x1(i) if i%2==0 else X0+.004*i, z+gap/2); s=1 if i%2==0 else -1; p=[(c[0]+s*math.sin(t)*gap/2*1.05,c[1]-math.cos(t)*gap/2) for t in np.linspace(0,math.pi,9)]; seg+=list(zip(p[:-1],p[1:]))
    def d2(x,z):
        m=np.full(x.shape,9.)
        for (ax,az),(bx,bz) in seg: dx,dz=bx-ax,bz-az; h=np.clip(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz+1e-12),0,1); m=np.minimum(m,np.hypot(x-ax-dx*h,z-az-dz*h))
        return m
    def f0(p):
        x,y,z=p; sag=.012*np.clip((np.abs(y)-.10)/.14,0,1)**2*np.clip(z/.17,0,1); zz=z+sag+.004*np.sin(y*9+x*4)*np.clip(z/.1,0,1); u=x+z*.6
        puf=.0042*(np.abs(np.sin((u+y)*math.pi/.088))*np.abs(np.sin((u-y)*math.pi/.088)))**.45-.0022
        return smax(d2(x,zz)-r-puf*np.clip(1-np.abs(y)/(hy+.01),0,1)**.25,np.abs(y+.004*np.sin(z*60))-hy,.016)
    K=hy-.042; V=[];F_=[];N_=[];C=[];nn=0
    for fn,hd,col in ((lambda p:np.maximum(f0(p),np.abs(p[1])-K),4400,(.150,.012,.024,1.25)),(lambda p:np.maximum(f0(p),K-p[1]),900,(.52,.48,.40,.4)),(lambda p:np.maximum(f0(p),K+p[1]),900,(.52,.48,.40,.4))):
        v,f=mesh(fn,(-.26,-.27,-.01),(.27,.27,.20),.0052,hd); k=np.abs(np.abs(v[:,1])-K)>1.5e-3; fk=k[f].any(1); f=f[fk]; u=np.unique(f); mp=-np.ones(len(v),int); mp[u]=np.arange(len(u)); v=v[u]; f=mp[f]; V.append(v); F_.append(f+nn); nn+=len(v); N_.append(grad(f0,v,1e-3)); C.append(np.tile(col,(len(v),1)))
    boya(np.concatenate(V),np.concatenate(N_),np.concatenate(C),'yorgan',np.concatenate(F_))
elif which=='kasket': # sekiz dilimli kasket; açık yüzü duvara (z-), siperi aşağı (y-)
    def f0(p):
        x,y,z=p; a=np.arctan2(y-.012,x); rr=L(x,y-.012); dil=.0032*np.exp(-(np.sin(a*4)*rr/.006)**2)*np.clip(rr/.03,0,1)*np.clip((.150-rr)/.02,0,1); puf=.005*np.abs(np.sin(a*4))*np.clip(rr/.07,0,1)
        t=ell((x,y-.012-.10*z,z),(0,0,.030),(.136+.004*np.sin(a*3+1),.140,.040)); t=t-puf*.6+dil; t=smin(t,ell(p,(0,.012,.014),(.098,.108,.030)),.02); ic=ell(p,(0,.010,-.010),(.088,.098,.040)); t=smax(t,-ic,.006); t=np.maximum(t,-z-.004)
        t=smin(t,ell(p,(0,.012,.0695),(.0085,.0085,.0045)),.002)
        yy=y+.098; e=(L(x/.088,(y+.070)/.082)-1)*.08; sz=z-(.016+.10*yy-.9*x*x-.5*np.clip(-yy,0,1)); s=smax(smax(np.abs(sz)-.0030,e,.004),y+.070,.004); return smin(t,s,.004)
    v,f=mesh(f0,(-.155,-.175,-.012),(.155,.17,.085),.0034,3600); n=grad(f0,v,8e-4); rg=np.random.default_rng(2); k=(.82+.30*((np.floor(v[:,0]*210)+np.floor(v[:,1]*210))%2))[:,None]; C=np.concatenate([np.array([.060,.054,.046])*k,np.full((len(v),1),.35)],1); uv=np.stack([v[:,0],v[:,1]+v[:,2]],1); boya(v,n,C,'kasket',f,uv)
elif which=='canta': # eski deri alet çantası: ağzı çıtalı, iki kayışlı
    def govde(p):
        x,y,z=p; t=np.clip(z/.20,0,1); w=.098-.060*t**1.5+.010*np.sin(x*11+2)*(1-t)*np.clip(np.abs(y)*12,0,1); h=.200+.010*np.sin(x*8+.6)-.014*(x/.2)**2; e=.205-.020*t+.006*np.cos(y*30)*(1-t); return smax(smax(np.abs(y)-w,np.abs(x)-e,.030),smax(z-h,-z,.012),.016)
    def kayis(p): x,y,z=p; g=govde(p); return smax(np.abs(np.abs(x)-.105)-.014,np.abs(g-.0005)-.0036,.002)
    def cita(p): return box(p,(0,0,.203),(.188,.0115,.0085),.004)
    def sap(p):
        x,y,z=p; q=(np.abs(x),y,z); pts=[(.085,0,.208),(.082,.004,.240),(.055,.012,.272),(0,.016,.284)]; d=np.full(x.shape,9.)
        for a,b in zip(pts[:-1],pts[1:]): d=np.minimum(d,cap(q,a,b,.0078 if a[0]<.08 else .006,.0085 if b[0]<.06 else .006))
        return d
    def toka(p): x,y,z=p; q=(np.abs(x)-.105,np.abs(y)-.078,z-.118); return np.maximum(box(q,(0,0,0),(.0185,.010,.015),.003),-box(q,(0,0,0),(.0115,.03,.0085),.002))
    F=[govde,kayis,cita,sap,toka]; f0=lambda p: np.minimum.reduce([g(p) for g in F]); v,f=mesh(f0,(-.23,-.13,-.01),(.23,.13,.305),.0042,5200); n=grad(f0,v,8e-4); P=tuple(v.T); k=np.argmin(np.stack([g(P) for g in F],1),1); K=np.array([[.060,.030,.015,.95],[.115,.055,.024,1.0],[.10,.085,.05,1.2],[.085,.040,.018,1.1],[.40,.30,.13,1.3]])[k]; asn=np.clip((v[:,2]-.02)/.05,0,1); K[:,:3]*=(.72+.28*asn)[:,None]; boya(v,n,K,'canta',f)
elif which=='palto': # tahta askıda eski yün palto; önü -y, duvar +y. Omuzları dolu durduğu için karanlıkta biri sanılır
    def sdp(x,z,P): # çokgen uzaklığı
        P=np.array(P,float); d=np.full(x.shape,9e9); s=np.ones(x.shape); n=len(P); j=n-1
        for i in range(n): e=P[j]-P[i]; wx,wz=x-P[i,0],z-P[i,1]; t=np.clip((wx*e[0]+wz*e[1])/(e@e),0,1); d=np.minimum(d,(wx-e[0]*t)**2+(wz-e[1]*t)**2); c=np.stack([z>=P[i,1],z<P[j,1],e[0]*wz>e[1]*wx]); s=np.where(c.all(0)|(~c).all(0),-s,s); j=i
        return s*np.sqrt(d)
    rx=spline([.40,.62,.95,1.15,1.30,1.42],[.262,.240,.208,.214,.200,.150]); ry=spline([.40,.62,.95,1.15,1.30,1.42],[.082,.072,.060,.068,.058,.046]); rg=np.random.default_rng(11)
    KV=[(-.205,.030,.030,-.05),(-.120,.026,.024,.06),(-.050,.020,.018,.02),(.052,.024,.026,-.04),(.118,.022,.020,.05),(.190,.030,.030,.07),(.010,.016,-.014,.0)]
    def kat(x,y,z): # askıdan eteğe açılan düşey katlar
        A=np.clip((1.22-z)/.62,0,1)**1.25; f=np.zeros(x.shape)
        for c,w,h,e in KV: f=f+h*np.exp(-((x-c-e*(1.1-z))/(w*(1+.25*A)))**2)
        return f*A*np.where(y<0,1,.35)*.62
    def ham(p):
        x,y,z=p; yy=y+.010*np.clip((z-1.0)/.4,0,1); d=(np.power(np.abs(x/rx(z))**2.5+np.abs(yy/ry(z))**2.5,1/2.5)-1)*np.minimum(ry(z)*1.25,rx(z)); return d-kat(x,y,z)
    def govde(p):
        x,y,z=p; d=smax(ham(p),(z-1.402+.30*np.abs(x)+.9*np.maximum(np.abs(x)-.16,0)**1.5)*.95,.035); ust=.0055*(1-np.clip((x-.016-.02*(1.0-z)+.0015)/.003,0,1))*(y<0)*np.clip((1.10-z)/.16,0,1); return smax(d-ust,-(z-.425-.008*np.sin(x*16+1)-.004*np.sin(x*41))*.95,.006)
    def kol(p):
        x,y,z=p; k=np.sign(x); ax=np.abs(x); q=(ax,(y+.004)*1.22,z); e=np.where(x<0,.012,.0); d=smin(cap((q[0]-e,q[1],q[2]),(.182,-.002,1.268),(.250,-.018,1.030),.061,.059),cap((q[0]-e,q[1],q[2]),(.252,-.018,1.030),(.256+.0,-.052,.770),.060,.052),.03)
        d=d+.0038*np.sin(z*92+x*30+y*40)*np.exp(-((z-1.035)/.070)**2)+.0022*np.sin(z*130+y*60)*np.exp(-((z-.83)/.05)**2); return smax(smax(d,-(z-.752)*.97,.006),-np.maximum(cap((q[0]-e,q[1],q[2]),(.255,-.050,.79),(.257,-.056,.70),.042),z-.80),.004)
    def levha(p,poly,t=.0042,o=.0045): x,y,z=p; return np.maximum(smax(np.abs(ham(p)-o)-t,sdp(x,z,poly),.0022),y+.005)
    SOL=[(.022,1.095),(-.030,1.330),(-.060,1.392),(-.112,1.352),(-.100,1.312),(-.128,1.292),(-.062,1.170)]; SAG=[(.022,1.095),(.052,1.330),(.070,1.392),(.118,1.352),(.106,1.312),(.132,1.292),(.082,1.170)]
    def klapa(p): return np.minimum(levha(p,SOL,.0040,.0065),levha(p,SAG,.0040,.0040))
    def yaka(p): # dik bant ve devrik yaka
        x,y,z=p; yy=y-.004; r=L(x,yy*1.42); kon=.070+(1.434-z)*.62; a=smax(np.abs(r-kon)*.80-.0045,np.abs(z-1.400)-.034,.004); b=smax(np.abs(r-.066)-.0045,np.abs(z-1.410)-.026,.004); on=(-(y+.030)+np.abs(x)*.9); return smax(smin(a,b,.006),-(on+.0)*.0-np.where(y<-.034,.02-np.abs(x)*.30,-.02),.004)
    def v_ac(p): return np.maximum(sdp(p[0],p[2],[(.022,1.105),(-.045,1.372),(-.045,1.45),(.055,1.45),(.055,1.372)]),p[1]+.004)
    def cep(p): x,y,z=p; return np.minimum(levha(p,[(-.190,.800),(-.066,.812),(-.066,.762),(-.188,.748)],.0036,.0040),levha(p,[(.084,.812),(.205,.798),(.203,.746),(.084,.762)],.0036,.0040))
    DG=[(-.004,1.060),(-.001,.930),(.003,.800),(.008,.670)]
    def dugme(p): x,y,z=p; r=np.minimum.reduce([np.hypot(x-a,z-b) for a,b in DG]); return np.maximum(smax(np.abs(ham(p)-.0095)-.0032,r-.0128,.002),y+.01)
    def ana(p): return smin(smax(govde(p),-smax(v_ac(p),-(ham(p)+.016),.004),.005),kol(p),.012)
    F=[ana,klapa,yaka,cep,dugme]; f0=lambda p: np.minimum.reduce([g(p) for g in F]); v,f=mesh(f0,(-.34,-.17,.40),(.34,.14,1.46),.0052,11500); n=grad(f0,v,9e-4); P=tuple(v.T); k=np.argmin(np.stack([g(P) for g in F],1),1)
    K=np.array([[.078,.066,.054,.35],[.086,.073,.060,.35],[.050,.040,.034,.35],[.074,.062,.051,.35],[.030,.018,.011,1.5]])[k]; ic=(k==0)&(v_ac(P)<.002)&(ham(P)<-.004); K[ic]=[.018,.013,.012,.5]; K[(kol(P)<.001)&(v[:,2]<.80)&(cap((np.abs(P[0]),(P[1]+.004)*1.22,P[2]),(.255,-.050,.79),(.257,-.056,.70),.043)<.0)]=[.014,.010,.010,.4]; K[:,:3]*=(.86+.22*rg.random(len(v)))[:,None]; uv=np.stack([v[:,0]+v[:,1]*.8,v[:,2]],1); boya(v,n,K,'palto',f,uv)
