from rap import *
SONG=[("Ten minutes, give or take, give or take.",[0,2,4,5,6,10,11,12]),("New block, fresh out the oven like a cake.",[0,2,4,6,7,8,10,11,12]),("Twenty one million. The most they can make.",[0,2,4,7,8,10,11,12]),("Don't trust me. Verify. Go on, I can wait.",[0,1,2,4,8,9,10,11,12]),
("Your keys, your coins. Your lock, your door.",[-1,0,3,4,7,8,11,12]),("Gave 'em to a guy? They're not yours anymore.",[0,1,2,3,4,6,7,8,12]),("He had a nice smile and a marble floor.",[0,1,2,3,4,6,7,8,12]),("Now he's in Miami and you're mopping a store.",[0,1,2,4,6,7,8,11,12]),
("Grandma runs a node right next to the sauce.",[0,2,3,4,6,8,10,11,12]),("Checks every block. Nobody's her boss.",[0,2,4,8,11,12]),("Jamie brought a fake. She told him get lost.",[0,2,3,4,7,8,9,10,12]),("Twenty two million? Not at any cost.",[0,2,4,8,9,10,12]),("Ten minutes? I got time for a steak.",[0,2,6,7,8,10,11,12])]
if __name__=='__main__':
    S=np.pi/4.8/4; import time
    for v in sys.argv[1:]:
        vv=[(a.split(':')[0],float(a.split(':')[1])) for a in v.split('+')] if ':' in v else v; out=np.zeros(int((13*16+16)*S*SR)+2*SR)
        for b,(l,st) in enumerate(SONG):
            x,z,w,d=say(l.split(),vv,st,S,.16); a=int((b*16*S+1.5-z)*SR); out[a:a+len(x)]+=x
        sf.write(f'song_{v.replace(":","").replace("+","_")}.wav',out*.9/np.abs(out).max(),SR); print(v,round(time.process_time()),'s')
