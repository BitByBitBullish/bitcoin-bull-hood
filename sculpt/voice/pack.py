# turns out/*.wav and out/*.json into voice/*.mp3 and src3d/takes.js
import json,glob,os,subprocess,hashlib
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); O={}
for f in sorted(glob.glob('out/*.json')):
    k=os.path.basename(f)[:-5]; m=f'{R}/voice/{k}.mp3'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'out/{k}.wav','-ac','1','-ar','24000','-b:a','56k',m],check=True); j=json.load(open(f)); j.pop('len',None); r2=lambda x:[r2(q) for q in x] if isinstance(x,list) else round(x,2); O[k]={a:(r2(b) if isinstance(b,list) else b) for a,b in j.items()}; O[k]['v']=hashlib.sha256(open(m,'rb').read()).hexdigest()[:8]
open(f'{R}/src3d/takes.js','w').write("// Made by sculpt/voice/pack.py, don't write in here. For every recording: when each word starts, in seconds from the first beat, and the last number of a line is when it's over.\nexport const TAKES = "+json.dumps(O,separators=(',',':'))+";\n")
