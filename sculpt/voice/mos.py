import onnxruntime as ort,numpy as np,librosa
S=ort.InferenceSession('dns.onnx'); 
def mos(x,sr=24000):
    y=librosa.resample(x.astype(np.float32),orig_sr=sr,target_sr=16000); L=int(9.01*16000)
    while len(y)<L: y=np.concatenate([y,y])
    r=[]
    for i in range(0,len(y)-L+1,16000*3): r.append(S.run(None,{S.get_inputs()[0].name:y[i:i+L][None].astype(np.float32)})[0][0])
    r=np.mean(r,0); p=[np.poly1d([-0.08397278,1.22083953,0.0052439]),np.poly1d([-0.13166888,1.60915514,-0.39604546]),np.poly1d([-0.06766283,1.11546468,0.04602535])]
    return [round(float(p[i](r[i])),2) for i in range(3)]
