from rap import *; from song import SONG; from mos import mos; from asr import hear; import re
S=np.pi/4.8/4; ref=' '.join(l for l,_ in SONG)
nz=lambda t: re.sub(r"[^a-z ]",'',t.lower().replace('3000','three thousand').replace('10,000','ten thousand').replace('900,000','nine hundred thousand').replace('37','thirty seven').replace('2009','two thousand nine').replace('22nd','twenty second').replace('2020','twenty twenty').replace('50','fifty').replace('25','twenty five').replace('12','twelve').replace('want to','wanna').replace('could have','coulda').replace('going to','gonna').replace('10','ten').replace('$','').replace('21 million','twenty one million').replace('22 million','twenty two million').replace('stake','steak').replace('them','em')).split()
def wer(a,b):
    a,b=nz(a),nz(b); D=np.zeros((len(a)+1,len(b)+1)); D[:,0]=range(len(a)+1); D[0,:]=range(len(b)+1)
    for i in range(1,len(a)+1):
        for j in range(1,len(b)+1): D[i,j]=min(D[i-1,j]+1,D[i,j-1]+1,D[i-1,j-1]+(a[i-1]!=b[j-1]))
    return D[-1,-1]/len(a)
if __name__=='__main__':
    for v in sys.argv[1:]:
        vv=[(a.split(':')[0],float(a.split(':')[1])) for a in v.split('+')] if ':' in v else v; bad=[];X=[];e=0
        for l,st in SONG:
            x,z,w,d=say(l.split(),vv,st,S,.16); X.append(x); h=hear(np.concatenate([np.zeros(4000),x,np.zeros(6000)])); q=wer(l,h); e+=q
            if q: bad.append(h)
        print(v,'mistakes %.2f'%(e/len(SONG)),'mos',mos(np.concatenate(X)),bad,flush=True)
