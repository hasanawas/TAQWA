"""What the scripts for the recitations share: the places of files, and the order of the ayahs."""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '../../src/data/')
VOICES = json.load(open(os.path.join(HERE, 'voices.json')))

read = lambda name: json.load(open(DATA + 'quran/' + name, encoding='utf8'))
STARTS = [tuple(x) for x in read('pages.json')]
ORDER = [(s + 1, a) for s, x in enumerate(read('surahs.json')) for a in range(1, x['count'] + 1)]
PLACE = {x: i for i, x in enumerate(ORDER)}
name = lambda s, a: f'{s:03d}{a:03d}.mp3'  # ayah 000 is the basmalah before a surah


def ayahs(page):
    return ORDER[PLACE[STARTS[page - 1]]:PLACE[STARTS[page]] if page < 604 else len(ORDER)]


def files(page):
    """The recordings that make up a page, in order. Al-Fatihah has the basmalah as its first ayah, At-Tawbah has none."""
    return [y for s, a in ayahs(page) for y in ([(s, 0)] if a == 1 and s not in (1, 9) else []) + [(s, a)]]


FILE = re.compile(r'(\d{3})(C00|\d{3})-A?\d+\.mp3$')


def target(path):
    """The surah and ayah that a file of the archive holds, or None. A few files carry the number of another one."""
    m = FILE.search(path)
    if not m:
        return None
    s, a = int(m[1]), 0 if m[2] == 'C00' else int(m[2])
    folder = re.match(r'(\d{3}) ', path.replace('\\', '/').split('/')[-2] if '/' in path else '')
    if folder and int(folder[1]) != s:  # Al-Muhanna 110 is named 109, Ayyoub 42 has the basmalah of 41
        s = int(folder[1])
    if path.endswith('028001-A03.mp3') and 'ayat-12-1-2020' in path:  # Al-Muaiqly: the basmalah, named as an ayah
        a = 0
    return s, a


# Al-Muhanna: the file of 42:1 holds 42:2. The same words "Ha Mim" are taken from 43:1.
INSTEAD = {('muhanna', 42, 1): (43, 1)}
