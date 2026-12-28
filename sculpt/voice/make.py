# makes every voice in Yonkers Records. python3 make.py song|0|170|...|baby|jamie   writes out/<name>.wav and out/<name>.json
from rap import *; from cmp import wer; from asr import hear; from mos import mos; import os,json; from pedalboard import Pedalboard,HighpassFilter,PeakFilter,HighShelfFilter,Compressor,Limiter,Gain
from song import SONG
DJ=[('am_fenrir',2),('am_michael',1)]; ST=lambda i,n: int(ID[i][63-n],16)
ID={'0':"000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f",'170':"00000000d1145790a8694403d4063f323d499e655c83426834d4ce2f8dd4a2ee",'57043':"00000000152340ca42227603908689183edc47355204e7aca59383b0aaac1fd8",'210000':"000000000000048b95347e83192f69cf0366076336c639f9b7228e9ba171342e",'420000':"000000000000000002cce816c0ab2c5c269cb081896b7dcb34b8422d6b74ffa1",'481824':"0000000000000000001c8018d9cb3b742ef25114f27563e3fc4a1902167f9893",'630000':"000000000000000000024bead8df69990852c202db0e0097c1a12ea637d7e96d",'840000':"0000000000000000000320283a032748cef8227873ff4872689bf23f1cda83a5",'jamie':"3a91c7e2b5d8f1463a91c7e2b5d8f1463a91c7e2b5d8f1463a91c7e2b5d8f146"}
CAST={'baby0':('af_sky',1.17),'baby1':('af_sky',1.17),'baby2':('af_sky',1.17),'0':('am_santa',1.),'170':('af_bella',1.),'171':('am_eric',1.),'57043':('am_echo',1.),'210000':('am_michael',1.),'420000':('af_heart',1.),'481824':('af_kore',1.),'630000':('am_liam',1.),'840000':('am_onyx',.94),'jamie':('am_puck',1.04),'baby':('af_sky',1.17)}
V=json.load(open('verses.json'))
def lvl(x):
    e=np.sqrt(np.convolve(x*x,np.ones(480)/480,'same')); a=e[e>e.max()*.12]; return x*(.09/np.sqrt((a*a).mean()))
def one(text,who,s16,sw,mode,cut=False):
    """best version of a line: on the beat if it can still be understood, otherwise just said"""
    v,p=(DJ,1.) if who=='dj' else CAST[who]; words=text.split(); T=[]
    for m in ([mode] if isinstance(mode,list) else ['rap','say'] if mode=='rap' else ['say']):
        if isinstance(m,list): st=m
        elif m=='rap':
            q=auto(words,v,s16*p); 
            if not q: continue
            st=q[0]
        else: st=None
        x,z,w,d=say(words,v,st,s16*p,sw,1.0 if st else (.92 if len(words)<6 else 1.04))
        if p!=1: w=[(a/p,b/p) for a,b in w]; z/=p; n=int(len(x)/p); x=np.interp(np.arange(n)*p,np.arange(len(x)),x)
        h=hear(np.concatenate([np.zeros(4000),x,np.zeros(8000)]).astype(np.float32)); T.append((wer(text,h)+(m=='say')*.12,m if isinstance(m,str) else 'set',x,z,w,h,st))
        if T[-1][0]<=.1: break
    e,m,x,z,w,h,st=min(T,key=lambda q:q[0])
    if cut:
        s,ix=tok(words); at=w[-1][0]; k=int((at+z)*SR); y=x[k:]; en=np.abs(y); on=int(np.argmax(en>en.max()*.35)); e2=k+on+int(.15*SR); x=x[:e2].copy(); x[-200:]*=np.linspace(1,0,200); w[-1]=(w[-1][0],(e2/SR)-z)
    return lvl(x),z,w,m,round(e,2),h,st
def chain(x,big=False):
    b=Pedalboard([HighpassFilter(95),PeakFilter(260,-2.0,.9),PeakFilter(3200,2.5,.8),HighShelfFilter(8500,2.0),Compressor(-22,3.0,4,90),Gain(5),Limiter(-1.5,80)]); return b(x.astype(np.float32),SR)
def song(name='song'):
    S=np.pi/4.8/4; BAR=S*16; out=np.zeros(int((14*BAR+1.7)*SR)); rows=[]
    for b,(l,st) in enumerate(SONG):
        x,z,w,m,e,h,_=one(l,'dj',S,.16,st); t0=(b+1)*BAR; a=int((t0-z)*SR); out[a:a+len(x)]+=x; rows.append([round(t0+q,3) for q,_ in w]+[round(t0+w[-1][1],3)]); print(e,h,flush=True)
    return out,{'rows':rows}
def rec(k):
    J=V[k]; sid=k if k in ID else None; bpm=82+(ST(k,6)%8)*2 if sid else 88; sw=.10+ST(k,8)/15*.16 if sid else .16; s16=60/bpm/4; out=np.zeros(int(100*SR)); rows=[]; step=0; end=0; prev=None
    def place(x,z,w,t0):
        a=int((t0-z)*SR); 
        if a<0: x=x[-a:]; a=0
        out[a:a+len(x)]+=x; return [round(t0+q,3) for q,_ in w]+[round(t0+w[-1][1],3)]
    for r in J['rows']:
        w0,t=r[0],r[1]
        if w0=='m': step=int(np.ceil(step/8)*8); rows.append([round(step*s16,3),round((step+14)*s16,3)]); step+=16; prev='m'; continue
        who={'d':'dj','c':'171','j':'jamie'}.get(w0,k); x,z,w,m,e,h,st=one(t,who,s16,sw,'rap' if w0 in 'bj' and J.get('rap',1) else 'say',len(r)>2 and r[2]=='cut')
        g=4 if m!='rap' and (w0 in 'dc' or prev in ('d','c')) else 8; f=w[0][0]/s16 if m=='rap' else 0; s0=int(np.ceil((step-f)/g)*g)
        
        if m!='rap': off=w[0][0]; w=[(a-off,b-off) for a,b in w]; z=z+off
        q=place(x,z,w,s0*s16); rows.append(q); step=q[-1]/s16+.6; prev=w0; print(k,m,e,t,'>>',h,st,flush=True)
    main=step*s16; res={'bpm':bpm,'rows':rows}; cur=main+1.2
    for nm in ('ouch','dj'):
        L=[]
        for t in J.get(nm,[]):
            x,z,w,m,e,h,_=one(t,k if nm=='ouch' else 'dj',s16,sw,'say'); off=w[0][0]; w=[(a-off,b-off) for a,b in w]; z+=off; L.append(place(x,z,w,cur+z)); cur=L[-1][-1]+.7; print(k,nm,e,t,'>>',h,flush=True)
        if L: res[nm]=L
    return out[:int((cur+.2)*SR)],res
os.makedirs('out',exist_ok=True)
for k in sys.argv[1:]:
    x,j=song() if k=='song' else rec(k); y=chain(x); lead=np.zeros(int(.25*SR)); lead[int(.05*SR)]=.9; y=np.concatenate([lead,y]); sf.write(f'out/{k}.wav',y,SR,subtype='PCM_16'); j['len']=round(len(y)/SR,2); json.dump(j,open(f'out/{k}.json','w')); print('DONE',k,round(len(y)/SR,1),'s mos',mos(x[x!=0] if 0 else y[int(.3*SR):]),flush=True)
