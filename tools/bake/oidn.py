# OpenImageDenoise (Blender paketindeki kütüphane) için ince sarmalayıcı
import ctypes as C, glob, os, sys
import numpy as np
def _find():
    for p in sys.path + [os.environ.get('OIDN_DIR','')]:
        for q in glob.glob(os.path.join(p,'bpy/lib/libOpenImageDenoise.so.2')) + glob.glob(os.path.join(p,'libOpenImageDenoise.so.2')): return q
    raise SystemExit('OpenImageDenoise bulunamadı')
_L=C.CDLL(_find(), mode=C.RTLD_GLOBAL)
V=C.c_void_p; S=C.c_size_t
for n,r,a in [('oidnNewDevice',V,[C.c_int]),('oidnCommitDevice',None,[V]),('oidnNewFilter',V,[V,C.c_char_p]),
  ('oidnSetSharedFilterImage',None,[V,C.c_char_p,V,C.c_int,S,S,S,S,S]),('oidnSetFilterBool',None,[V,C.c_char_p,C.c_bool]),
  ('oidnCommitFilter',None,[V]),('oidnExecuteFilter',None,[V]),('oidnGetDeviceError',C.c_int,[V,C.POINTER(C.c_char_p)]),('oidnReleaseFilter',None,[V])]:
    f=getattr(_L,n); f.restype=r; f.argtypes=a
_dev=_L.oidnNewDevice(1); _L.oidnCommitDevice(_dev)
def _err():
    m=C.c_char_p(); e=_L.oidnGetDeviceError(_dev,C.byref(m)); 
    if e: raise RuntimeError(m.value)
def denoise(img, kind=b'RT', hdr=True):
    a=np.ascontiguousarray(img,dtype=np.float32); o=np.empty_like(a); h,w,_=a.shape
    f=_L.oidnNewFilter(_dev,kind); _err()
    _L.oidnSetSharedFilterImage(f,b'color',a.ctypes.data,3,w,h,0,0,0); _L.oidnSetSharedFilterImage(f,b'output',o.ctypes.data,3,w,h,0,0,0)
    if kind==b'RT': _L.oidnSetFilterBool(f,b'hdr',hdr)
    _L.oidnCommitFilter(f); _err(); _L.oidnExecuteFilter(f); _err(); _L.oidnReleaseFilter(f)
    return o
