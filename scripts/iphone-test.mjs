// Opens the app and its pages on an iPhone simulator, and takes pictures of them.
//   node scripts/iphone-test.mjs <Taqwa.app> [folder for the pictures]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [app, out = 'iphone-pictures'] = process.argv.slice(2);
const ID = process.env.APP_ID ?? 'io.github.hasanawas.taqwa.test';
const colombo = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
fs.mkdirSync(out, { recursive: true });

const simctl = (minutes, ...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: minutes * 60_000 });
const run = (...args) => simctl(5, ...args);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (text) => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`);
const problems = [];
const check = (ok, text) => {
  say(`${ok ? 'ok     ' : 'PROBLEM'} ${text}`);
  if (!ok) problems.push(text);
};

const phones = Object.entries(JSON.parse(run('list', 'devices', 'available', '-j')).devices)
  .filter(([system]) => /iOS-\d/.test(system))
  .flatMap(([system, list]) => list.filter((d) => /^iPhone \d+$/.test(d.name)).map((d) => ({ ...d, system })))
  .sort((a, b) => a.system.localeCompare(b.system, 'en', { numeric: true }) || a.name.localeCompare(b.name, 'en', { numeric: true }));
const phone = phones.at(-1);
if (!phone) throw new Error('There is no iPhone simulator here.');
say(`${phone.name}, ${phone.system.split('.').at(-1)}`);

let pictures = 0;
const picture = (name) => run('io', phone.udid, 'screenshot', path.join(out, `${String(++pictures).padStart(2, '0')}-${name}.png`));
/** On a busy Mac the phone sometimes does not answer. Then asking again helps. */
const patiently = (...args) => {
  for (let i = 1; ; i++) {
    try {
      return run(...args);
    } catch (e) {
      if (i === 4 || e.code !== 'ETIMEDOUT') throw e;
      say(`the phone did not answer to “${args[0]}”, once more`);
    }
  }
};
const open = () => patiently('launch', phone.udid, ID);
const close = () => {
  try {
    run('terminate', phone.udid, ID);
  } catch {} // it was not running
};
/** Lets links open the app without the question "Open in Taqwa?", as Expo's own tools do it. */
const allowLinks = () => {
  const approved = path.join(os.homedir(), 'Library/Developer/CoreSimulator/Devices', phone.udid, 'data/Library/Preferences/com.apple.launchservices.schemeapproval.plist');
  fs.mkdirSync(path.dirname(approved), { recursive: true });
  const list = fs.existsSync(approved) ? JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', approved], { encoding: 'utf8' })) : {};
  list['com.apple.CoreSimulator.CoreSimulatorBridge-->taqwa'] = ID;
  fs.writeFileSync(approved, JSON.stringify(list));
  execFileSync('plutil', ['-convert', 'binary1', approved]);
};
const running = () => run('spawn', phone.udid, 'launchctl', 'list').includes(ID);

// The first start of a new phone moves its data over, which took more than five minutes once.
simctl(20, 'bootstatus', phone.udid, '-b');
say('the phone is on');
// It goes on tidying up for a while. Until then everything takes minutes.
for (const end = Date.now() + 8 * 60_000; os.loadavg()[0] > os.cpus().length * 1.5 && Date.now() < end; ) await wait(10_000);
say(`the Mac is ready, with a load of ${os.loadavg()[0].toFixed(1)} on ${os.cpus().length} processors`);
allowLinks();
patiently('install', phone.udid, app);
run('location', phone.udid, 'set', `${colombo.lat},${colombo.lon}`);
run('privacy', phone.udid, 'grant', 'location', ID);

open();
await wait(8000);
check(running(), 'the app opens');
picture('welcome');

// The rest is easier to reach as somebody who has been welcomed already.
close();
const store = path.join(run('get_app_container', phone.udid, ID, 'data').trim(), 'Library/Application Support', ID, 'RCTAsyncLocalStorage_V1');
fs.mkdirSync(store, { recursive: true });
const begin = (more) => fs.writeFileSync(path.join(store, 'manifest.json'), JSON.stringify({ 'taqwa.v1': JSON.stringify({ v: 1, welcomed: true, place: colombo, hadith: { opening: 'off' }, ...more }) }));
begin({ hadith: { opening: 'always' } });
open();
await wait(6000);
picture('greeting');
close();
begin();
open();
await wait(6000);
picture('today');

/** A picture as a few hundred dots, to see if the screen has changed. */
const dots = () => {
  const [png] = fs.readdirSync(out).filter((f) => f.startsWith(String(pictures).padStart(2, '0')));
  const small = path.join(os.tmpdir(), 'taqwa-dots.bmp');
  execFileSync('sips', ['-s', 'format', 'bmp', '-Z', '40', path.join(out, png), '--out', small], { stdio: 'ignore' });
  return fs.readFileSync(small).subarray(54);
};
let before = dots();
const visit = async (page, name) => {
  patiently('openurl', phone.udid, `taqwa://${page}`);
  await wait(page.startsWith('reader') ? 5000 : 3000);
  picture(name ?? page.replace(/\W+/g, '-'));
  const after = dots();
  const change = after.reduce((sum, x, i) => sum + Math.abs(x - (before[i] ?? 0)), 0) / after.length;
  before = after;
  check(running() && change > 2, `/${page} is open (the screen changed by ${change.toFixed(1)})`);
};
for (const page of ['quran', 'khatm', 'player', 'reader?s=1', 'reader?s=36', 'tasbih', 'duas', 'adhkar/morning', 'feeling', 'feeling/worried', 'more', 'qibla', 'calendar', 'log', 'fasting', 'ramadan', 'hadith', 'names', 'zakat', 'guide', 'guide/prayer', 'guide/walk?what=prayer', 'guide/umrah', 'guide/rounds?of=tawaf', 'memorise', 'words', 'kids', 'flight', 'times', 'reminders', 'coming', 'settings/look', 'settings/design', 'settings/language', 'settings/times', 'settings/data', 'about', 'privacy']) await visit(page);

// Other designs than the first ones.
for (const [name, design, pages] of [
  ['round', { sky: 'dial', mark: 'circle', tasbih: 'counter', bead: 'wood', qibla: 'rose', pattern: 'hexagons', more: 'icons' }, ['tasbih', 'qibla', 'more']],
  ['plain', { sky: 'plain', mark: 'star', tasbih: 'window', qibla: 'arrow', pattern: 'arches', more: 'list' }, ['tasbih', 'qibla', 'more']],
]) {
  close();
  begin({ design, tasbih: { current: 'subhanallah', count: 21 } });
  open();
  await wait(6000);
  picture(`${name}-today`);
  before = dots();
  for (const page of pages) await visit(page, `${name}-${page}`);
}

// The same in Arabic, from right to left.
close();
begin({ language: 'ar', names: { preset: 'arabic' }, quran: { language: 'tafsir', meaning: true } });
open();
await wait(6000);
picture('arabic-today');
before = dots();
for (const page of ['quran', 'player', 'reader?s=36', 'duas', 'hadith', 'guide/prayer', 'reminders', 'zakat']) await visit(page, `arabic-${page.replace(/\W+/g, '-')}`);

// The other style of the Quran, drawn like a printed mushaf.
close();
begin({ language: 'ar', names: { preset: 'arabic' }, quran: { language: 'tafsir', printed: true } });
open();
await wait(6000);
before = dots();
for (const page of ['reader?s=1', 'reader?s=2&a=20', 'reader?s=36']) await visit(page, `printed-${page.replace(/\W+/g, '-')}`);

run('ui', phone.udid, 'appearance', 'dark');
run('ui', phone.udid, 'content_size', 'accessibility-large');
await wait(2000);
for (const page of ['reminders', 'quran', 'reader?s=112', 'settings/today']) await visit(page, `dark-large-${page.replace(/\W+/g, '-')}`);

const log = run('spawn', phone.udid, 'log', 'show', '--style', 'compact', '--last', '15m', '--predicate', 'subsystem == "com.facebook.react.log" OR (processImagePath CONTAINS "Taqwa" AND messageType == fault)');
// An app without a signature has no key store, where push messages would keep their address. Taqwa sends none.
const bad = log.split('\n').filter((l) => /javascript.*(error|warn)|exception|fatal/i.test(l) && !l.includes('getRegistrationInfoAsync'));
check(!bad.length, `the log of the phone has ${bad.length} errors`);
if (bad.length) console.log(bad.slice(0, 40).join('\n').slice(0, 8000));

say(problems.length ? `${problems.length} problems:\n- ${problems.join('\n- ')}` : 'Everything works.');
process.exit(problems.length ? 1 : 0);
