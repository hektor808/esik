# Kumaş simülasyonları: örtülü mobilyalar, koltukta oturan örtülü figür (çarşafın inişi), çöp torbası.
import sys; sys.path.insert(0,'.')
import bpy, bmesh, math, time
from sdf import *
OUT=sys.argv[1]; which=sys.argv[2]; PREVIEW=len(sys.argv)>3   # üçüncü değer verilirse yalnız oturuş (hızlı bakış)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def link(o): sc.collection.objects.link(o); return o
def from_data(n,v,f): me=bpy.data.meshes.new(n); me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); me.update(); return link(bpy.data.objects.new(n,me))
def rbox(n,c,s,r=.04):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=(v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2])
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=3,profile=.5,affect='EDGES'); me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(n,me))
def collide(o,th=.012,fr=14.): m=o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=th; o.collision.thickness_inner=.05; o.collision.cloth_friction=fr; o.collision.damping=.6; return o
def sheet(c,sx,sy,nx,ny,z,rot=0.,wob=.0):
    v=[];f=[]
    for j in range(ny+1):
        for i in range(nx+1): x=(i/nx-.5)*sx; y=(j/ny-.5)*sy; X=x*math.cos(rot)-y*math.sin(rot); Y=x*math.sin(rot)+y*math.cos(rot); v.append((c[0]+X,c[1]+Y,z+wob*math.sin(x*7+y*3)))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; f.append((a,a+1,a+nx+2,a+nx+1))
    return from_data('sheet',v,f)
def cloth(o,mass=.32,stiff=18,bend=.6,air=1.2,q=7,selfc=True,dist=.007):
    m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=q; s.mass=mass; s.air_damping=air; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=6; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=6; s.bending_damping=.6
    k=m.collision_settings; k.collision_quality=3; k.distance_min=dist; k.use_self_collision=selfc; k.self_distance_min=.006; k.self_friction=6; return m
def run(o,n,rec=None,log=40):
    out={}; t=time.time(); sc.frame_start=1; sc.frame_end=n
    for m in o.modifiers:
        if m.type=='CLOTH': m.point_cache.frame_start=1; m.point_cache.frame_end=n
    for i in range(1,n+1):
        sc.frame_set(i)
        if i==n or (rec and i in rec):
            e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); M=e.to_mesh(); a=np.empty(len(M.vertices)*3,np.float32); M.vertices.foreach_get('co',a); out[i]=a.reshape(-1,3).astype(float).copy(); e.to_mesh_clear()
    print('sim',n,'kare',round(time.time()-t,1),'sn'); return out
def faces(o): return np.array([[p.vertices[a],p.vertices[b],p.vertices[c]] for p in o.data.polygons for a,b,c in ((0,1,2),(0,2,3))])
def vnorm(v,f): n=np.zeros_like(v); fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); [np.add.at(n,f[:,k],fn) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def smooth(v,nx,ny,k=1): # ızgara yumuşatma
    a=v.reshape(ny+1,nx+1,3).copy()
    for _ in range(k): b=a.copy(); b[1:-1,1:-1]=a[1:-1,1:-1]*.6+.1*(a[:-2,1:-1]+a[2:,1:-1]+a[1:-1,:-2]+a[1:-1,2:]); a=b
    return a.reshape(-1,3)
def out(name,v,f,nx,ny,sx,sy,col=(.60,.575,.51,.35),frames=None):
    uv=np.stack([np.tile(np.linspace(-sx/2,sx/2,nx+1),ny+1),np.repeat(np.linspace(-sy/2,sy/2,ny+1),nx+1)],1)
    V=to_y_up(v); ex={}
    if frames is not None:
        allv=np.concatenate([to_y_up(x) for x in frames]+[V]); lo=allv.min(0); hi=allv.max(0); sz=hi-lo; ex['frames']=[{'pos':b64(np.round((to_y_up(x)-lo)/sz*65535).astype('<u2')),'nrm':b64(np.round(to_y_up(vnorm(x,f))*127).astype(np.int8))} for x in frames]
        V2=np.concatenate([V]); d=(lo,sz)
    C=np.tile(np.array(col,float),(len(V),1)); save(f'{OUT}/{name}.json',V,to_y_up(vnorm(v,f)),C,f,uv,ex)
    if frames is not None: # ortak kutu
        j=json.load(open(f'{OUT}/{name}.json')); j['lo']=[round(float(x),5) for x in d[0]]; j['sz']=[round(float(x),5) for x in d[1]]; j['pos']=b64(np.round((V-d[0])/d[1]*65535).astype('<u2')); json.dump(j,open(f'{OUT}/{name}.json','w'))
sc.gravity=(0,0,-9.81)
floor=collide(rbox('floor',(0,0,-.05),(8,8,.1),.01),.004,30)

# Koltuk: ön -y yönüne bakar
def armchair(): return [collide(rbox('seat',(0,.02,.215),(.54,.64,.31),.06),.008),collide(rbox('back',(0,.33,.46),(.58,.15,.78),.07),.008),collide(rbox('aL',(-.300,.05,.25),(.10,.58,.42),.045),.008),collide(rbox('aR',(.300,.05,.25),(.10,.58,.42),.045),.008)]
def sitter(p): # 78 yaşında, ufak tefek; arkasına yaslanmış, başı öne ve yana düşmüş, elleri kucağında kavuşmuş
    x,y,z=p; q=(np.abs(x),y,z)
    a=ell(p,(0,.13,.60),(.175,.14,.26)); a=smin(a,ell(p,(0,.10,.83),(.195,.118,.125)),.06)
    a=smin(a,ell(q,(.180,.090,.930),(.074,.070,.056)),.030)                                                                  # omuz başları
    a=smin(a,cap(p,(0,.075,.95),(.008,.02,1.05),.046),.022); a=smin(a,ell(p,(.018,-.010,1.145),(.078,.098,.112)),.016)         # ince boyun, baş
    a=smin(a,ell(p,(.014,.050,1.135),(.086,.080,.098)),.02)                                                                   # topuz
    a=smin(a,ell(p,(.020,-.078,1.072),(.036,.032,.032)),.022); a=smin(a,cap(p,(.020,-.103,1.168),(.021,-.134,1.118),.010,.016),.012); a=smin(a,ell(p,(.020,-.086,1.186),(.060,.024,.016)),.016)   # çene, burun, kaş
    a=smin(a,cap(q,(.205,.085,.905),(.240,.030,.660),.052,.042),.020); a=smin(a,cap(q,(.240,.030,.660),(.060,-.205,.580),.040,.033),.020)   # kollar
    a=smin(a,ell(p,(0,-.215,.570),(.078,.052,.040)),.02)                                                                       # kavuşmuş eller
    a=smin(a,cap(q,(.095,.04,.47),(.100,-.430,.505),.080,.064),.035); a=smin(a,cap(q,(.100,-.430,.490),(.088,-.440,.10),.060,.042),.02)   # dizler
    return a
if which=='chair':
    ch=armchair(); v,f=mesh(sitter,(-.36,-.56,.02),(.36,.36,1.30),.010,11000); b=from_data('body',v-np.array([0,0,.45]),f); b.location=(0,0,.45); collide(b,.009,30)
    nx,ny=80,88; sx,sy=2.05,2.30; o=sheet((0,-.06),sx,sy,nx,ny,1.42,wob=.004); k=cloth(o,mass=.30,bend=.10,air=1.,stiff=16,q=11,dist=.006); k.settings.shear_stiffness=3; k.settings.shrink_min=-.02; k.collision_settings.collision_quality=5
    F=165; b.keyframe_insert('scale',frame=F); b.keyframe_insert('location',frame=F); b.scale=(.02,.02,.02); b.location=(0,.05,.25); b.keyframe_insert('scale',frame=F+10); b.keyframe_insert('location',frame=F+10)
    for g,fr in ((-9.81,1),(-9.81,F-2),(-1.9,F+1),(-1.9,F+60),(-7.,F+90)): sc.gravity=(0,0,g); sc.keyframe_insert('gravity',frame=fr)
    rec=[F]+([] if PREVIEW else [F+k for k in (7,13,19,25,31,38,46,56,70,90,118)]); R=run(o,rec[-1],rec); fr=[smooth(R[k],nx,ny,2) for k in rec]; out('sheet_chair',fr[0],faces(o),nx,ny,sx,sy,frames=fr)
elif which=='sofa':
    for c,s,r in [((0,.02,.23),(1.50,.68,.36),.06),((0,.34,.47),(1.60,.18,.80),.07),((-.84,.02,.31),(.16,.72,.54),.06),((.84,.02,.31),(.16,.72,.54),.06)]: collide(rbox('s',c,s,r))
    nx,ny=84,56; sx,sy=3.0,2.0; o=sheet((.06,.0),sx,sy,nx,ny,1.0,rot=.05,wob=.004); cloth(o,bend=.9); R=run(o,110); out('sheet_sofa',smooth(R[110],nx,ny),faces(o),nx,ny,sx,sy)
elif which=='table':
    bm=bmesh.new(); bmesh.ops.create_cone(bm,segments=40,radius1=.50,radius2=.50,depth=.04,cap_ends=True); [setattr(v.co,'z',v.co.z+.74) for v in bm.verts]; me=bpy.data.meshes.new('t'); bm.to_mesh(me); collide(link(bpy.data.objects.new('t',me)))
    collide(rbox('leg',(0,0,.36),(.09,.09,.72),.01)); collide(rbox('v',(.06,.04,.84),(.11,.11,.17),.05))
    nx,ny=60,60; sx=sy=1.75; o=sheet((0,0),sx,sy,nx,ny,1.05,rot=.4,wob=.003); cloth(o,bend=.8); R=run(o,110); out('sheet_table',smooth(R[110],nx,ny),faces(o),nx,ny,sx,sy)
elif which=='stand': # örtülü askılık: karanlıkta ayakta duran biri sanılır
    def st(p):
        x,y,z=p; a=ell(p,(0,0,1.63),(.075,.085,.10)); a=smin(a,cap(p,(-.19,0,1.38),(.19,0,1.38),.045),.06); a=smin(a,cap(p,(0,0,1.56),(0,0,1.38),.04),.04); return smin(a,cap(p,(0,0,1.4),(0,0,.1),.10,.15),.07)
    v,f=mesh(st,(-.30,-.30,.0),(.30,.30,1.80),.018,4000); collide(from_data('st',v,f),.012,16)
    nx,ny=56,74; sx,sy=2.1,2.8; o=sheet((0,.02),sx,sy,nx,ny,1.80,rot=.12,wob=.003); cloth(o,bend=.9,stiff=22); R=run(o,120); out('sheet_stand',smooth(R[120],nx,ny),faces(o),nx,ny,sx,sy)
elif which=='bag':
    nx,ny=64,34; v=[];f=[]
    for j in range(ny+1):
        t=j/ny; wv=0.
        if t<.16: r=.158*(t/.16)**.55; z=.012
        elif t<.60: u=(t-.16)/.44; r=.158+.022*math.sin(u*math.pi); z=.012+.235*u
        elif t<.88: u=(t-.60)/.28; r=.158*(1-u)**.8*.93+.014; z=.247+.185*u**.9
        elif t<.92: r=.014; z=.432+.02*(t-.88)/.04
        else: u=(t-.92)/.08; r=.014+.052*u; z=.452+.055*u; wv=.018*u
        for i in range(nx): a=i/nx*2*math.pi; R_=r+wv*math.sin(a*9)+wv*.5*math.sin(a*5+1); v.append((math.cos(a)*R_,math.sin(a)*R_,z+wv*.6*math.sin(a*4)))
    for j in range(ny):
        for i in range(nx): a=j*nx+i; b=j*nx+(i+1)%nx; f.append((a,b,b+nx,a+nx))
    o=from_data('bag',v,f); vg=o.vertex_groups.new(name='pin'); vg.add([j*nx+i for j in range(ny+1) for i in range(nx) if j/ny>=.87],1,'REPLACE')
    m=cloth(o,mass=.12,bend=.25,stiff=12,air=1.,q=8,dist=.005); m.settings.vertex_group_mass='pin'
    rr=np.random.default_rng(3)
    for c,s in [((.02,.01,.09),.085),((-.06,.03,.10),.075),((.05,-.06,.11),.075),((.0,.05,.20),.08),((-.03,-.04,.22),.075),((.045,.02,.27),.06)]:
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=s); [setattr(q,'co',q.co*(1+.25*rr.random())) for q in bm.verts]; [setattr(q,'co',(q.co.x+c[0],q.co.y+c[1],q.co.z+c[2])) for q in bm.verts]; me=bpy.data.meshes.new('g'); bm.to_mesh(me); collide(link(bpy.data.objects.new('g',me)),.006,8)
    o.location=(0,0,0); R=run(o,70); w=R[70]; F=faces(o); V=to_y_up(w); C=np.tile([.012,.013,.017,1.25],(len(V),1)); C[[j*nx+i for j in range(ny+1) for i in range(nx) if .875<=j/ny<=.925]]=[.30,.26,.17,.4]
    save(f'{OUT}/bag.json',V,to_y_up(vnorm(w,F)),C,F)
