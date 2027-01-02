# Kumaş simülasyonu yardımcıları: çarpışan gövdeler, çarşaf, çözücü, çıktı. cloth.py ve oda.py kullanır; ilk değer çıktı klasörüdür.
import bpy, bmesh, math, time, sys
from sdf import *
OUT=sys.argv[1]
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
