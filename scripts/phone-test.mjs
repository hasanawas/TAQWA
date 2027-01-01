// Uses the app on an Android phone or emulator the way a person would, and checks that reminders ring.
//   node scripts/phone-test.mjs <app.apk> [folder for the pictures]
// It needs adb and a phone that may be emptied: the app is installed fresh and the clock is moved.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defaultCalc, PRAYERS, TIMES, timesFor } from '../src/lib/prayer.ts';
import { addDays, clockAt, clockText } from '../src/lib/time.ts';

const [apk, out = 'phone-pictures'] = process.argv.slice(2);
const ID = process.env.APP_ID ?? 'io.github.hasanawas.taqwa.test';
const colombo = { name: 'Colombo', country: 'LK', lat: 6.927, lon: 79.861, tz: 'Asia/Colombo' };
fs.mkdirSync(out, { recursive: true });

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 120_000 });
const phone = (command) => adb('shell', command).trim();
const maybe = (command) => {
  try {
    return phone(command);
  } catch {
    return '';
  }
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (text) => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`);

const problems = [];
const check = (ok, text) => {
  say(`${ok ? 'ok     ' : 'PROBLEM'} ${text}`);
  if (!ok) problems.push(text);
  return ok;
};

let pictures = 0;
function picture(name) {
  const file = path.join(out, `${String(++pictures).padStart(2, '0')}-${name}.png`);
  fs.writeFileSync(file, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 27, timeout: 60_000 }));
}

/** Whether a color covers a good part of a line down the screen, for a page the robot cannot read. */
function seen([red, green, blue], across) {
  const raw = execFileSync('adb', ['exec-out', 'screencap'], { maxBuffer: 1 << 27, timeout: 60_000 });
  const [w, h] = [raw.readUInt32LE(0), raw.readUInt32LE(4)];
  const begin = raw.length - w * h * 4;
  let same = 0;
  for (let y = 0; y < h; y++) {
    const i = begin + (y * w + Math.round(w * across)) * 4;
    if (Math.abs(raw[i] - red) + Math.abs(raw[i + 1] - green) + Math.abs(raw[i + 2] - blue) < 24) same++;
  }
  return same > h * 0.03;
}

/** Everything the screen says, with its place. */
function screen() {
  const xml = phone('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml 2>/dev/null || true');
  const text = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  return [...xml.matchAll(/<node [^>]*>/g)].map(([node]) => {
    const of = (key) => text(new RegExp(` ${key}="([^"]*)"`).exec(node)?.[1] ?? '');
    const [x1, y1, x2, y2] = (of('bounds').match(/\d+/g) ?? [0, 0, 0, 0]).map(Number);
    return { text: of('text'), label: of('content-desc'), id: of('resource-id').split('/')[1] ?? '', x: (x1 + x2) / 2, y: (y1 + y2) / 2, top: y1, bottom: y2, area: (x2 - x1) * (y2 - y1), type: of('class') };
  });
}
const fits = (n, what) => (what instanceof RegExp ? what.test(n.text) || what.test(n.label) : n.text === what || n.label === what);
const touch = (n) => phone(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`);
/** Waits until the screen shows something. */
async function find(what, seconds = 20) {
  for (const end = Date.now() + seconds * 1000; ; await wait(700)) {
    const all = screen().filter((n) => n.area > 0);
    const found = all.filter((n) => fits(n, what)).sort((a, b) => a.area - b.area)[0];
    if (found) return found;
    // An emulator is slow at first, and then Android offers to close its home screen.
    const stuck = all.find((n) => /isn.t responding|keeps stopping|has stopped/.test(n.text));
    if (stuck) {
      if (/taqwa/i.test(stuck.text)) check(false, stuck.text);
      else say(stuck.text);
      const button = all.find((n) => /^(Close app|OK)$/.test(n.text));
      if (button) touch(button);
    }
    if (Date.now() > end) return null;
  }
}
async function tap(what, seconds) {
  const n = await find(what, seconds);
  if (!check(!!n, `"${what}" is on the screen`)) {
    picture('what-was-there-instead');
    return false;
  }
  touch(n);
  await wait(900);
  return true;
}
/** Scrolls until something can be pressed. At the very bottom the bar of the phone would take the press. */
async function scrollTo(what, times = 8) {
  const height = high();
  for (let i = 0; i < times; i++) {
    const n = screen().find((x) => x.area > 0 && fits(x, what));
    if (n && n.y < height * 0.88) return;
    phone('input swipe 500 1600 500 1000 400');
    await wait(900);
  }
}
const high = () => Number(/\d+x(\d+)/.exec(phone('wm size'))?.[1] ?? 2400);
/** Where the keyboard begins on the screen. */
function keyboardTop() {
  return Number(/touchable region=SkRegion\(\(0,(\d+),/.exec(maybe('dumpsys window InputMethod'))?.[1] ?? 0) || Math.round(high() * 0.68);
}
/** Touches a field, types, and checks that the field holds the words and that all of it is seen above the keyboard. */
async function type(words, field, name) {
  if (!check(!!field, `${name} can be typed in`)) return;
  touch(field);
  await wait(1500);
  phone(`input text ${words}`);
  await wait(1200);
  picture(`typing-${name.replace(/\W+/g, '-')}`);
  const now = screen().filter((n) => n.type.endsWith('EditText') && n.area > 0).find((n) => n.text === words);
  check(!!now, `${name} holds “${words}”`);
  const top = keyboardTop();
  if (now) check(now.bottom < top && now.bottom - now.top > (field.bottom - field.top) * 0.97, `all of ${name} is seen above the keyboard: ${now.top} to ${now.bottom} of ${top}`);
}
/** The fields that can be touched now. The lowest part of the screen belongs to the phone. */
const fields = () => screen().filter((n) => n.type.endsWith('EditText') && n.area > 0 && n.y < high() * 0.9);
const back = async (times = 1) => {
  for (let i = 0; i < times; i++) {
    phone('input keyevent KEYCODE_BACK');
    await wait(900);
  }
};
const open = async (page, ms = 2500) => {
  phone(`am start -W -a android.intent.action.VIEW -d 'taqwa://${page}' ${ID}`);
  await wait(ms);
};
const start = () => phone(`monkey -p ${ID} -c android.intent.category.LAUNCHER 1`);
const APP = ID.replaceAll('.', '\\.');
/** The reminders the phone itself holds: all of them, and those it will ring on the exact minute. */
function alarms() {
  const all = [...maybe('dumpsys alarm').matchAll(new RegExp(`RTC_WAKEUP #\\d+: Alarm\\{[^}]*${APP}\\}([\\s\\S]*?)(?=\\w+ #\\d+: Alarm\\{|\\n\\s*\\n|$)`, 'g'))].map(([, x]) => x);
  return { all: all.length, exact: all.filter((x) => /window=0\b/.test(x)).length };
}
/** The notifications on the phone now. Taqwa names them "time|reminder|…". */
const shown = () =>
  [...phone('dumpsys notification --noredact').matchAll(new RegExp(`NotificationRecord\\(\\w+: pkg=${APP} [^\\n]*? tag=(\\S+)[\\s\\S]*?(?=NotificationRecord\\(|$)`, 'g'))].map(([x, tag]) => ({ tag, title: /android\.title=(?:String \()?(.*?)\)?\n/.exec(x)?.[1] ?? '?' }));
const titles = () => shown().map((n) => n.title).join(' | ');
const setClock = (ms) => phone(`cmd alarm set-time ${Math.floor(ms)}`);
const phoneNow = () => +phone('date +%s') * 1000;
const inFront = () => phone('dumpsys activity activities').split('\n').some((l) => /ResumedActivity/.test(l) && l.includes(ID));

/** The pages of the home screen, one after the other. */
async function homeScreen(name, look = () => {}) {
  phone('input keyevent KEYCODE_HOME');
  for (let i = 0; i < 3; i++) {
    await wait(2500);
    picture(`${name}-${i + 1}`);
    look();
    phone('input swipe 900 1300 100 1300 200');
  }
}
/** Finds both widgets on the home screen, and checks that they name the next prayer and its time. */
async function lookAtWidgets(name) {
  const now = phoneNow();
  const day = clockAt(now, colombo.tz);
  const [next, at] = [day, addDays(day, 1)].flatMap((d) => Object.entries(timesFor(colombo, d, defaultCalc))).filter(([k, ms]) => TIMES.includes(k) && ms > now).sort((a, b) => a[1] - b[1])[0];
  let seen = [];
  await homeScreen(name, () => {
    const all = screen();
    const said = (id) => all.filter((n) => n.id === id && n.area > 0).map((n) => n.text);
    const clocks = said('clock');
    const page = said('name').map((what, i) => `${what} ${clocks[i]}`);
    if (page.length > seen.length) seen = page;
  });
  const right = `${next} ${clockText(at, colombo.tz, true)[0]}`;
  check(seen.length === 2 && seen.every((x) => x.toLowerCase().replace("jumu'ah", 'dhuhr') === right), `the widgets say: ${seen.join(', ')}. The next time is ${right}`);
}

async function run() {
  // Being root moves the clock. A phone that has just started may drop the line for a moment.
  for (let i = 0; ; i++) {
    try {
      adb('wait-for-device');
      adb('root');
      break;
    } catch (e) {
      if (i > 4) throw e;
      await wait(5000);
    }
  }
  await wait(2000);
  adb('wait-for-device');
  phone('settings put global auto_time 0');
  phone('cmd alarm set-timezone Asia/Colombo');
  phone('settings put system time_12_24 24');
  // No messages about other apps in front of Taqwa. Android reads this again when the look of the phone changes.
  phone('settings put global hide_error_dialogs 1');
  phone('cmd uimode night yes');
  await wait(3000);
  phone('cmd uimode night no');
  phone('input keyevent KEYCODE_HOME');
  await wait(15_000);
  adb('install', '-r', apk);
  phone('logcat -c');

  say('--- the first time the app is opened');
  const began = Date.now();
  start();
  check(!!(await find('Bismillah, begin', 60)), `the welcome page is there after ${((Date.now() - began) / 1000).toFixed(1)} s`);
  picture('welcome');
  await tap('Bismillah, begin');
  await tap('Use my location');
  await tap(/^(While using the app|Only this time)$/i);
  await wait(2500);
  picture('looking-for-the-place');
  let found = null;
  for (let i = 0; i < 18 && !found; i++) {
    adb('emu', 'geo', 'fix', String(colombo.lon), String(colombo.lat));
    found = await find('Do these times look right?', 2);
  }
  if (!found) {
    say('GPS gave nothing, so the town is typed');
    picture('place-not-found');
    await tap(/search for your town/i);
    phone('input text colombo');
    await tap('Sri Lanka');
  }
  check(!!(await find('Do these times look right?', 10)), 'the place is found');
  picture('times');
  const day = clockAt(phoneNow(), colombo.tz);
  const today = timesFor(colombo, day, defaultCalc);
  const words = screen().map((n) => `${n.text} ${n.label}`).join('\n');
  for (const p of PRAYERS) check(words.includes(clockText(today[p], colombo.tz, true)[0]), `${p} at ${clockText(today[p], colombo.tz, true)[0]}`);
  await tap('They look right');
  picture('how-many-reminders');
  await tap('Open Taqwa');
  await tap(/^Allow$/i);
  check(!!(await find('Ring on the exact minute?')), 'exact times are asked for');
  picture('exact-times');
  await tap('Allow exact times');
  await tap(/setting alarms and reminders/i);
  picture('the-page-of-the-phone');
  phone('input keyevent KEYCODE_BACK');
  await wait(9000);
  picture('today');
  check(inFront(), 'the app is open');
  const planned = alarms();
  check(planned.all >= 100, `${planned.all} reminders are planned on the phone`);
  check(planned.exact === planned.all, `${planned.exact} of them on the exact minute`);

  // The hadith that greets people would stand in front of the pages. It is tried at the end.
  await open('settings/today');
  await scrollTo('Never');
  await tap('Never');

  say('--- a reminder that is tried');
  await open('reminder/fajr');
  picture('reminder');
  await scrollTo('Try it now');
  await tap('Try it now');
  await wait(2500);
  check(shown().length === 1, `it is shown at once: ${titles()}`);

  say('--- a sound of your own');
  await tap(/^A sound of your own/);
  await tap('Choose the sound');
  await wait(2500);
  picture('the-sound-page-of-the-phone');
  check(!inFront() && !!(await find('Sound', 5)), 'the phone offers to pick a sound');
  phone('input keyevent KEYCODE_BACK');
  await wait(1500);
  await tap(/^Your phone's sound/);

  say('--- the widget');
  for (const what of ['A small window', 'The five prayers']) {
    await open('settings/widget', 3500);
    if (what === 'A small window') picture('widget-settings');
    await scrollTo(`Add: ${what}`);
    await tap(`Add: ${what}`);
    await wait(2500);
    picture('the-question-of-the-phone');
    await tap(/^add (to home screen|automatically)$/i);
    await wait(2500);
  }
  await homeScreen('counting-down');
  // Two clocks that count down never let the screen stand still, and then the phone does not say what is on it.
  await open('settings/widget', 3500);
  await tap('Time of the prayer');
  await wait(1500);
  await lookAtWidgets('home-screen');

  say('--- a real prayer time');
  phone('input keyevent KEYCODE_HOME');
  await wait(2000);
  maybe(`kill -9 $(pidof ${ID})`);
  await wait(1000);
  check(!maybe(`pidof ${ID}`), 'the app is closed');
  const now = phoneNow();
  const next = PRAYERS.map((p) => ({ p, at: today[p] })).find((x) => x.at > now + 60_000) ?? { p: 'fajr', at: timesFor(colombo, clockAt(now + 24 * 3600_000, colombo.tz), defaultCalc).fajr };
  setClock(next.at - 20_000);
  say(`the clock now says ${phone('date')}, ${next.p} is 20 seconds away`);
  let rang = 0;
  for (let i = 0; i < 60 && !rang; i++) {
    await wait(1000);
    if (shown().some((n) => n.tag.startsWith(`${next.at}|${next.p}|`))) rang = phoneNow();
  }
  check(!!rang, `${next.p} rang: ${titles()}`);
  if (rang) check(Math.abs(rang - next.at) < 8000, `${Math.round((rang - next.at) / 1000)} seconds after its time`);
  phone('cmd statusbar expand-notifications');
  await wait(2500);
  picture('notification');
  const note = await find(new RegExp(`^${next.p}`, 'i'), 6);
  if (check(!!note, 'the notification can be read')) {
    touch(note);
    await wait(4000);
    picture('opened-from-the-notification');
    check(inFront(), 'tapping it opens the app');
  } else phone('cmd statusbar collapse');

  await lookAtWidgets('home-screen-later');

  say('--- exact times taken back in the settings of the phone');
  phone(`appops set --uid ${ID} SCHEDULE_EXACT_ALARM deny`);
  await wait(3000);
  check(alarms().exact === 0, 'the phone drops the exact reminders');
  await open('reminders', 9000);
  picture('exact-times-missing');
  const loose = alarms();
  check(loose.all >= 100 && !loose.exact, `the app plans ${loose.all} reminders again, without exact times`);
  phone(`appops set --uid ${ID} SCHEDULE_EXACT_ALARM allow`);
  await open('', 9000);
  const tight = alarms();
  check(tight.all >= 100 && tight.exact === tight.all, `allowed again: ${tight.exact} of ${tight.all} on the exact minute`);

  say('--- every page');
  const pages = ['', 'quran', 'reader?s=1', 'reader?s=36', 'tasbih', 'duas', 'adhkar/morning', 'more', 'qibla', 'calendar', 'log', 'fasting', 'ramadan', 'hadith', 'names', 'zakat', 'memorise', 'memorise/choose', 'memorise/surah?s=1', 'memorise/learn?s=112&a=1', 'words', 'guide', 'guide/prayer', 'guide/walk?what=prayer', 'guide/umrah', 'guide/rounds?of=tawaf', 'feeling', 'feeling/worried', 'flight', 'kids', 'times', 'reminders', 'coming', 'settings/look', 'settings/language', 'settings/times', 'settings/data', 'about', 'privacy'];
  for (const page of pages) {
    await open(page, page.startsWith('reader') ? 4500 : 2200);
    picture(page.replace(/\W+/g, '-') || 'first-page');
    check(inFront(), `/${page} is open`);
    if (page === 'reader?s=1') check(!!(await find(/In the name of Allah/, 8)), 'the Quran and its translation are read from the app');
  }

  say('--- learning by heart');
  await open('memorise/learn?s=112&a=1', 3500);
  await tap(/^Now hide some words$/);
  await tap(/^Go on$/);
  await tap(/^Go on$/);
  await wait(1500);
  picture('hidden-words');
  check(!!(await find(/^Hidden word/, 8)), 'the words are hidden, and can be asked for');
  await tap(/^I said it without looking$/);
  check(!!(await find(/asked for it tomorrow/, 8)), 'an ayah is learned and comes back');
  await open('words', 3000);
  await tap(/^I know this word now$/);
  await open('reader?s=2&a=255', 4500);
  picture('known-words');

  say('--- designs to choose from, and any number to count to');
  await open('settings/design', 3500);
  picture('designs');
  for (const design of ['Day circle', 'Hand counter', 'Wood', 'Compass rose', 'Hexagons']) {
    await scrollTo(design);
    await tap(design);
  }
  picture('designs-chosen');
  for (const page of ['', 'qibla']) {
    await open(page, 3500);
    picture(`other-design-${page || 'first-page'}`);
  }
  await open('tasbih', 3500);
  await tap('How many in a round');
  await type('7', fields()[0], 'another number');
  // The first step back closes the keyboard, the second one the panel.
  await back(2);
  check(!!(await find('of 7', 5)), 'the tasbih counts to the number that was typed');
  picture('tasbih-hand-counter');
  await open('settings/design', 3500);
  await scrollTo('Put everything back', 16);
  await tap('Put everything back');

  say('--- typing');
  await open('duas', 3500);
  await type('rain', fields()[0], 'the search of the duas');
  check(!!(await find('Asking for rain', 5)), 'duas are found while typing');
  await open('more', 2500);
  await open('duas', 2500);
  await tap('Add your own dua');
  await type('abc', fields().at(-1), 'the last field of an own dua');
  await back(2);
  await open('zakat', 3500);
  await type('5', fields().at(-1), 'the last field on the page of zakat');
  await back(1);

  say('--- dark, and with large text');
  phone('cmd uimode night yes');
  phone('settings put system font_scale 1.3');
  for (const page of ['', 'quran', 'settings/today']) {
    await open(page, 3500);
    picture(`dark-large-${page.replace(/\W+/g, '-') || 'first-page'}`);
  }
  phone('settings put system font_scale 1.0');
  phone('cmd uimode night no');
  // Android starts the page of the app anew after such a change, and a link that comes too early is lost.
  await wait(5000);
  await open('', 5000);

  say('--- the Quran like a printed mushaf');
  // Two ayahs on one line: the first one has to be on the right, where it is drawn.
  const inPlace = async () => {
    const one = await find(/ 36:1\. /, 15);
    const two = await find(/ 36:2\. /, 5);
    check(!!one && !!two && one.x > two.x && Math.abs(one.y - two.y) < 40, `the ayahs can be touched where they are drawn: ${one?.x} and ${two?.x}`);
    return two;
  };
  await open('quran', 3500);
  await tap(/^Reading options$/);
  await tap(/^Printed mushaf$/);
  picture('page-style');
  for (const page of ['reader?s=1', 'reader?s=2&a=20', 'reader?s=112', 'reader?s=36']) {
    await open(page, 4500);
    picture(`printed-${page.replace(/\W+/g, '-')}`);
  }
  const wise = await inPlace();
  if (wise) {
    touch(wise);
    check(!!(await find(/By the wise/, 10)), 'a tap on an ayah shows its meaning');
    picture('printed-ayah');
    phone('input keyevent KEYCODE_BACK');
    await wait(1200);
  }

  say('--- the daily reading');
  await open('khatm', 3500);
  picture('daily-reading-goals');
  await tap(/^Within 30 days/);
  await tap(/^Begin$/);
  check(!!(await find(/^0 of 21 pages today$/, 8)), 'a goal gives the pages for today');
  await tap(/^Read now$/);
  await wait(4500);
  await scrollTo('Next page');
  await tap(/^Next page$/);
  await wait(1500);
  phone('input keyevent KEYCODE_BACK');
  check(!!(await find(/^1 of 21 pages today$/, 8)), 'a page that was read counts');
  picture('daily-reading');

  say('--- what can be chosen about the look of the Quran pages');
  await open('player', 3500);
  picture('player-with-a-picture');
  for (const look of ['Star shape', 'Words']) {
    await tap(/^Look of the player$/);
    await tap(new RegExp(`^${look}$`));
    phone('input keyevent KEYCODE_BACK');
    await wait(1200);
    picture(`player-${look.toLowerCase().replace(' ', '-')}`);
  }
  await open('quran', 3500);
  await tap(/^Reading options$/);
  await tap(/^Simple text$/);
  phone('input keyevent KEYCODE_BACK');
  await wait(1200);
  await open('reader?s=18', 4500);
  for (const heading of ['Frame', 'Window with a picture']) {
    await tap(/^Text and language$/);
    await scrollTo(heading);
    await tap(new RegExp(`^${heading}$`));
    phone('input keyevent KEYCODE_BACK');
    await wait(1500);
    picture(`heading-${heading.toLowerCase().split(' ')[0]}`);
  }
  for (const paper of ['Cream', 'Like the app']) {
    await tap(/^Text and language$/);
    await scrollTo(paper);
    await tap(new RegExp(`^${paper}$`));
    phone('input keyevent KEYCODE_BACK');
    await wait(1500);
    if (paper === 'Cream') picture('paper-cream');
  }
  await open('quran', 3500);
  await tap(/^Listen$/);
  await wait(1500);
  picture('quran-to-listen');
  await tap(/^Read$/);
  await tap(/^Reading options$/);
  await tap(/^Printed mushaf$/);

  say('--- listening');
  // The recordings come from the internet, and are not there yet when a voice is new. The robot cannot read the page while
  // letters light up on it, so it looks at the bar in another tab.
  await open('reader?s=36', 3500);
  await tap(/^Listen to this page$/);
  await wait(12000);
  picture('listening');
  await open('quran', 3500);
  check(!!(await find(/ is recited\. Open the player/, 10)), 'the recitation goes on in another tab');
  picture('listening-tab');
  await tap(/ is recited\. Open the player/);
  await wait(2500);
  picture('player'); // its clock moves, so the robot cannot read it
  phone('input keyevent KEYCODE_BACK');
  await wait(1500);
  if (await find(/It could not be loaded/, 2)) say('the recording is not online yet, or this phone has no internet');
  await tap(/^Stop listening$/);

  say('--- in Arabic');
  await open('settings/language', 3500);
  await tap(/^العربية$/);
  check(!!(await find(/^اللغة$/, 20)), 'the app speaks Arabic');
  for (const page of ['', 'quran', 'khatm', 'reader?s=36', 'duas', 'hadith', 'guide/prayer', 'reminders', 'memorise/learn?s=2&a=255', 'memorise/surah?s=1', 'words']) {
    await open(page, 3500);
    picture(`arabic-${page.replace(/\W+/g, '-') || 'first-page'}`);
    check(inFront(), `/${page} is open in Arabic`);
  }
  await open('reader?s=36', 3500);
  await inPlace();
  await open('quran', 3500);
  await tap(/^خيارات القراءة$/);
  await tap(/^نص بسيط$/);
  await open('reader?s=36', 3500);
  picture('arabic-simple-text');
  await open('settings/language', 3500);
  await tap(/^English$/);
  check(!!(await find(/^Language$/, 20)), 'and English again');

  say('--- after the phone was switched off and on');
  adb('reboot');
  await wait(15_000);
  adb('wait-for-device');
  for (let i = 0; i < 90 && maybe('getprop sys.boot_completed') !== '1'; i++) await wait(2000);
  let again = alarms();
  for (let i = 0; i < 30 && again.all < 100; i++) {
    await wait(2000);
    again = alarms();
  }
  check(again.all >= 100 && again.exact === again.all, `${again.all} reminders are still planned, without opening the app`);

  say('--- a hadith when the app opens');
  await open('settings/today', 6000);
  check(!(await find('Continue', 2)), 'a link opens its page without a hadith in front of it');
  await scrollTo('Every time');
  await tap('Every time');
  await wait(1500);
  phone(`am force-stop ${ID}`);
  start();
  // Under the hadith the time to the next prayer counts down, so the robot looks for the gold button instead of reading.
  const button = () => seen([0xd6, 0xb5, 0x6d], 0.2);
  for (let i = 0; i < 15 && !button(); i++) await wait(2000);
  check(button(), 'a hadith greets the person who opens the app');
  picture('greeting');
  phone('input keyevent KEYCODE_BACK');
  await wait(1500);
  check(inFront() && !button(), 'the back button of the phone closes the hadith, not the app');
  picture('after-the-greeting');

  const log = phone('logcat -d -v brief AndroidRuntime:E ReactNativeJS:W *:S');
  const bad = log.split('\n').filter((l) => /FATAL|ReactNativeJS/.test(l) && !/new NativeEventEmitter/.test(l));
  check(!bad.length, `the log of the phone has ${bad.length} errors`);
  if (bad.length) console.log(log.slice(0, 6000));
}

try {
  await run();
} catch (e) {
  check(false, String(e).slice(0, 600));
  try {
    picture('where-it-stopped');
    console.log(phone('logcat -d -v brief AndroidRuntime:E ReactNativeJS:V *:S').slice(-6000));
  } catch {}
}
say(problems.length ? `${problems.length} problems:\n- ${problems.join('\n- ')}` : 'Everything works.');
process.exit(problems.length ? 1 : 0);
