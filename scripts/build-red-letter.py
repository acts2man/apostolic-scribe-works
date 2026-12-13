"""Builds src/data/redLetter.json — the words of Jesus in the KJV — for the Bible Reader.

Source: eng-kjv.osis.xml from https://github.com/seven1m/open-bibles (public domain), the
same file bible-api.com serves the Reader's KJV from. It marks Jesus' words with
<q who="Jesus">, restarted at every verse. Run from the repo root:

    curl -sSLO https://raw.githubusercontent.com/seven1m/open-bibles/master/eng-kjv.osis.xml
    python3 scripts/build-red-letter.py eng-kjv.osis.xml

The word split and checksum must stay identical to src/lib/redLetter.ts.
"""
import re, json, html, sys
src = open(sys.argv[1] if len(sys.argv) > 1 else 'eng-kjv.osis.xml', encoding='utf-8').read()
books = {}  # OSIS abbr -> app name
for m in re.finditer(r'\{ name: "([^"]+)", chapters: \d+, testament: "(?:OT|NT)", abbr: "([^"]+)" \}', open('src/services/bibleApi.ts').read()):
    books[m.group(2)] = m.group(1)
WORD = re.compile(r"[a-z]+(?:['’][a-z]+)*")
def words(t):
    return [w.replace("'", "").replace("’", "") for w in WORD.findall(t.lower())]
def checksum(ws):
    return sum(ord(c) * (i % 7 + 1) for i, w in enumerate(ws) for c in w) % 99991
out = {}; cur = None; red = False; note = 0; parts = []; unknown = set(); nverses = 0
for tok in re.finditer(r'<[^>]+>|[^<]+', src):
    t = tok.group(0)
    if t.startswith('<'):
        if t.startswith('<note'):
            if not t.endswith('/>'): note += 1
        elif t.startswith('</note'): note -= 1
        elif t.startswith('<verse') and 'sID=' in t:
            cur = re.search(r'osisID="([^"]+)"', t).group(1); parts = []; red = False
        elif t.startswith('<verse') and 'eID=' in t:
            if cur and any(r for _, r in parts):
                flags = []
                for txt, r in parts: flags += [r] * len(words(txt))
                ws = [w for txt, _ in parts for w in words(txt)]
                b, c, v = cur.split('.')
                if b not in books: unknown.add(b); cur = None; continue
                ranges = []; i = 0
                while i < len(flags):
                    if flags[i]:
                        j = i
                        while j < len(flags) and flags[j]: j += 1
                        ranges += [i, j]; i = j
                    else: i += 1
                out.setdefault(books[b], {}).setdefault(c, {})[v] = [len(ws), checksum(ws)] + ranges
                nverses += 1
            cur = None
        elif t.startswith('<q') and 'who="Jesus"' in t: red = True
        elif t.startswith('<q') and 'eID=' in t: red = False
    elif cur and not note:
        parts.append((html.unescape(t), red))
print('verses', nverses, 'unknown', unknown, {b: sum(len(c) for c in ch.values()) for b, ch in out.items()})
s = json.dumps(out, separators=(',', ':'))
open('src/data/redLetter.json', 'w').write(s)
print(len(s) // 1024, 'KB')
