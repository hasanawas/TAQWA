// Turns a recitation of the King Fahd Complex, one file for each ayah, into one file for each page of the
// mushaf. Runs on GitHub, see .github/workflows/recitation.yml.
//   node scripts/recitation.mjs link <page of the reciter>         the address of the recording by ayah
//   node scripts/recitation.mjs pages <folder with ayahs> <out>    001.m4a … 604.m4a, and times.json
// times.json holds, for each page, the moment at which each of its ayahs ends, in hundredths of a second.
// The Complex offers its recordings for free use in apps: https://qurancomplex.gov.sa/en/?p=3979
import { Buffer } from 'node:buffer';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const [, , task, from, to] = process.argv;
const RATE = 44_100;
const BYTES = 2; // one sample, one channel

if (task === 'link') {
  const html = await (await fetch(from)).text();
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/g)].map(([, href, inside]) => [new URL(href.replaceAll('&amp;', '&').replaceAll('&#038;', '&'), from).href, inside.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()]);
  const downloads = links.filter(([href, text]) => /\.(zip|rar|7z)\b/i.test(href) || /تحميل|download/i.test(text));
  console.error(downloads.map((l) => l.join('   ')).join('\n') || html.slice(0, 3000));
  const byAyah = downloads.find(([, text]) => /آيات|ayah|verse/i.test(text));
  if (!byAyah) throw new Error('No recording by ayah on this page');
  console.log(byAyah[0]);
} else if (task === 'pages') {
  const read = (file) => JSON.parse(fs.readFileSync(new URL(`../src/data/quran/${file}`, import.meta.url), 'utf8'));
  const counts = read('surahs.json').map((s) => s.count);
  const starts = read('pages.json');

  const sound = new Map();
  for (const file of fs.readdirSync(from, { recursive: true }).filter((f) => /\.(mp3|wav|m4a)$/i.test(f))) {
    const number = /(\d{3})[^\d]?(\d{3})\D*$/.exec(path.basename(file).replace(/\.\w+$/, ''));
    if (number) sound.set(`${+number[1]}:${+number[2]}`, path.join(from, file));
    else console.log('not an ayah:', file);
  }
  const all = counts.flatMap((n, s) => Array.from({ length: n }, (_, a) => ({ s: s + 1, a: a + 1 })));
  const missing = all.filter((x) => !sound.has(`${x.s}:${x.a}`));
  console.log(`${sound.size} files, ${missing.length} of ${all.length} ayahs missing`, missing.slice(0, 20));
  console.log('others:', [...sound.keys()].filter((k) => k.endsWith(':0') || +k.split(':')[1] > counts[+k.split(':')[0] - 1]).join(' '));
  if (missing.length) throw new Error('The recording is not complete');

  const pageOf = (x) => starts.findLastIndex(([s, a]) => s < x.s || (s === x.s && a <= x.a));
  const pages = starts.map((_, p) => all.filter((x) => pageOf(x) === p));
  const raw = async (file) => (await run('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { encoding: 'buffer', maxBuffer: 2 ** 30 })).stdout;
  fs.mkdirSync(to, { recursive: true });
  const times = [];
  const todo = pages.map((_, p) => p);
  const work = async () => {
    for (let p = todo.shift(); p !== undefined; p = todo.shift()) {
      const parts = [];
      const ends = [];
      let length = 0;
      for (const x of pages[p]) {
        // The basmalah before a surah, where the recording has a file of its own for it.
        const before = x.a === 1 && sound.get(`${x.s}:0`);
        for (const file of [before, sound.get(`${x.s}:${x.a}`)].filter(Boolean)) {
          const samples = await raw(file);
          if (samples.length < RATE * BYTES * 0.3) throw new Error(`${file} is almost empty`);
          parts.push(samples);
          length += samples.length;
        }
        ends.push(Math.round((length / BYTES / RATE) * 100));
      }
      times[p] = ends;
      const name = path.join(to, String(p + 1).padStart(3, '0'));
      fs.writeFileSync(`${name}.raw`, Buffer.concat(parts));
      await run('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-i', `${name}.raw`, '-c:a', 'aac', '-b:a', '56k', '-movflags', '+faststart', `${name}.m4a`]);
      fs.rmSync(`${name}.raw`);
    }
  };
  await Promise.all(Array.from({ length: os.availableParallelism() }, work));
  fs.writeFileSync(path.join(to, 'times.json'), JSON.stringify(times));
  const hours = times.reduce((sum, ends) => sum + ends.at(-1), 0) / 360_000;
  console.log(`${times.length} pages, ${hours.toFixed(1)} hours. First ayahs:`, times[0]);
} else throw new Error('Say link or pages');
