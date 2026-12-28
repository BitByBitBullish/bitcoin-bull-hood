import sherpa_onnx,soundfile as sf,sys,numpy as np,librosa
d='sherpa-onnx-whisper-small.en/small.en'
R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'-encoder.int8.onnx',decoder=d+'-decoder.int8.onnx',tokens=d+'-tokens.txt',num_threads=2)
def hear(x,sr=24000):
    s=R.create_stream(); s.accept_waveform(16000,librosa.resample(x.astype(np.float32),orig_sr=sr,target_sr=16000)); R.decode_stream(s); return s.result.text.strip()
if __name__=='__main__':
    for f in sys.argv[1:]:
        x,sr=sf.read(f); n=int(28*sr); print(f,'|',' // '.join(hear(x[i:i+n],sr) for i in range(0,len(x),n)))
