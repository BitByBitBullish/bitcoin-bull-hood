import sys,time
import people
from pack import pack
m=people.build()
try:
    import things; m.update(things.build())
except ModuleNotFoundError: pass
pack(m,sys.argv[1] if len(sys.argv)>1 else '../src3d/models.data.js')
