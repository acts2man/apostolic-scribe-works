#!/usr/bin/env python3
"""Keep the most upbeat take of each narration line, then tighten it (2026-12-15).

  python3 pick-takes.py audio/<tutorial>      (needs: pip install librosa soundfile numpy)

voice.cjs writes takes as audio/<name>/takes/NN-tK.wav when a tutorial asks for several. For each
line this scores every take — pitch that rises rather than falls across the line, the longest pause,
and overall energy (each ranked; the lowest rank sum wins) — then writes NN.wav from the winner:
  - only true silence at the very start and end is trimmed, with short fades; nothing inside the
    line is edited (splicing pauses caused clicks; cutting at the last voiced sound cut words off).
  - a take with a long sound after its last spoken word (a sigh) ranks lower.
Why: the owner wants Parker "confident, positive, upbeat all through", with no slowing down and no
heavy breathing. Cartesia's emotion setting helps; picking and tightening takes does the rest.
"""
import glob, os, sys
import numpy as np, librosa, soundfile as sf

SR = 44100; HOP = 441            # 10 ms frames
TRIM_DB = 50                     # start/end trimmed only where quieter than this below the line's loud level
SILENT_DB = 40                   # below the line's loud level by this much = silence
BREATH_DB = 24                   # unvoiced and this far below = a possible breath
BREATH_MIN = 0.18                # only stretches this long (consonants are shorter)
BREATH_GAP = 0.10                # and only after this much true silence (inside a pause, not after a word)

def analyse(path):
    y, _ = librosa.load(path, sr=SR, mono=True)
    rms = 20 * np.log10(librosa.feature.rms(y=y, frame_length=2 * HOP, hop_length=HOP)[0] + 1e-9)
    loud = np.percentile(rms, 95)
    f0, voiced, _ = librosa.pyin(y, fmin=60, fmax=320, sr=SR, frame_length=2048, hop_length=HOP)
    n = min(len(rms), len(voiced)); rms, voiced, f0 = rms[:n], voiced[:n], f0[:n]
    pitch = f0[~np.isnan(f0)]
    half = len(pitch) // 2
    rise = float(np.median(pitch[half:]) - np.median(pitch[:half])) if len(pitch) > 20 else 0.0
    silent = rms < loud - SILENT_DB
    runs, run = [], 0
    for s in silent:
        if s: run += 1
        else:
            if run: runs.append(run)
            run = 0
    first_v = int(np.argmax(voiced)) if voiced.any() else 0
    last_v = n - 1 - int(np.argmax(voiced[::-1])) if voiced.any() else n - 1
    inner = [r for r in runs] or [0]
    audible = np.where(rms >= loud - 50)[0]
    tail = ((audible[-1] - last_v) * HOP / SR) if len(audible) else 0.0   # sound after the last voiced frame: a breath or sigh
    # A noisy start: sound before the voice begins (a breathy, whispered onset — the owner heard it at
    # the top of line 1 as "a weird sound").
    onset = ((first_v - audible[0]) * HOP / SR) if len(audible) else 0.0
    return dict(onset=max(0.0, onset), tail=max(0.0, tail), y=y, rms=rms, loud=loud, voiced=voiced, silent=silent, rise=rise,
                maxpause=max(inner) * HOP / SR, energy=float(np.mean(rms[~silent])) if (~silent).any() else -99,
                first_v=first_v, last_v=last_v)

def tighten(a):
    """Trim only true silence at the very start and end, with short fades. Nothing inside the line is
    touched. (Until 2026-12-15 this also shortened pauses by splicing, softened "breaths" and cut the
    end at the last VOICED sound; the owner heard clicks at the splices and words cut off, so all of
    that was removed. Pauses and sighs are now handled by choosing the take, not by editing it.)"""
    y, rms, loud = a['y'], a['rms'], a['loud']
    audible = np.where(rms >= loud - TRIM_DB)[0]
    if not len(audible): return y
    start = max(0, audible[0] * HOP - int(0.02 * SR))
    end = min(len(y), (audible[-1] + 1) * HOP + int(0.10 * SR))
    y = y[start:end].copy()
    fi, fo = int(0.015 * SR), int(0.05 * SR)
    y[:fi] *= np.linspace(0, 1, fi); y[-fo:] *= np.linspace(1, 0, fo)
    return y

def main(folder):
    takes = sorted(glob.glob(os.path.join(folder, 'takes', '*-t*.wav')))
    lines = sorted({os.path.basename(t).split('-t')[0] for t in takes})
    for ln in lines:
        cand = [(t, analyse(t)) for t in takes if os.path.basename(t).startswith(ln + '-t')]
        def rank(key, rev):
            order = sorted(cand, key=lambda c: c[1][key], reverse=rev)
            return {c[0]: i for i, c in enumerate(order)}
        r1, r2, r3, r4 = rank('rise', True), rank('maxpause', False), rank('energy', True), rank('tail', False)
        # A breathy start over 0.12 s is disqualifying when a cleaner take exists.
        clean = [c for c in cand if c[1]['onset'] <= 0.12] or cand
        best = min(clean, key=lambda c: (r1[c[0]] + r2[c[0]] + r3[c[0]] + r4[c[0]], -c[1]['rise']))
        y = tighten(best[1])
        sf.write(os.path.join(folder, ln + '.wav'), y, SR, subtype='PCM_16')
        b = best[1]
        print(f"{ln}: kept {os.path.basename(best[0])}  start {b['onset']:.2f}s, rise {b['rise']:+.1f} Hz, longest pause {b['maxpause']:.2f}s, tail {b['tail']:.2f}s -> {len(y)/SR:.2f}s")

if __name__ == '__main__':
    main(sys.argv[1])
