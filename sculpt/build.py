import sys,re,json,base64
import people
from pack import pack
# python3 build.py              everything, from the start
# python3 build.py add NAME ... only these people parts, everything else in the file stays byte for byte the same
if len(sys.argv)>2 and sys.argv[1]=='add':
    path='../src3d/models.data.js';s=open(path).read();meta=json.loads(re.search(r'META=(\{.*?\});',s,re.S).group(1));buf=base64.b64decode(re.search(r'DATA="([^"]*)"',s).group(1))
    while len(buf)%2: buf+=b'\0'
    tmp='/tmp/one_model.js';pack(people.build(sys.argv[2:]),tmp);t=open(tmp).read();m=json.loads(re.search(r'META=(\{.*?\});',t,re.S).group(1));b=base64.b64decode(re.search(r'DATA="([^"]*)"',t).group(1))
    for k,v in m.items(): meta[k]=[v[0]+len(buf)]+v[1:]
    open(path,'w').write('// Built by sculpt/build.py, do not edit by hand.\nexport const META='+json.dumps(meta,separators=(',',':'))+';\nexport const DATA="'+base64.b64encode(buf+b).decode()+'";\n');print('added',list(m));sys.exit()
m=people.build()
try:
    import things; m.update(things.build())
except ModuleNotFoundError: pass
pack(m,sys.argv[1] if len(sys.argv)>1 else '../src3d/models.data.js')
