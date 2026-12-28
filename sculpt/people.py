"""One shared skeleton, mix and match parts. +z is forward, +x is his left."""
from kit import *
Sh=(.185,1.415,-.005);El=(.407,1.2285,-.012);Wr=(.606,1.061,.010);d=np.array(Wr)-np.array(El);d=d/np.linalg.norm(d)
Hp=(.092,.92,0);Kn=(.105,.50,.012);An=(.112,.09,-.022)
A1=(1,0,0);A0=(0,0,0)          # colour channel doubles as "belongs to the arm"
def head(jaw=1.,fat=0.,nose=1.,brow=1.,lip=1.,neck=1.,chin=1.,cheek=1.,old=0.):
    s=[E((0,1.700,-.008),(.077,.094,.097),k=.0),E((0,1.650,.030),(.064+fat*.012,.082,.070),k=.04),
       E((0,1.603,.040),(.050*jaw+fat*.014,.034,.050),k=.035),E((0,1.574,.076),(.022*jaw,.017*chin,.020*chin),k=.028),
       E((.046,1.641,.066),(.021*cheek+fat*.01,.017*cheek+fat*.012,.022),k=.03,mir=True),
       C((.012,1.690,.090),(.050,1.689,.068),.0105*brow,.009*brow,k=.02,mir=True),
       E((.0325,1.668,.094),(.0195,.0145,.018),op=S,k=.016,mir=True),
       E((.0325,1.6685,.0775),(.0172,.0165,.0172),k=.006,mir=True),
       B((.0325,1.6668,.098),(.0152,.0048,.02),.0045,rot=(0,0,4),op=S,k=.003,mir=True),
       C((0,1.683,.094),(0,1.640,.113*1),.0068*nose,.0118*nose,k=.014),
       E((.0115*nose,1.634,.103),(.0078*nose,.0068*nose,.0088),k=.007,mir=True),
       E((.0058*nose,1.6285,.107),(.0032,.0028,.0042),op=S,k=.003,mir=True),
       C((.0,1.6055,.0945),(.0205,1.6035,.0835),.0056*lip,.0036,k=.008,mir=True),
       C((.0,1.5945,.0925),(.0175,1.5985,.0830),.0068*lip,.0036,k=.008,mir=True),
       C((.0,1.6000,.1030),(.0225,1.6010,.0895),.0021,.0016,op=S,k=.004,mir=True),
       E((.079,1.655,-.008),(.0085,.030,.0185),rot=(12,-22,8),k=.010,mir=True),
       E((.0865,1.657,-.002),(.006,.0185,.0095),rot=(12,-22,8),op=S,k=.006,mir=True),
       C((0,1.475,-.018),(0,1.59,-.006),.057*neck,.051*neck,k=.03),
       E((0,1.425,.005),(.12,.055,.070),k=.05)]
    if fat: s+=[E((0,1.565,.045),(.050,.026,.045),k=.03)]
    if old: s+=[N(.0022*old,(60,150,60),12)]
    return s
def eyebrow(t=1.): return [C((.016,1.6925,.0985),(.049,1.6955,.0765),.0042*t,.0030*t,mir=True)]
def crop(): return [E((0,1.712,-.014),(.0835,.094,.103)),B((0,1.62,.10),(.2,.105,.085),.03,op=S,k=.012),B((0,1.56,0),(.2,.075,.2),.02,op=S,k=.01),
                    E((.085,1.655,.002),(.014,.036,.028),op=S,k=.008,mir=True),N(.0014,150)]
def afro(): return [E((0,1.735,-.018),(.112,.108,.118)),B((0,1.60,.115),(.2,.110,.080),.05,op=S,k=.03),B((0,1.52,.02),(.2,.10,.2),.03,op=S,k=.02),E((.095,1.65,.012),(.022,.040,.035),op=S,k=.01,mir=True),N(.006,70)]
def longh(): return [E((0,1.715,-.016),(.0865,.094,.106)),B((0,1.60,.105),(.052,.112,.075),.045,op=S,k=.02),
                     C((.070,1.66,-.030),(.088,1.43,.018),.034,.026,k=.03,mir=True),E((0,1.52,-.070),(.098,.145,.040),k=.04),N(.0035,(90,9,90),12)]
def bun(): return [E((0,1.712,-.014),(.0835,.094,.103)),E((0,1.785,-.072),(.040,.038,.038),k=.012),B((0,1.605,.105),(.2,.105,.080),.04,op=S,k=.02),B((0,1.55,0),(.2,.08,.2),.02,op=S,k=.01),
                   E((.085,1.655,.002),(.014,.036,.028),op=S,k=.008,mir=True),N(.002,(90,20,90),12)]
def slick(): return [E((0,1.722,-.020),(.085,.094,.110)),E((0,1.765,.045),(.055,.030,.045),k=.03),B((0,1.600,.110),(.2,.105,.085),.03,op=S,k=.012),B((0,1.55,.02),(.2,.085,.2),.02,op=S,k=.01),
                    E((.085,1.655,.002),(.014,.036,.028),op=S,k=.008,mir=True),N(.0025,(110,12,8),12)]
def curlers():
    s=[E((0,1.710,-.014),(.084,.094,.103)),B((0,1.605,.105),(.2,.105,.080),.03,op=S,k=.012),B((0,1.55,0),(.2,.08,.2),.02,op=S,k=.01)]
    for x in (-.052,0,.052):
        for i,(y,z) in enumerate([(1.795,.050),(1.822,-.006),(1.800,-.062),(1.745,-.108)]): s.append(C((x-.021,y-abs(x)*.35,z),(x+.021,y-abs(x)*.35,z),.021,.021))
    return s
def beard(): return [E((0,1.592,.040),(.062,.050,.062)),E((0,1.565,.070),(.034,.032,.032),k=.03),B((0,1.72,0),(.2,.085,.2),.02,op=S,k=.02),B((0,1.60,-.05),(.2,.1,.055),.02,op=S,k=.01),E((0,1.600,.104),(.026,.0125,.03),op=S,k=.006),N(.002,150)]
def stache(): return [C((.003,1.616,.1055),(.029,1.607,.0885),.0062,.0034,mir=True),N(.0010,(200,60,200))]
def cap(): return [E((0,1.728,-.010),(.0915,.090,.112)),B((0,1.60,0),(.2,.112,.2),.004,op=S,k=.004),E((0,1.712,.112),(.070,.010,.082),rot=(12,0,0),k=.004),Y((0,1.818,-.012),.010,.005,k=.004)]
def capback(): # a baseball cap turned around: the brim hangs in the back, the strap and the gap are on the forehead
    return [E((0,1.728,-.010),(.0935,.092,.114)),B((0,1.585,.031),(.22,.112,.26),.004,rot=(-16,0,0),op=S,k=.004),
        E((0,1.654,-.132),(.071,.0085,.082),rot=(-27,0,0),k=.004),Y((0,1.819,-.012),.010,.005,k=.004),
        Y((0,1.743,.120),.037,.046,.003,rot=(90,0,0),op=S,k=.003),C((0,1.7285,.1005),(.026,1.7275,.0965),.0085,.0085,k=.003,mir=True),C((.026,1.7275,.0965),(.050,1.7245,.0815),.0085,.0085,k=.003,mir=True)]
def beanie(): return [E((0,1.735,-.012),(.092,.103,.112)),B((0,1.60,0),(.2,.110,.2),.004,op=S,k=.004),T((0,1.722,-.010),.086,.016,k=.006),N(.0022,(150,18,150),12)]
def copcap(): return [Y((0,1.742,-.010),.092,.030,.01),E((0,1.785,-.012),(.128,.030,.135),k=.012),E((0,1.722,.102),(.066,.009,.055),rot=(22,0,0),k=.004)]
def paperhat(): return [B((0,1.790,-.008),(.070,.055,.115),.012),B((0,1.752,-.008),(.083,.024,.122),.012)]
def bucket(): return [Y((0,1.760,-.010),.088,.045,.03),E((0,1.722,-.008),(.135,.030,.150),k=.03),B((0,1.62,0),(.2,.082,.2),.01,op=S,k=.006)]
def hands():
    q=np.array(Wr);s=[C(tuple(q-d*.012),tuple(q+d*.02),.026,.027,mir=True),B(tuple(q+d*.052),(.014,.043,.038),.013,rot=(0,0,50),k=.018,mir=True)]
    for i in range(4):
        z=.030-.0195*i;ln=[.040,.046,.043,.034][i];b=q+d*.088+np.array((0,0,z));m=b+d*ln+np.array((-.006,0,0));e=m+d*ln*.7+np.array((-.022,0,0))
        s+=[C(tuple(b),tuple(m),.0105,.0095,k=.006,mir=True),C(tuple(m),tuple(e),.0095,.0082,k=.003,mir=True)]
    t0=q+d*.026+np.array((-.004,0,.028));t1=t0+d*.034+np.array((-.012,0,.022));t2=t1+d*.030+np.array((-.012,0,.004))
    s+=[C(tuple(t0),tuple(t1),.0145,.0120,k=.012,mir=True),C(tuple(t1),tuple(t2),.0115,.0095,k=.004,mir=True)]
    return s
def forearms(): return [C(Sh,El,.052,.041,mir=True),C(El,Wr,.043,.027,k=.02,mir=True),E(tuple(np.array(El)+d*.06),(.045,.075,.042),rot=(0,0,50),k=.03,mir=True)]
def torso(w=1.,dp=1.,belly=0.):
    return [E((0,1.300,-.004),(.168*w,.190,.112*dp),col=A0,soft=.012),E((0,1.095,.006+belly*.05),(.150*w+belly*.05,.200,.108*dp+belly*.07),k=.09,col=A0,soft=.012),
            E((0,.955,-.002),(.158*w+belly*.02,.085,.112*dp+belly*.02),k=.07,col=A0,soft=.012),
            C((.03,1.440,-.012),(.165,1.418,-.008),.058,.062,k=.06,col=A0,mir=True,soft=.012),E((.075,1.330,.060),(.080,.065,.050),k=.05,col=A0,mir=True,soft=.012)]
def sleeves(a,b,c,k=.030): return [C(Sh,El,a,b,k=k,col=A1,mir=True,soft=.012),C(El,Wr,b,c,k=.02,col=A1,mir=True,soft=.012)]
def cutbelow(y): return [B((0,y-.4,0),(.32,.4,.4),.004,op=S,k=.014)]
def neckhole(r=.066,y=1.52,z=.004): return [E((0,y,z),(r,.075,r*1.05),op=S,k=.006)]
def crease(a=.0045): return [N(a,(16,30,16),12,at=None),N(a*.8,(34,18,34))]
def hoodie(w=1.,b=0.): return torso(1.07*w,1.12,b)+sleeves(.066,.053,.043)+[T(tuple(np.array(Wr)-d*.012),.033,.0125,rot=(0,0,50),k=.004,col=A1,mir=True,soft=.012)]+crease()+cutbelow(.905)+neckhole()+[
    E((0,1.482,-.082),(.108,.066,.056),k=.03,col=A0),T((0,1.478,-.012),.080,.027,rot=(-14,0,0),k=.02,col=A0),E((0,1.500,-.05),(.055,.05,.03),op=S,k=.02),
    B((0,1.055,.128+b*.115),(.092,.058,.012),.01,rot=(-4,0,0),k=.012,col=A0),T((0,.925,-.0),.146*w+b*.03,.014,k=.012,col=A0)]
def puffer(w=1.): return torso(1.22*w,1.38)+sleeves(.080,.070,.056,k=.03)+cutbelow(.925)+[T((0,1.478,-.006),.077,.032,rot=(-8,0,0),k=.014,col=A0),
    N(.017,(2,44,2),11),B((0,1.22,.175),(.0045,.34,.028),.002,op=S,k=.004)]+neckhole(.062,1.535)+[N(.003,(28,28,28),12)]
def tee(w=1.,b=0.): 
    m=tuple(np.array(Sh)+(np.array(El)-np.array(Sh))*.62)
    return torso(w,1.,b)+[C(Sh,m,.064,.057,k=.05,col=A1,mir=True,soft=.012),Y(tuple(np.array(Sh)+(np.array(El)-np.array(Sh))*.95),.09,.045,.003,rot=(0,0,50),op=S,k=.004,mir=True)]+crease(.004)+cutbelow(.90)+neckhole(.064,1.508,.006)
def uniform(w=1.): return torso(1.03*w,1.04)+sleeves(.061,.049,.036)+[E((0,1.40,.095),(.018,.05,.03),op=S,k=.01)]+crease(.0032)+cutbelow(.900)+neckhole(.058,1.53)+[
    B((.040,1.478,.058),(.030,.006,.020),.004,rot=(38,-28,-18),k=.003,col=A0,mir=True),B((.073,1.335,.113),(.032,.036,.006),.004,rot=(-6,14,0),k=.004,col=A0,mir=True)]
def coat(w=1.,hem=.70): return torso(1.12*w,1.16)+[E((0,.86,-.005),(.172*w,.23,.128),k=.08,col=A0,soft=.012),C((.075,.93,0),(.088,.62,0),.108,.122,k=.06,col=A0,mir=True,soft=.012)]+sleeves(.070,.057,.046)+crease(.004)+cutbelow(hem)+[
    E((0,1.415,.125),(.036,.150,.058),op=S,k=.012),B((0,1.0,.16),(.004,.35,.03),.002,op=S,k=.004)]+neckhole(.060,1.53)+[
    B((.052,1.375,.106),(.020,.110,.006),.005,rot=(-14,18,-14),k=.004,col=A0,mir=True),T((0,1.482,-.010),.067,.017,rot=(-12,0,0),k=.008,col=A0)]
def shirt(): return [E((0,1.33,.0),(.13,.16,.098)),C((0,1.42,.01),(0,1.52,-.006),.066,.058,k=.02)]+neckhole(.050,1.548)
def tie(): return [B((0,1.452,.083),(.014,.013,.008),.005,rot=(-30,0,0)),B((0,1.33,.104),(.0185,.105,.005),.004,rot=(-4,0,0),k=.01)]
def dress(): return torso(.93,.98)+[E((.055,1.315,.075),(.056,.052,.050),k=.03,col=A0,mir=True),C((0,1.0,0),(0,.48,0),.135,.225,k=.08,col=A0,soft=.012),B((0,.24,0),(.5,.28,.5),.004,op=S,k=.004)]+sleeves(.056,.046,.036)+neckhole(.058,1.52)+[N(.007,(26,2.5,26),12),N(.003,(16,30,16),12)]
def apron(): return [E((0,1.12,.012),(.176,.36,.146)),E((0,1.12,.000),(.170,.42,.128),op=S),B((0,1.2,-.115),(.4,.8,.12),.01,op=S,k=.01),B((.17,1.42,.1),(.09,.13,.2),.03,op=S,k=.01,mir=True),B((0,.50,0),(.5,.26,.5),.004,op=S)]
def pants(b=1.,cut=.115,crs=.0055): return [E((0,.945,-.004),(.152,.085,.112)),E((.068,.895,-.036),(.082,.085,.080),k=.04,mir=True),C(Hp,Kn,.089*b,.064*b,k=.035,mir=True),C(Kn,(An[0],cut,An[2]),.064*b,.055*b,k=.02,mir=True),
    B((0,1.4,0),(.5,.405,.5),.004,op=S,k=.004),N(crs,(18,24,18),12),N(crs*1.1,(20,52,20),12,at=(0,.16,0),rad=.30)]
def sneakU(): return [E((.114,.062,.050),(.044,.040,.105),k=0,mir=True),E((.112,.088,-.030),(.043,.050,.052),k=.03,mir=True),B((.112,.150,-.02),(.08,.030,.09),.01,op=S,k=.006,mir=True),B((.113,-.03,.03),(.2,.055,.3),.002,op=S,mir=True),E((.112,.118,-.022),(.031,.03,.036),op=S,k=.006,mir=True)]
def sneakS(): return [B((.114,.020,.036),(.047,.0185,.122),.018,mir=True),E((.114,.022,.125),(.047,.018,.045),k=.01,mir=True)]
SK=[('head_lean',head(),1700,.0032),('head_wide',head(1.18,.9,1.2,1.15,1.05,1.14,1.1),1700,.0032),('head_long',head(.92,0,1.12,1.25,.8,.95,1.25,1.2,.6),1700,.0032),
    ('head_fem',head(.82,0,.80,.55,1.25,.84,.85,1.05),1700,.0032),('head_gran',head(.95,.35,1.15,.7,.8,.92,1.1,1.15,1.),1700,.0032)]
HAIR=[('brow',eyebrow(),160,.0016),('brow_thin',eyebrow(.62),160,.0013),('hair_crop',crop(),550,.004),('hair_afro',afro(),700,.005),('hair_long',longh(),800,.005),('hair_bun',bun(),700,.0045),('hair_slick',slick(),700,.004),('hair_curlers',curlers(),1200,.0042),
    ('beard',beard(),600,.0035),('stache',stache(),200,.0016)]
HAT=[('hat_cap',cap(),800,.0042),('hat_back',capback(),1200,.0032),('hat_beanie',beanie(),700,.0045),('hat_cop',copcap(),700,.0045),('hat_paper',paperhat(),220,.005),('hat_bucket',bucket(),600,.005)]
BODY=[('arms',forearms(),700,.007),('hands',hands(),900,.0032),('top_hoodie',hoodie(),1500,.0075),('top_hoodie_big',hoodie(1.18,.9),1500,.0075),('top_puffer',puffer(),1800,.0075),('top_tee',tee(),1100,.007),('top_tee_big',tee(1.15,1.),1100,.007),
    ('top_uniform',uniform(),1500,.0065),('top_coat',coat(),1600,.0075),('shirt',shirt(),500,.007),('tie',tie(),160,.004),('top_dress',dress(),1500,.008),('apron',apron(),700,.0055),
    ('pants_jeans',pants(),950,.007),('pants_slim',pants(.88,.10,.0038),850,.007),('shoe_top',sneakU(),500,.0045),('shoe_sole',sneakS(),160,.005)]
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def skin(name,g):
    v=g['v'];n=len(v);W=np.zeros((n,17));x,y,z=v.T;side=x>0
    if name.startswith(('head','hair','brow','hat','beard','stache')):
        h=ss(1.50,1.585,y) if name.startswith('head') else np.ones(n)
        if name=='hair_long': h=ss(1.44,1.60,y)
        c=1-ss(1.43,1.50,y) if name.startswith('head') else np.zeros(n)
        W[:,4]=h;W[:,3]=np.clip(1-h-c,0,1);W[:,2]=np.clip(1-h-W[:,3],0,1)
        if name=='hair_long': W[:,2]=1-h;W[:,3]=0
    elif name.startswith('shoe'): W[side,13]=1;W[~side,16]=1
    elif name.startswith('pants') :
        f=ss(.80,.99,y);kn=ss(.44,.56,y);W[:,0]=f
        for s,m in((0,side),(3,~side)): W[m,11+s]=((1-f)*kn)[m];W[m,12+s]=((1-f)*(1-kn))[m]
    else:
        arm=np.clip(g['c'][:,0],0,1) if name.startswith('top') else (np.zeros(n) if name in('shirt','tie','apron') else np.ones(n))
        ax=np.abs(x);p=np.stack([ax,y,z],1);u=np.array(El)-np.array(Sh);t1=((p-np.array(El))@(u/np.linalg.norm(u)));t2=((p-np.array(El))@d)
        fo=ss(-.045,.045,(t1+t2)/2);ha=ss(-.012,.012,(p-np.array(Wr))@d) if name=='hands' else np.zeros(n)
        if name=='hands': fo=np.ones(n)
        for s,m in((0,side),(3,~side)):
            W[m,5+s]=(arm*(1-fo))[m];W[m,6+s]=(arm*fo*(1-ha))[m];W[m,7+s]=(arm*fo*ha)[m]
        ch=ss(1.10,1.28,y);pe=1-ss(.93,1.08,y);r=1-arm
        W[:,2]+=r*ch;W[:,0]+=r*pe;W[:,1]+=r*np.clip(1-ch-pe,0,1)
        if name in('top_coat','top_dress','apron'): # skirts follow the thighs a little
            f=ss(.55,.92,y);b=np.where(side,1,-1)*0+ss(-.09,.09,x);L_=(1-f)*r*.75*pe
            W[:,0]-=L_;W[:,11]+=L_*b;W[:,14]+=L_*(1-b)
    o=np.argsort(-W,1)[:,:2];w=np.take_along_axis(W,o,1);w=w/np.maximum(w.sum(1,keepdims=True),1e-6)
    return o.astype(np.uint8),w[:,0]
def build(only=None):
    out={}
    allp=dict((a,(b,c,e)) for a,b,c,e in SK+HAIR+HAT+BODY if not only or a in only)
    for name,(ps,tris,h) in allp.items():
        if name in('hands','arms','shoe_top','shoe_sole') or name.startswith(('top','pants')): lo,hi=(-.84,-.01,-.30),(.84,1.62,.34)
        else: lo,hi=(-.30,.55,-.30),(.30,1.90,.30)
        if name.startswith(('head','hair','brow','hat','beard','stache')): lo,hi=(-.17,1.34,-.25 if name=='hat_back' else -.17),(.17,1.90,.22)
        g=sculpt(ps,lo,hi,h,tris,aoR=.05 if name.startswith('head') else .09,agg=5)
        g['si'],g['sw']=skin(name,g);out[name]=g
    return out
if __name__=='__main__':
    import time;t=time.time();o=build()
    for k,g in o.items(): print(k,len(g['v']),len(g['f']))
    print(round(time.time()-t,1),'s')
