"""Pack every sculpted model into src3d/models.data.js"""
import sys, json, base64, numpy as np
def pack(models,path):
    meta={};buf=bytearray()
    for name,g in models.items():
        v=g['v'];lo=v.min(0);hi=v.max(0);sp=np.maximum(hi-lo,1e-6);f=g['f'];nv=len(v);assert nv<65535,name
        while len(buf)%2: buf.append(0)
        off=len(buf);buf+=np.round((v-lo)/sp*65535).astype('<u2').tobytes();buf+=f.astype('<u2').tobytes()
        buf+=np.round(g['n']*127).astype(np.int8).tobytes();buf+=np.round(np.clip(g['ao'],0,1)*255).astype(np.uint8).tobytes();fl=0
        if 'si' in g: fl|=1;buf+=g['si'].tobytes();buf+=np.round(g['sw']*255).astype(np.uint8).tobytes()
        else: fl|=2;buf+=np.round(np.clip(g['c'],0,1)*255).astype(np.uint8).tobytes()
        meta[name]=[off,nv,len(f),fl]+[round(float(a),5) for a in (*lo,*sp)]
    open(path,'w').write('// Built by sculpt/build.py, do not edit by hand.\nexport const META='+json.dumps(meta,separators=(',',':'))+';\nexport const DATA="'+base64.b64encode(bytes(buf)).decode()+'";\n')
    print(len(buf)//1024,'KB in',len(meta),'models')
