# Usage: python record.py [emma george nova liam]  (PART=0 PARTS=2 and PART=1 PARTS=2 split the cities between two runs)  (then pack.py the same voices). Needs: pip install kokoro-onnx soundfile numpy librosa,
# and Kokoro's model files in models/ (kokoro-v1.0.onnx and voices-v1.0.bin, from kokoro-onnx's releases page).
# A piece already recorded is skipped: delete its WAV to record it again.
# Records the announcer's pieces by saying whole sentences and cutting each piece out where it falls, found by lining the
# sentence up (DTW over MFCCs) with the pieces said on their own. Writes raw2/<voice>/<id>.wav and a log of odd cuts.
import json, os, sys, numpy as np, soundfile as sf, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script import *
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__))
k = Kokoro(os.path.join(HERE, 'models/kokoro-v1.0.onnx'), os.path.join(HERE, 'models/voices-v1.0.bin'))
SR, HOP = 24000, 120
import re
cities = re.findall(r'^\s*"([^"]+)"\s*:', open(os.path.join(HERE, '../../hyperloop-ui/src/data/cityCoordinates.js'), encoding='utf-8').read(), re.M)
if os.environ.get('ONLY'): cities = os.environ['ONLY'].split('|')

def run(vid):
    vname, lang = VOICES[vid]
    acc = 'gb' if lang == 'en-gb' else 'us'
    out = os.path.join(HERE, 'raw', vid); os.makedirs(out, exist_ok=True)
    log = open(os.path.join(HERE, 'raw', f'{vid}.log'), 'a')
    phc = {}
    def ph(text):
        if text not in phc: phc[text] = k.tokenizer.phonemize(text, lang)
        return phc[text]
    def city_ph(name):
        fix = FIXES.get(name)
        if fix is not None and FIX_ONLY.get(name, acc) == acc: return fix if isinstance(fix, str) else fix[0 if acc == 'gb' else 1]
        return ph(name)
    syc = {}
    def say(p):
        if p not in syc:
            s, _ = k.create(p, voice=vname, speed=0.95, lang=lang, is_phonemes=True)
            if len(syc) > 400: syc.clear()
            syc[p] = s
        return syc[p]
    mf = lambda x: librosa.feature.mfcc(y=x, sr=SR, n_mfcc=20, n_fft=512, hop_length=HOP)
    env_of = lambda x: np.convolve(np.abs(x), np.ones(48) / 48, 'same')
    def sounding(x):
        idx = np.where(np.abs(x) > 10 ** (-45 / 20))[0]
        return idx[-1] - idx[0] if len(idx) else 0

    def cut(pieces, keep, refs=None):
        """pieces: phoneme strings, said as one sentence; keep: {index: id}. Writes each kept piece. refs: phoneme strings
        to say on their own for lining up, where a piece's own would only repeat another's"""
        todo = {i: cid for i, cid in keep.items() if not os.path.exists(f'{out}/{cid}.wav')}
        if not todo: return
        full = say(' '.join(pieces))
        alone = [say(p) for p in (refs or pieces)]
        ref = np.concatenate(alone)
        _, wp = librosa.sequence.dtw(X=mf(full), Y=mf(ref), metric='cosine')
        wp = wp[::-1]
        env = env_of(full)
        bounds, acc_len = [0], 0
        for a in alone[:-1]:
            acc_len += len(a)
            j = min(acc_len // HOP, wp[-1][1])
            hits = [i for i, jj in wp if jj == j] or [i for i, jj in wp if abs(jj - j) <= 2]
            b = int(np.mean(hits)) * HOP
            w = int(0.025 * SR); lo = max(0, b - w)
            bounds.append(lo + int(np.argmin(env[lo:b + w])))
        bounds.append(len(full))
        for i, cid in todo.items():
            seg = full[bounds[i]:bounds[i + 1]]
            # (a word said alone is drawn out at the end, so one from the middle of a sentence is often half as long)
            ratio = sounding(seg) / max(1, sounding(alone[i]))
            if ratio < 0.4 or ratio > 1.6 or len(seg) < SR * 0.08:
                log.write(f'{cid}\tratio {ratio:.2f}\tused the piece said alone\n'); seg = alone[i]
            sf.write(f'{out}/{cid}.wav', seg, SR)

    FC_ON = ph('Final call for passengers travelling on the')
    FC_TRAV = ph('Final call for passengers travelling')
    part = int(os.environ.get('PART', '0')); parts = int(os.environ.get('PARTS', '1'))
    if part == 0:
        # the fixed phrases, each from a sentence of its own; a city always comes with the word before it ("to London"),
        # cut where "travelling" or "service" stops, so nothing of the word before is left on the city
        cut([FC_ON, ph('thirteen'), ph('thirty-five'), ph('service'), ph('to Lagos.')], {0: 'fc_on_the', 3: 'service'})
        cut([FC_TRAV, ph('to Lagos.')], {0: 'fc_travelling'})
        cut([ph('Please proceed to Gate'), ph('twenty-four'), ph('immediately.')], {0: 'proceed_gate', 2: 'immediately'})
        cut([ph('It is now expected to depart at'), ph('fourteen'), ph('fifteen.')], {0: 'expect_depart'})
        # boarding calls (utils/announcerScript.js BOARDINGS): an opening that runs into the time, and the gate's lead-in
        for cid, text in BOARDING_OPENINGS.items():
            cut([ph(text), ph('thirteen'), ph('thirty-five'), ph('service'), ph('to Lagos.')], {0: cid})
        for cid, text in BOARDING_GATES.items():
            cut([ph(text), ph('twelve.')], {0: cid})
        cut([ph('Welcome'), ph('to London.')], {0: 'welcome'})
        cut([ph('Ladies and gentlemen, welcome'), ph('to London.')], {0: 'welcome_lg'})
        cut([ph('A warm welcome'), ph('to London.')], {0: 'welcome_warm'})
        cut([ph('Hello, and welcome'), ph('to London.')], {0: 'welcome_hello'})
        for cid, text in {**WHOLE, **FILLERS}.items():
            if not os.path.exists(f'{out}/{cid}.wav'): sf.write(f'{out}/{cid}.wav', say(ph(text)), SR)
        for g in range(1, 31):
            cut([ph('Please proceed to Gate'), ph(number_words(g)), ph('immediately.')], {1: f'g{g}'})
        for g in range(1, 31):
            # a gate number ending the sentence ("...make your way to Gate twelve.")
            cut([ph('Please make your way to Gate'), ph(number_words(g) + '.')], {1: f'gf{g}'})
        for h in range(24):
            cut([FC_ON, ph(hour_words(h)), ph('forty-two'), ph('service to Lagos.')], {1: f'h{h}'})
        for m in range(60):
            # said with a comma after it, so it ends the way Emma lets a time go before "service", not cut off mid-sound
            cut([FC_ON, ph('fourteen'), ph(minute_words(m) + ','), ph('service to Lagos.')], {2: f'm{m}'})
            cut([ph('It is now expected to depart at'), ph('fourteen'), ph(minute_words(m) + '.')], {2: f'mf{m}'})
        print(vid, 'phrases done', flush=True)
    seen = set()
    for n, name in enumerate(cities):
        s = slug(name)
        if s in seen or n % parts != part: continue
        seen.add(s)
        c = city_ph(name)
        TO, AND = ph('to'), ph('and')
        # "to Helsinki." at the end of a sentence
        cut([FC_TRAV, f'{TO} {c}.'], {1: f'to-{s}'})
        # a list: "to Helsinki," first and "Helsinki," in the middle, each cut where "Tokyo" starts after it (its "t" leaves
        # a clean gap), and "and Helsinki." last, after "Beirut," (whose "t" ends cleanly)
        REST = ph('Tokyo, and Paris.')
        cut([FC_TRAV, f'{TO} {c},', REST], {1: f'lt-{s}'}, refs=[FC_TRAV, f'{TO} {c}.', REST])
        cut([FC_TRAV, ph('to Lagos,'), f'{c},', REST], {2: f'lm-{s}'}, refs=[FC_TRAV, ph('to Lagos.'), f'{c}.', REST])
        cut([FC_TRAV, ph('to Lagos, Beirut,'), f'{AND} {c}.'], {2: f'la-{s}'})
        if len(seen) % 50 == 0: print(vid, part, len(seen), 'cities', flush=True)
    print(vid, part, 'done', flush=True)

for v in sys.argv[1:] or list(VOICES): run(v)
