# words on the beat. The voice model gets told exactly how long every sound takes, so nothing is stretched afterwards.
import numpy as np, onnxruntime as ort, soundfile as sf, re, sys, json
from kokoro_onnx.tokenizer import Tokenizer
from kokoro_onnx.config import DEFAULT_VOCAB as VOC
T=Tokenizer(); o=ort.SessionOptions(); o.intra_op_num_threads=2
A=ort.InferenceSession('k_dur.onnx',o); B=ort.InferenceSession('k_syn.onnx',o); VO=np.load('voices.bin'); SR=24000; FR=.025
VOW=set('AIOQWYaeiouæɑɐɒɔəɚɛɜɪʊʌᵻᵊ')
FIX={'who':'hˈuː','what\'d':'wˈʌɾɪd','why\'d':'wˈaɪd','sent':'sˈɛnt','a':'ə','the':'ðə','to':'tə','of':'ʌv','and':'ænd','an':'ɐn','for':'fɔːɹ','or':'ɔːɹ','\'em':'ðəm','i':'aɪ','i\'m':'aɪm','segwit':'sˈɛɡwɪt','satoshi\'s':'sətˈoʊʃiz','satoshi':'sətˈoʊʃi','coulda':'kˈʊdə','wanna':'wˈɑnə','gonna':'ɡˌʌnə','finney':'fˈɪni','nah':'nˈɑː','yo':'jˈoʊ','bro':'bɹˈoʊ','psst':'pst','can':'kæn','your':'jʊɹ','you\'re':'jʊɹ','my':'maɪ','is':'ɪz','it':'ɪt','he':'hiː','she':'ʃiː','they':'ðeɪ','that':'ðæt','in':'ɪn','on':'ɔn','at':'æt','me':'miː','him':'hɪm','her':'hɜː','was':'wʌz','with':'wɪð','from':'fɹʌm','at':'æt','as':'æz','do':'duː','so':'soʊ'}
def ph(w):
    core=re.sub(r"^[^\w']+|[^\w']+$",'',w).lower(); p=FIX.get(core)
    if p is None: p=T.phonemize(core).strip().replace(' ','')
    m=re.search(r'[.,!?;:]+$',w); return p+(m[0][0] if m else '')
def tok(words):
    """ids, and for every word: first token, stressed vowel token, last token"""
    s=[];ix=[]
    for i,w in enumerate(words):
        if i: s.append(' ')
        p=[c for c in ph(w) if c in VOC]; b=len(s); v=None
        for m in 'ˈˌ':
            if m in p:
                k=p.index(m)
                while k<len(p) and p[k] not in VOW: k+=1
                if k<len(p): v=k; break
        if v is None: v=next((k for k,c in enumerate(p) if c in VOW),0)
        s+=p; ix.append((b,b+v,len(s)-1))
    return s,ix
def voice(v,n):
    if isinstance(v,str): return VO[v][n]
    t=sum(k for _,k in v); return sum(VO[a][n]*k for a,k in v)/t
def durs(s,v,speed=1.):
    ids=[[0,*[VOC[c] for c in s],0]]; d=A.run(None,{'tokens':np.array(ids,np.int64),'style':voice(v,len(s)).astype(np.float32),'speed':np.array([speed],np.float32)})[1]; return np.array(d).reshape(-1).astype(float)
def synth(s,v,d):
    ids=[[0,*[VOC[c] for c in s],0]]; return B.run(None,{'tokens':np.array(ids,np.int64),'style':voice(v,len(s)).astype(np.float32),'speed':np.array([1.],np.float32),'mydur':np.array(d,np.float32).reshape(1,-1)})[0].reshape(-1)
def fit(s,d,a,b,n):
    """make tokens a..b-1 last n frames. vowels and gaps give way first"""
    seg=d[a:b].copy(); tot=seg.sum(); n=max(n,b-a)
    if tot<=0: return seg
    kind=[('v' if c in VOW or c=='ː' else 'g' if c in ' .,!?;:' else 'm' if c in 'ˈˌ' else 'c') for c in s[a:b]]
    if n<tot:
        for part in ('g','v','c','m'):
            i=[k for k,q in enumerate(kind) if q==part]; room=sum(max(0,seg[k]-(1 if part!='v' else max(1,seg[k]*.55))) for k in i); need=seg.sum()-n
            if need<=0 or not room: continue
            f=min(1,need/room)
            for k in i: seg[k]-=f*max(0,seg[k]-(1 if part!='v' else max(1,seg[k]*.55)))
        if seg.sum()>n: seg*=n/seg.sum()
    else:
        ex=n-tot; i=[k for k,q in enumerate(kind) if q=='v']; room=sum(seg[k]*.55 for k in i); f=min(1,ex/room) if room else 0
        for k in i: seg[k]+=f*seg[k]*.55
        ex=n-seg.sum(); g=[k for k,q in enumerate(kind) if q=='g'] or list(range(len(seg)))
        if ex>0:
            for k in g[-1:]: seg[k]+=ex
    r=np.maximum(1,np.floor(seg)); left=int(n-r.sum()); order=np.argsort(-(seg-np.floor(seg)))
    j=0
    while left>0: r[order[j%len(r)]]+=1; left-=1; j+=1
    while left<0:
        k=int(np.argmax(r)); 
        if r[k]<=1: break
        r[k]-=1; left+=1
    return r
def quiet(x,gaps):
    for a,b in gaps:
        i,j=int(a*SR),int(b*SR); f=int(.03*SR); r=int(.02*SR)
        if j-i<=f+r: continue
        x[i:i+f]*=np.linspace(1,0,f)**1.5; x[i+f:j-r]=0; x[j-r:j]*=np.linspace(0,1,r)
def say(words,v,steps=None,s16=.16,swing=0.,speed=1.):
    """returns audio, seconds from the start of the audio to step 0, and when every word starts and ends (from step 0)"""
    s,ix=tok(words); d=durs(s,v,speed); d=np.maximum(1,np.round(d)); d[0]=min(d[0],24); d[-1]=min(d[-1],10)
    if steps:
        at=lambda q: (q+(swing if int(q)%2 else 0))*s16; an=[(ix[i][1]+1,at(q)) for i,q in enumerate(steps) if q is not None]; f0=int(round(an[0][1]/FR)); out=d.copy()
        for (a,ta),(b,tb) in zip(an,an[1:]): out[a:b]=fit(['^',*s,'$'],d,a,b,int(round(tb/FR))-int(round(ta/FR)))
        d=out; zero=(d[:an[0][0]].sum())*FR-f0*FR
    else: zero=0.
    c=np.concatenate([[0],np.cumsum(d)])*FR; gaps=[]; toks=['^',*s,'$']; k=1
    while k<len(toks)-1:
        if toks[k] in ' .,!?;:':
            e=k
            while e+1<len(toks)-1 and toks[e+1] in ' .,!?;:': e+=1
            if d[k:e+1].sum()>5: gaps.append((c[k]+.05,c[e+1]-.045))
            k=e+1
        else: k+=1
    w=[(round(float(c[b+1]-zero),3),round(float(c[e+2]-zero),3)) for b,_,e in ix]; x=synth(s,v,d).copy(); quiet(x,gaps); return x,zero,w,d
def auto(words,v,s16,speed=1.):
    """where the words land when nobody wrote it down: the last strong word on beat four, the rest on sixteenths, close to how it's said"""
    weak=set("a an the to of and or for in on at my your i i'm is it he she they them that was with from can me him her 'em you we be do so as if by but its it's not".split()); s,ix=tok(words); d=np.round(durs(s,v,speed)); c=np.concatenate([[0],np.cumsum(d)])*FR; t=[c[q[1]+1] for q in ix]; syl=[max(1,sum(1 for k,ch in enumerate(s[b:e+1]) if ch in VOW and (k==0 or s[b+k-1] not in VOW))) for b,_,e in ix]
    core=[re.sub(r"[^\w']",'',w).lower() for w in words]; st=[i for i,w in enumerate(core) if w not in weak or i==len(core)-1]; best=None
    for bars,last in ((1,12),(1.5,20),(2,28)):
        for f in range(-1,6):
            if last-f<3: continue
            k=(last-f)*s16/max(.01,t[st[-1]]-t[st[0]])
            if k<.84 or k>1.55: continue
            cost=abs(np.log(k/1.05))*6+(f%4!=0)*.5+(f%2!=0)*.5+(bars-1)*.5+max(0,f)*.05
            if best is None or cost<best[0]: best=(cost,bars,f,last,k)
    if best is None: return None
    _,bars,f,last,k=best; ideal=[f+(t[i]-t[st[0]])*k/s16 for i in st]; pos=list(range(f,last+1)); INF=1e9; n=len(st); D=[[INF]*len(pos) for _ in st]; P=[[0]*len(pos) for _ in st]; D[0][0]=0
    for a in range(1,n):
        need=max(1,sum(syl[st[a-1]:st[a]])*.72)
        for q,p in enumerate(pos):
            for r in range(q):
                if D[a-1][r]>=INF or p-pos[r]<need: continue
                z=D[a-1][r]+(p-ideal[a])**2+(p%2)*.5+(p%4!=0)*.25
                if z<D[a][q]: D[a][q]=z; P[a][q]=r
    if D[-1][-1]>=INF: return None
    q=len(pos)-1; got=[0]*n
    for a in range(n-1,-1,-1): got[a]=pos[q]; q=P[a][q]
    out=[None]*len(words)
    for i,p in zip(st,got): out[i]=p
    return out,bars,k
