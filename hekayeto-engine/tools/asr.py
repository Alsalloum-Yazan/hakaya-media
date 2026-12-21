import sys, json, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else "large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=4)
audio = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout, dtype=np.float32)
segs, info = m.transcribe(audio, language=(sys.argv[3] if len(sys.argv)>3 else "ar"), word_timestamps=True, beam_size=5, vad_filter=False)
out = []
for s in segs:
    print(f"[{s.start:.2f}-{s.end:.2f}] {s.text}")
    for w in s.words: out.append([round(w.start, 2), round(w.end, 2), w.word.strip()])
print(json.dumps(out, ensure_ascii=False))
