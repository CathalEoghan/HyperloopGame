# Usage: python pack.py [voices...] after record.py. Needs: pip install soundfile numpy pyloudnorm, and ffmpeg.
# Loudness-matches a voice's pieces (the whole set as one), trims silence at their edges (leaving a little: the pieces
# were cut at the natural gaps between words, which the joins rely on) and writes small mono MP3s into the game.
import os, sys, shutil, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import WHOLE, FILLERS
TARGET = -17.0
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('ANNOUNCER_OUT') or os.path.join(HERE, '../../hyperloop-ui/public/announcer')
RAW = os.environ.get('ANNOUNCER_RAW') or os.path.join(HERE, 'raw')
for vid in sys.argv[1:]:
    src = os.path.join(RAW, vid)
    files = sorted(f for f in os.listdir(src) if f.endswith('.wav'))
    audio = {}
    for f in files:
        s, sr = sf.read(os.path.join(src, f))
        cid = f[:-4]
        pad = int(sr * (0.01 if cid in WHOLE or cid in FILLERS else 0.03))
        idx = np.where(np.abs(s) > 10 ** (-50 / 20))[0]
        audio[cid] = s[max(0, idx[0] - pad): idx[-1] + pad] if len(idx) else s
    meter = pyln.Meter(sr)
    # ANNOUNCER_GAIN_DB keeps a voice's gain as it was (so adding a few clips doesn't change every other file)
    gain_db = float(os.environ['ANNOUNCER_GAIN_DB']) if os.environ.get('ANNOUNCER_GAIN_DB') else TARGET - meter.integrated_loudness(np.concatenate([np.concatenate([a, np.zeros(int(sr * 0.1))]) for a in audio.values()]))
    g = 10 ** (gain_db / 20)
    dest = os.path.join(OUT, vid)
    shutil.rmtree(dest, ignore_errors=True); os.makedirs(dest)
    tmp = f'/tmp/pack_{vid}.wav'
    for cid, s in audio.items():
        s = np.clip(s * g, -0.99, 0.99)
        f5 = min(len(s) // 4, int(sr * 0.005)); s[:f5] *= np.linspace(0, 1, f5); s[-f5:] *= np.linspace(1, 0, f5)
        sf.write(tmp, s.astype(np.float32), sr)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-ac', '1', '-ar', '24000', '-b:a', '40k', os.path.join(dest, f'{cid}.mp3')], check=True)
    print(vid, len(audio), f'{gain_db:+.1f} dB', flush=True)
