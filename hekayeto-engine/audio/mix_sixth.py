# «الصنف السادس» ح1 — synthesized score + SFX under Lily's voice (voice untouched, gain 1.0).
# Uses dsp/instruments/sfx_gen from mromidev/claude-animated-shorts (MIT, see LICENSE-claude-animated-shorts).
import sys, subprocess, numpy as np
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else '.')
from dsp import SR, ns, tt, rng, lp, hp, bp, colored, fades, modal, place, write_wav, make_ir, convolve_st, dbg, ramp
from instruments import pad, glock, timpani, cymbal, m2f
from sfx_gen import whoosh, creak, babble

VOICE, OUT = sys.argv[2], sys.argv[3]
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, dtype=np.float32).astype(np.float64)
N = len(v); DUR = N / SR
bed = np.zeros((2, N)); sfx = np.zeros((2, N)); R = rng(6)

def chord(ms, a, b, vel=.5, att=1.2, rel=1.5, warm=700):
    place(bed, pad([m2f(m) for m in ms], b - a, vel, R, att=att, rel=rel, warm=warm), a)

# ---- score (dark minor pads; silence 67.08–69.04) ----
chord([50, 53, 57], 0.0, 3.6, .55, att=.05)
chord([50, 57, 62, 65], 3.7, 7.7, .45, att=1.0)            # Oran: D minor, wide
chord([46, 53, 58, 62], 7.7, 12.7, .42)                     # Bb
chord([43, 50, 55, 58], 12.7, 19.6, .40, warm=500)          # Gm — sadness
chord([38, 45, 51], 19.7, 29.3, .55, warm=450)              # D + Eb: dread
chord([43, 46, 50, 55], 29.3, 38.8, .45, warm=600)          # mystery
chord([39, 46, 51, 55], 38.8, 50.5, .45, warm=800)          # Eb maj — awe in the hall
chord([38, 44, 50, 51], 50.5, 59.6, .6, att=.3, warm=900)   # tritone tension
chord([33, 38, 45], 59.6, 67.0, .5, att=.5, rel=.12, warm=400)
chord([50, 54, 57, 62, 66], 69.04, DUR - .1, .45, att=.6, rel=.1, warm=1200)  # the awakening: D major
# sub drone
t = tt(DUR); drone = .05 * np.sin(2 * np.pi * 36.7 * t) * (t < 67.05); bed += drone[None, :]

# ---- SFX ----
rt = lambda ms: [(f, a, 1.0 / r_) for f, a, r_ in ms]   # (freq, amp, decay rate 1/s) → modal taus
def S(x, at, g=1.0): place(sfx, x, at, g)
def boom(dur=1.6, f=48, g=1.0):
    n = ns(dur); tt_ = np.arange(n) / SR; x = np.sin(2 * np.pi * f * tt_ * (1 - .25 * tt_ / dur)) * np.exp(-tt_ * 3.2) + lp(colored(n, R, 1.0), 180) * np.exp(-tt_ * 6) * .6
    return fades(x * g, .002, .1)
def tone(f0, f1, dur, g=.3, kind='sin'):
    n = ns(dur); tt_ = np.arange(n) / SR; f = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    return fades((np.sin(ph) if kind == 'sin' else np.sign(np.sin(ph)) * .4) * g, .005, .05)
def bell(f=520, dur=2.0, g=.4): return modal(dur, rt([(f, 1.0, 1.2), (f * 2.76, .5, 2.4), (f * 5.4, .25, 4.0), (f * .5, .4, .9)]), R) * g
def tick(g=.4): return modal(.08, rt([(2400, 1.0, 40), (3800, .5, 60)]), R) * g
def heart(): n = ns(.5); tt_ = np.arange(n) / SR; x = np.sin(2 * np.pi * 55 * tt_) * np.exp(-tt_ * 18) + .7 * np.sin(2 * np.pi * 50 * np.maximum(tt_ - .18, 0)) * np.exp(-np.maximum(tt_ - .18, 0) * 18) * (tt_ > .18); return x * .9

# crowd at the ceremony, gasp when the marks die
for i in range(7): S(babble(2.2, rng(10 + i), 110 + 70 * (i % 3), 1.0 + .1 * i, active=.6), 0, .05)
S(lp(colored(ns(.8), R, .5), 2500) * np.concatenate([ramp(ns(.15)), np.exp(-np.arange(ns(.65)) / SR * 5)]), .85, .12)
for i in range(5): S(tone(330 - 30 * i, 70, .5, .22) * np.exp(-np.arange(ns(.5)) / SR * 4), .42 + i * .16, 1)
for k in range(3): S(tick(.5), k * .37)
S(modal(.9, rt([(160, 1, 6), (410, .6, 9), (980, .3, 14)]), R) * .6, 1.12)       # clock clunk-stop
for a, d in [(3.6, .9), (7.6, .6), (12.66, .6), (15.9, .9), (19.6, .7), (29.25, .7), (38.7, .8), (63.2, .5)]: S(whoosh(d, R, peak=d * .4), a, .25)
# gifts
for k, m in enumerate([76, 79, 83]): S(glock(m2f(m), .6, R), 7.75 + k * .12, .35)
for k, m in enumerate([81, 86, 88]): S(glock(m2f(m), .6, R), 9.45 + k * .1, .3)
for s_ in [11.15, 11.55, 11.95, 12.35]: S(whoosh(.25, R, peak=.06, f_lo=1500, f_hi=6000), s_ - .05, .25); S(glock(m2f(84), .5, R), s_, .2)
S(modal(.25, rt([(1800, 1, 30), (3100, .5, 40)]), R) * .35, 17.32)               # palm on glass
for i in range(4): S(babble(1.2, rng(40 + i), 260 + 40 * i, 1.6, rate=6, active=.8), 18.55, .045)   # kids' snickers
# all gifts stop: power-down
S(tone(220, 30, 2.2, .35) * np.exp(-np.arange(ns(2.2)) / SR * 1.2), 21.35, 1); S(boom(2.5, 40), 21.35, .9); S(timpani(m2f(38), .9, R), 21.35, .5)
for i in range(6): S(tone(600 - 60 * i, 200, .3, .12), 21.4 + i * .14, 1)
# chaos: alarm bells + crowd panic
for k in range(13): S(bell(720 + 40 * (k % 2), 1.4, .22), 27.4 + k * .46)
for i in range(6): S(babble(6.5, rng(60 + i), 140 + 50 * (i % 3), 1.2, rate=6, active=.9), 23.3, .035)
# tower door
S(creak(2.0, R, rate0=40, rate1=70) * .5, 31.0); S(boom(2.2, 36), 31.0, .7); S(lp(colored(ns(2.5), R, 1.0), 300) * .25, 31.0)
# scan
S(tone(900, 1400, .12, .18), 35.0); S(tone(1400, 900, .12, .18), 35.15)
n_ = ns(2.6); S(np.sin(2 * np.pi * np.cumsum(np.linspace(300, 120, n_)) / SR) * .08 * np.sin(np.linspace(0, np.pi, n_)), 35.0)
for k in range(5): S(tone(1800, 1800, .05, .12), 37.65 + k * .08)
# hall: one note per mural, the erased one a dull thud
for i, m in enumerate([74, 77, 81, 84, 86]): S(glock(m2f(m), .55, R, dur=2.4), 41.1 + i * .22, .28)
S(boom(1.2, 60, .4), 43.0, .5)
n_ = ns(3.6); S(hp(colored(n_, R, .3), 3000) * .03 * np.sin(np.linspace(0, np.pi, n_)), 47.0)
for i in range(6): S(glock(m2f([86, 89, 91, 93, 96, 98][i]), .35, R), 47.0 + i * .58, .15)
# hand on the slot → city shakes
S(tone(60, 400, 1.0, .25) * np.linspace(0, 1, ns(1.0)), 50.6); S(boom(2.4, 44), 51.62, 1.0); S(cymbal(.6, R, 2.0, bright=.6), 51.62, .2)
S(lp(colored(ns(2.2), R, 1.2), 140) * .9 * np.sin(np.linspace(0, np.pi, ns(2.2))) ** .5, 52.5); S(boom(1.4, 38), 52.62, 1); S(boom(1.2, 42), 53.2, .8)
# red warning
for k in range(8): S(tone(440, 440, .22, .07, 'sq'), 54.65 + k * .62); S(tone(330, 330, .22, .07, 'sq'), 54.95 + k * .62)
# the Observer
S(modal(.3, rt([(120, 1, 15), (340, .4, 25)]), R) * .5, 59.85)
for k in range(5): S(heart(), 63.3 + k * .78, .45)
S(whoosh(.35, R, peak=.3, f_lo=600, f_hi=4000), 65.2, .3); S(whoosh(.35, R, peak=.05, f_lo=4000, f_hi=600), 66.45, .25)
# the last voice
S(boom(3.0, 34), 69.04, .9); S(cymbal(.4, R, 2.5, bright=.4), 70.2, .15)
for i, m in enumerate([74, 78, 81, 86]): S(glock(m2f(m), .5, R, dur=2.0), 70.2 + i * .1, .22)

# ---- duck under the voice, silence window, mix ----
env = np.sqrt(np.convolve(v ** 2, np.ones(ns(.12)) / ns(.12), 'same')); talk = np.clip(env / (env.max() * .12), 0, 1)
talk = np.convolve(talk, np.ones(ns(.25)) / ns(.25), 'same'); duck = 1 - .45 * talk
quiet = np.ones(N); a, b = ns(67.08), ns(69.04); quiet[a:b] = 0; quiet[a - ns(.08):a] = np.linspace(1, 0, ns(.08))
ir = make_ir(1.8, 3); wet = convolve_st(bed + sfx, ir)[:, :N]
mixbed = (bed * dbg(-13) + sfx * dbg(-12) + wet * dbg(-24)) * duck[None, :] * quiet[None, :]
pk = np.abs(mixbed).max(); mixbed *= min(1, .45 / pk)
out = mixbed + v[None, :]                     # voice untouched
if np.abs(out).max() > .99: mixbed *= .97 / np.abs(out).max(); out = mixbed + v[None, :]
write_wav(OUT, out, bits=24)
print('ok', DUR, 'peak', np.abs(out).max(), 'voice peak', np.abs(v).max())
