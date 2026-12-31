"""Joins the ayahs of each page of the mushaf into one recording: pages.py <voice> <archive> <out>

Needs ffmpeg, and unrar for a .rar file. Stops when an ayah is missing or when a page is not as long as the
app expects, because then the letters would light up at the wrong time.
"""
import gzip
import os
import subprocess
import sys
import tempfile
import zipfile
from concurrent.futures import ThreadPoolExecutor

from common import DATA, INSTEAD, files, name, target

voice, archive, out = sys.argv[1:4]
only = [int(x) for x in sys.argv[4:]] or range(1, 605)
RATE = 32000


def lengths(line):
    """How long a page is, from the packed times. See src/lib/recite.ts."""
    at, now, new = 0, 0, True
    while at < len(line):
        if line[at] in '" ':
            at += 1
            continue
        back = line[at] == '!'
        at += back
        n = ord(line[at]) - 35
        at += 1
        if n >= 80:
            n = (n - 79) * 80 + ord(line[at]) - 35
            at += 1
        now += 0 if back else n
    return now / 50


def main():
    os.makedirs(out, exist_ok=True)
    long = [lengths(x) for x in gzip.open(f'{DATA}voices/{voice}.page', 'rt', encoding='utf8').read().split('\n')]
    with tempfile.TemporaryDirectory() as folder:
        found = {}
        if archive.endswith('.rar'):
            subprocess.run(['unrar', 'x', '-idq', '-y', os.path.abspath(archive), folder + '/'], check=True, env={**os.environ, 'LC_ALL': 'C.UTF-8'})
            for d, _, names in os.walk(folder):
                for f in names:
                    if target(f'{d}/{f}'):
                        found[target(f'{d}/{f}')] = open(f'{d}/{f}', 'rb').read
        else:
            z = zipfile.ZipFile(archive)
            for i in z.infolist():
                k = target(i.filename)
                if k:
                    if k in found:
                        raise SystemExit(f'{i.filename}: this ayah was there already')
                    found[k] = lambda i=i: z.read(i)
        need = {INSTEAD.get((voice, *x), x) for p in range(1, 605) for x in files(p)}
        if need - set(found):
            raise SystemExit(f'missing: {sorted(need - set(found))[:20]}')
        for x in need if len(only) == 604 else {INSTEAD.get((voice, *x), x) for p in only for x in files(p)}:
            sound = found[x]()
            with open(f'{folder}/{name(*x)}', 'wb') as f:
                f.write(sound)

        def one(page):
            raw = b''.join(
                subprocess.run(['ffmpeg', '-v', 'error', '-threads', '1', '-i', f'{folder}/{name(*INSTEAD.get((voice, *x), x))}', '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
                for x in files(page))
            seconds = len(raw) / 2 / RATE
            if abs(seconds - long[page - 1]) > 0.1:
                raise SystemExit(f'page {page} is {seconds:.2f} s long, not {long[page - 1]:.2f}')
            to = f'{out}/{page:03d}.m4a'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-threads', '1', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '48k', '-map_metadata', '-1', '-movflags', '+faststart', to], input=raw, check=True)
            return seconds

        with ThreadPoolExecutor(os.cpu_count()) as pool:
            total = sum(pool.map(one, only))
    print(f'{voice}: {len(only)} pages, {total / 3600:.1f} hours, {sum(os.path.getsize(f"{out}/{f}") for f in os.listdir(out)) / 1e6:.0f} MB')


main()
