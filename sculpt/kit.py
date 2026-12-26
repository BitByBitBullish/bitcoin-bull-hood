"""Python side of the sculptor: build primitive tables, mesh them, slim them down."""
import ctypes, numpy as np, os, math, base64, struct
import fast_simplification as fs
L=ctypes.CDLL(os.environ.get('SCULPT_SO',os.path.join(os.path.dirname(os.path.abspath(__file__)),'sculpt.so')))
class P(ctypes.Structure):
    _fields_=[('type',ctypes.c_float),('op',ctypes.c_float),('k',ctypes.c_float),('c',ctypes.c_float*3),('r',ctypes.c_float*4),
      ('m',ctypes.c_float*9),('b',ctypes.c_float*3),('col',ctypes.c_float*3),('mir',ctypes.c_float),('bound',ctypes.c_float),('poly',ctypes.c_int),('npoly',ctypes.c_int)]
polys=[]
def rotm(r):
    a,b,c=[math.radians(v) for v in r]
    X=np.array([[1,0,0],[0,math.cos(a),-math.sin(a)],[0,math.sin(a),math.cos(a)]])
    Y=np.array([[math.cos(b),0,math.sin(b)],[0,1,0],[-math.sin(b),0,math.cos(b)]])
    Z=np.array([[math.cos(c),-math.sin(c),0],[math.sin(c),math.cos(c),0],[0,0,1]])
    return (Y@X@Z).T
def mk(t,op,k,c,r,rot,b,col,mir,soft):
    p=P(); p.type=t;p.op=op;p.k=k;p.c[:]=c;p.r[:]=(list(r)+[0]*4)[:4];p.m[:]=rotm(rot).flatten().tolist();p.b[:]=b
    if op!=0 and col is W: col=(-1,-1,-1)
    if isinstance(col,int): col=((col>>16&255)/255,(col>>8&255)/255,(col&255)/255)
    p.col[:]=col;p.mir=1 if mir else 0;p.bound=soft;return p
W=(1,1,1); U,S,I=0,1,2
def E(c,r,rot=(0,0,0),k=.02,col=W,op=U,mir=False,soft=0): return mk(0,op,k,c,r,rot,(0,0,0),col,mir,soft)
def C(a,b,ra,rb,k=.02,col=W,op=U,mir=False,soft=0): return mk(1,op,k,a,(ra,rb),(0,0,0),b,col,mir,soft)
def B(c,h,rd=.01,rot=(0,0,0),k=.0,col=W,op=U,mir=False,soft=0): return mk(2,op,k,c,(h[0],h[1],h[2],rd),rot,(0,0,0),col,mir,soft)
def T(c,R,r,rot=(0,0,0),k=.0,col=W,op=U,mir=False,soft=0): return mk(3,op,k,c,(R,r),rot,(0,0,0),col,mir,soft)
def Y(c,R,h,rd=.005,rot=(0,0,0),k=.0,col=W,op=U,mir=False,soft=0): return mk(4,op,k,c,(R,h,0,rd),rot,(0,0,0),col,mir,soft)
def X(pts,hw,rd=.02,c=(0,0,0),rot=(0,0,0),k=.0,col=W,op=U,mir=False,soft=0):
    p=mk(5,op,k,c,(hw,rd),rot,(0,0,0),col,mir,soft); p.poly=sum(len(q) for q in polys); p.npoly=len(pts); polys.append(pts); return p
def N(amp,f,kind=10,at=None,rad=0): # surface detail
    if not hasattr(f,'__len__'): f=(f,f,f)
    return mk(kind,3,0,(0.3,0.7,0.2),(amp,)+tuple(f),(0,0,0),(rad,0,0),at or (0,0,0),False,0)
def INF(a): return N(a,1,13)
def arr(ps):
    a=(P*len(ps))(*ps); return a
def polybuf():
    f=np.array([v for q in polys for pt in q for v in pt]+[0,0],np.float32); return f
fp=ctypes.POINTER(ctypes.c_float); ip=ctypes.POINTER(ctypes.c_int)
L.mesh.argtypes=[ctypes.c_void_p,ctypes.c_int,fp,fp,fp,ctypes.c_float,fp,ip,ctypes.c_int,ctypes.c_int,ip]
L.finish.argtypes=[ctypes.c_void_p,ctypes.c_int,fp,fp,ctypes.c_int,ctypes.c_float,fp,fp,ctypes.c_int,ctypes.c_void_p,ctypes.c_int,ctypes.c_float,fp]
def sculpt(ps,lo,hi,h,tris,ao=None,aoR=.12,steps=3,agg=4):
    a=arr(ps);pb=polybuf();ppb=pb.ctypes.data_as(fp)
    lo=np.array(lo,np.float32);hi=np.array(hi,np.float32);mv=2500000;mf=5000000
    v=np.zeros(mv*3,np.float32);f=np.zeros(mf*3,np.int32);nf=ctypes.c_int()
    nv=L.mesh(a,len(ps),ppb,lo.ctypes.data_as(fp),hi.ctypes.data_as(fp),h,v.ctypes.data_as(fp),f.ctypes.data_as(ip),mv,mf,ctypes.byref(nf))
    assert nv>0,('mesh failed',nv)
    v=v[:nv*3].reshape(-1,3).copy();f=f[:nf.value*3].reshape(-1,3).copy()
    f=f[(f>=0).all(1)]
    c0=v.mean(0); 
    if len(f)>tris: v,f=fs.simplify(v.astype(np.float32),f,target_count=tris,agg=agg)
    v=np.ascontiguousarray(v,np.float32);f=np.ascontiguousarray(f,np.int32)
    used=np.unique(f);re=np.full(len(v),-1);re[used]=np.arange(len(used));v=np.ascontiguousarray(v[used]);f=re[f]
    nv=len(v);n=np.zeros((nv,3),np.float32);col=np.zeros((nv,3),np.float32);o=np.zeros(nv,np.float32)
    A=arr(ps+(ao or []))
    L.finish(a,len(ps),ppb,v.ctypes.data_as(fp),nv,h*.35,n.ctypes.data_as(fp),col.ctypes.data_as(fp),steps,A,len(ps)+len(ao or []),aoR,o.ctypes.data_as(fp))
    # face winding must agree with normals
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);bad=(fn*(n[f].mean(1))).sum(1)<0
    if bad.mean()>.5: f=f[:,::-1]
    return dict(v=v,f=f.astype(np.int32),n=n,c=col,ao=o)
