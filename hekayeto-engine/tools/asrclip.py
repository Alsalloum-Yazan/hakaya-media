import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2], device="cpu", compute_type="int8", cpu_threads=4)
for rng in sys.argv[3:]:
    a,b=rng.split('-')
    au=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',a,'-to',b,'-i',sys.argv[1],'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,dtype=np.float32)
    segs,_=m.transcribe(au,language='ar',beam_size=5,temperature=0)
    print(rng, ' | '.join(s.text for s in segs), flush=True)
