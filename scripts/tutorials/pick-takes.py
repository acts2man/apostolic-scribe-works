#!/usr/bin/env python3
"""Keep the most upbeat take of each narration line, then tighten it (2026-12-15).

  python3 pick-takes.py audio/<tutorial>      (needs: pip install librosa soundfile numpy)

voice.cjs writes takes as audio/<name>/takes/NN-tK.wav when a tutorial asks for several. For each
line this scores every take — pitch that rises rather than falls across the line, the longest pause,
and overall energy (each ranked; the lowest rank sum wins) — then writes NN.wav from the winner:
  - the breathy tail after the last spoken word is cut (the "sigh" the owner heard), with a short fade;
  - any pause longer than MAX_PAUSE is shortened to it;
  - a quiet, unvoiced stretch inside a pause (a breath) is turned down.
Why: the owner wants Parker "confident, positive, upbeat all through", with no slowing down and no
heavy breathing. Cartesia's emotion setting helps; picking and tightening takes does the rest.
"""
import glob, os, sys
import numpy as np, librosa, soundfile as sf

SR = 44100; HOP = 441            # 10 ms frames
MAX_PAUSE = 0.26                 # seconds of silence kept at most between phrases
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
    return dict(y=y, rms=rms, loud=loud, voiced=voiced, silent=silent, rise=rise,
                maxpause=max(inner) * HOP / SR, energy=float(np.mean(rms[~silent])) if (~silent).any() else -99,
                first_v=first_v, last_v=last_v)

def tighten(a):
    y, rms, loud, voiced, silent = a['y'], a['rms'], a['loud'], a['voiced'], a['silent']
    n = len(rms)
    # 1. turn down breaths: unvoiced, quiet, long enough, AND sitting inside a pause — at least
    #    BREATH_GAP of true silence just before it. A consonant inside or after a word ("s", "st",
    #    "f", "th") follows speech, not silence; an earlier version without this rule muffled
    #    about 85 of them and the owner heard words being cut off (2026-12-15).
    gain = np.ones(len(y))
    gap = int(BREATH_GAP * SR / HOP)
    i = 0
    while i < n:
        if not voiced[i] and loud - SILENT_DB <= rms[i] < loud - BREATH_DB and i >= gap and silent[i - gap:i].all():
            j = i
            while j < n and not voiced[j] and rms[j] < loud - BREATH_DB: j += 1
            if (j - i) * HOP / SR >= BREATH_MIN:
                gain[i * HOP:j * HOP] = 10 ** (-18 / 20)
            i = j
        else: i += 1
    y = y * gain
    # 2. cut the tail after the last voiced frame (keep 220 ms, fade 60 ms), and lead-in before the first
    # The start: cut only true silence (an earlier version cut to the first VOICED sound and took
    # 80–200 ms of the first word's opening consonant off six lines).
    audible = rms >= loud - SILENT_DB
    start = max(0, int(np.argmax(audible)) * HOP - int(0.03 * SR)) if audible.any() else 0
    end = min(len(y), a['last_v'] * HOP + int(0.22 * SR))  # 0.22 s: keeps a final s, ks or ts; a breath starts later
    y = y[start:end].copy()
    fade = int(0.06 * SR); y[-fade:] *= np.linspace(1, 0, fade)
    # 3. shorten long pauses (recomputed on the trimmed clip)
    rms2 = 20 * np.log10(librosa.feature.rms(y=y, frame_length=2 * HOP, hop_length=HOP)[0] + 1e-9)
    sil = rms2 < loud - SILENT_DB; keep = int(MAX_PAUSE * SR / HOP)
    out, i = [], 0
    while i < len(sil):
        if sil[i]:
            j = i
            while j < len(sil) and sil[j]: j += 1
            if j - i > keep:
                half = keep // 2
                out.append(y[i * HOP:(i + half) * HOP]); out.append(y[(j - (keep - half)) * HOP:j * HOP])
            else: out.append(y[i * HOP:j * HOP])
            i = j
        else:
            j = i
            while j < len(sil) and not sil[j]: j += 1
            out.append(y[i * HOP:j * HOP]); i = j
    return np.concatenate(out) if out else y

def main(folder):
    takes = sorted(glob.glob(os.path.join(folder, 'takes', '*-t*.wav')))
    lines = sorted({os.path.basename(t).split('-t')[0] for t in takes})
    for ln in lines:
        cand = [(t, analyse(t)) for t in takes if os.path.basename(t).startswith(ln + '-t')]
        def rank(key, rev):
            order = sorted(cand, key=lambda c: c[1][key], reverse=rev)
            return {c[0]: i for i, c in enumerate(order)}
        r1, r2, r3 = rank('rise', True), rank('maxpause', False), rank('energy', True)
        best = min(cand, key=lambda c: (r1[c[0]] + r2[c[0]] + r3[c[0]], -c[1]['rise']))
        y = tighten(best[1])
        sf.write(os.path.join(folder, ln + '.wav'), y, SR, subtype='PCM_16')
        b = best[1]
        print(f"{ln}: kept {os.path.basename(best[0])}  rise {b['rise']:+.1f} Hz, longest pause {b['maxpause']:.2f}s -> {len(y)/SR:.2f}s")

if __name__ == '__main__':
    main(sys.argv[1])
