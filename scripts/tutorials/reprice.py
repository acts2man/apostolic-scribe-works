#!/usr/bin/env python3
"""Put freshly recorded screens under a finished video's own sound (2027-01-02, when credits became ten times larger).

  python3 reprice.py <finished.mp4> <finished.vtt> <out/recording folder> <first cue number> <out.mp4>

The recording must have been made with clips as long as the finished video's lines. Each recorded step is laid over the
same line of the finished video: shown at its own speed when it fits, sped up a little when it ran long, and its last
picture held when it ran short. Seconds outside the recorded lines keep the finished video's picture. The sound is
copied as it is, so the voice and the captions do not move. A blank white page between two screens is skipped.
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageStat
video, vtt, rec, first, out = sys.argv[1:6]; first = int(first)
sec = lambda x: sum(float(a) * 60 ** i for i, a in enumerate(reversed(x.split(':'))))
cues = [sec(a) for a, _ in re.findall(r'(\S+) --> (\S+)', open(vtt).read())]
probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True, check=True)
total = float(probe.stdout.strip()); FPS = 30; W, H = 1920, 1080
T = json.load(open(f'{rec}/timeline.json')); steps, frames = T['timeline'], T['frames']
old = cues[first - 1:first + len(steps) - 1]; whole = first == 1 and len(steps) == len(cues)
end = total - 3.8 if whole else cues[first + len(steps) - 1]   # 3.8 s: the end card
ends = old[1:] + [end]

def blank(f):
    st = ImageStat.Stat(Image.open(f'{rec}/frames/{f}').convert('L').resize((96, 54))); return st.stddev[0] < 3 and st.mean[0] > 200
names = []
for f in frames: names.append(names[-1] if names and blank(f['file']) else f['file'])

ff = lambda extra: subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', video, *extra, out], stdin=subprocess.PIPE)
enc = ff(['-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart'])
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-map', '0:v', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
cache = (None, None); n = k = 0; used = 0; tail = not whole
while True:
    raw = dec.stdout.read(W * H * 3)
    if len(raw) < W * H * 3: break
    t = n / FPS; n += 1; pic = raw
    i = next((j for j in range(len(old)) if old[j] <= t < ends[j]), None)
    if i is None and tail and t >= end and t < end + 1:
        # the finished video's next screen takes a moment to arrive; keep ours until it does
        px = raw[(540 * W + 1700) * 3]
        if px > 150: i = len(old) - 1
        else: tail = False
    if i is not None:
        a = steps[i]['start']; b = steps[i + 1]['start'] if i + 1 < len(steps) else T['end']
        rate = max(1.0, (b - a) / (ends[i] - old[i])); at = min(a + (t - old[i]) * rate, b - 0.02)
        while k + 1 < len(frames) and frames[k + 1]['t'] <= at: k += 1
        if cache[0] != names[k]: cache = (names[k], Image.open(f'{rec}/frames/{names[k]}').convert('RGB').resize((W, H)).tobytes())
        pic = cache[1]; used += 1
    enc.stdin.write(pic)
enc.stdin.close(); enc.wait(); dec.wait()
print(f'{out}: {n} frames, {used} new; ' + ', '.join(f'{i + first}:{((steps[i + 1]["start"] if i + 1 < len(steps) else T["end"]) - s["start"]) / (ends[i] - old[i]):.2f}x' for i, s in enumerate(steps)))
