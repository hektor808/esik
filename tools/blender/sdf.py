# Küçük SDF heykel kütüphanesi: alanı ızgarada hesapla, yüzeyi çıkar, sadeleştir, normalleri alandan al.
import numpy as np, json, base64, os, sys
from skimage import measure
def L(*a): return np.sqrt(sum(x*x for x in a))
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r): # elipsoid (yaklaşık uzaklık)
    q=[(p[i]-c[i])/r[i] for i in range(3)]; k0=L(*q); k1=L(*[q[i]/r[i] for i in range(3)]); return k0*(k0-1)/np.maximum(k1,1e-9)
def cap(p,a,b,ra,rb=None): # yuvarlak koni
    rb=ra if rb is None else rb; a=np.array(a,float); b=np.array(b,float); ba=b-a; d=[p[i]-a[i] for i in range(3)]; h=np.clip(sum(d[i]*ba[i] for i in range(3))/max(ba@ba,1e-12),0,1); return L(*[d[i]-ba[i]*h for i in range(3)])-(ra+(rb-ra)*h)
def box(p,c,h,r=0): q=[np.abs(p[i]-c[i])-h[i]+r for i in range(3)]; return L(*[np.maximum(x,0) for x in q])+np.minimum(np.maximum(q[0],np.maximum(q[1],q[2])),0)-r
def spline(xs,ys):
    from scipy.interpolate import PchipInterpolator; f=PchipInterpolator(xs,ys); a,b=xs[0],xs[-1]; return lambda t: f(np.clip(t,a,b))
def mesh(f,lo,hi,step,target=None,smooth=0):
    lo=np.array(lo,float); hi=np.array(hi,float); n=np.ceil((hi-lo)/step).astype(int)+1
    ax=[lo[i]+np.arange(n[i])*step for i in range(3)]; V=np.empty(n,np.float32)
    for i in range(0,n[0],24): X,Y,Z=np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'); V[i:i+24]=f((X,Y,Z))
    v,fc,_,_=measure.marching_cubes(V,0.0); v=v*step+lo
    if target: v,fc=decimate(v,fc,target)
    return v,fc
def grad(f,v,e=4e-4):
    g=np.stack([f(tuple((v+np.eye(3)[i]*e).T))-f(tuple((v-np.eye(3)[i]*e).T)) for i in range(3)],1); return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
def decimate(v,f,target):
    import bpy
    me=bpy.data.meshes.new('d'); me.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(o)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,target/len(f)); dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); M=e.to_mesh(); M.calc_loop_triangles()
    a=np.empty(len(M.vertices)*3,np.float32); M.vertices.foreach_get('co',a); t=np.empty(len(M.loop_triangles)*3,np.int32); M.loop_triangles.foreach_get('vertices',t); e.to_mesh_clear(); bpy.data.objects.remove(o); return a.reshape(-1,3).astype(float),t.reshape(-1,3)
def to_y_up(v): return np.stack([v[:,0],v[:,2],-v[:,1]],1)   # Blender/z-yukarı -> three/y-yukarı
def b64(a): return base64.b64encode(a.tobytes()).decode()
def save(path,v,n,c,f,uv=None,extra=None):
    """v: metre, n: birim, c: doğrusal rgb + parlaklık(0..2), f: üçgen"""
    lo=v.min(0); hi=v.max(0); sz=np.maximum(hi-lo,1e-6); q=np.round((v-lo)/sz*65535).astype('<u2'); nn=np.round(np.clip(n,-1,1)*127).astype(np.int8)
    cc=np.round(np.clip(np.concatenate([np.sqrt(np.clip(c[:,:3],0,1)),c[:,3:4]/2],1),0,1)*255).astype(np.uint8)
    d={'n':len(v),'lo':[round(float(x),5) for x in lo],'sz':[round(float(x),5) for x in sz],'pos':b64(q),'nrm':b64(nn),'col':b64(cc),'idx':b64(f.astype('<u2' if len(v)<65536 else '<u4')),'i32':bool(len(v)>=65536)}
    if uv is not None: d['uv']=b64(np.round(np.clip(uv/8+.5,0,1)*65535).astype('<u2'))
    if extra: d.update(extra)
    json.dump(d,open(path,'w')); print(os.path.basename(path),len(v),'köşe',len(f),'üçgen',os.path.getsize(path)//1024,'KB')
