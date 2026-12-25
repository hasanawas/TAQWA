// Opens the app and its pages on an iPhone simulator, and takes pictures of them.
//   node scripts/iphone-test.mjs <Taqwa.app> [folder for the pictures]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [app, out = 'iphone-pictures'] = process.argv.slice(2);
const ID = process.env.APP_ID ?? 'io.github.hasanawas.taqwa.test';
const colombo = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
fs.mkdirSync(out, { recursive: true });

const run = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 300_000 });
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
const open = () => run('launch', phone.udid, ID);
const close = () => {
  try {
    run('terminate', phone.udid, ID);
  } catch {} // it was not running
};
const running = () => run('spawn', phone.udid, 'launchctl', 'list').includes(ID);

run('bootstatus', phone.udid, '-b');
run('install', phone.udid, app);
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
fs.writeFileSync(path.join(store, 'manifest.json'), JSON.stringify({ 'taqwa.v1': JSON.stringify({ v: 1, welcomed: true, place: colombo }) }));
open();
await wait(6000);
picture('today');

const visit = async (page, name) => {
  run('openurl', phone.udid, `taqwa://${page}`);
  await wait(page.startsWith('reader') ? 5000 : 3000);
  picture(name ?? page.replace(/\W+/g, '-'));
  check(running(), `/${page} is open`);
};
for (const page of ['quran', 'reader?s=1', 'reader?s=36', 'tasbih', 'duas', 'adhkar/morning', 'more', 'qibla', 'calendar', 'log', 'fasting', 'hadith', 'names', 'zakat', 'guide', 'guide/prayer', 'guide/walk?what=prayer', 'guide/umrah', 'guide/rounds?of=tawaf', 'times', 'reminders', 'coming', 'settings/look', 'settings/times', 'settings/data', 'about', 'privacy']) await visit(page);

run('ui', phone.udid, 'appearance', 'dark');
run('ui', phone.udid, 'content_size', 'accessibility-large');
await wait(2000);
for (const page of ['reminders', 'quran', 'settings/today']) await visit(page, `dark-large-${page.replace(/\W+/g, '-')}`);

const log = run('spawn', phone.udid, 'log', 'show', '--style', 'compact', '--last', '15m', '--predicate', 'subsystem == "com.facebook.react.log" OR (processImagePath CONTAINS "Taqwa" AND messageType == fault)');
const bad = log.split('\n').filter((l) => /javascript.*(error|warn)|exception|fatal/i.test(l));
check(!bad.length, `the log of the phone has ${bad.length} errors`);
if (bad.length) console.log(bad.slice(0, 40).join('\n').slice(0, 8000));

say(problems.length ? `${problems.length} problems:\n- ${problems.join('\n- ')}` : 'Everything works.');
process.exit(problems.length ? 1 : 0);
