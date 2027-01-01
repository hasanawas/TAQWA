import type { IconName } from '../components/Icon';
import { t } from '../i18n';
import { placeName } from '../lib/cities.ts';
import { roundOf, type SetId } from '../lib/duas.ts';
import { guideById, stepsOfGuide } from '../lib/guide.ts';
import { fromHijri, HIJRI_MONTHS, isRamadan, isWhiteDay, noFasting, toHijri } from '../lib/hijri.ts';
import { distanceKm, KAABA } from '../lib/prayer.ts';
import { addDays, daysBetween, HOUR, inWords, MIN, weekday } from '../lib/time.ts';
import { FRIDAY, type Now } from './clock';
import { nextFlight, tripOfFlight } from './flight';
import { hijriAdjust, isRest, type State } from './store';

export type Idea = { id: string; icon: IconName; title: string; text: string; opens: string };

/** What fits this hour of this day, most fitting first. */
export function rightNow(now: Now, s: State): Idea[] {
  const { ms, today, yesterday, tomorrow, day } = now;
  const out: Idea[] = [];
  const said = (set: SetId) => s.duas.progress[set]?.date === roundOf(set, now).key && s.duas.progress[set].done;
  const friday = weekday(day) === FRIDAY;
  const between = (a: number, b: number) => ms >= a && ms < b;
  const lastThird = ms < today.fajr ? yesterday.lastThird : today.lastThird;
  const adjust = hijriAdjust(s);
  const resting = isRest(s, now.key);
  const next = addDays(day, 1);
  const h = toHijri(day, adjust);
  const after = toHijri(next, adjust);
  const fasting = isRamadan(h) || !!s.fasts[now.key];

  if (fasting && between(today.maghrib - HOUR, today.maghrib)) out.push({ id: 'iftar', icon: 'bowl-food', title: t('Iftar in {time}', { time: inWords(today.maghrib - ms) }), text: t('The dua for breaking your fast'), opens: '/dua/69' });
  if (fasting && !resting && between(today.fajr - 90 * MIN, today.fajr)) out.push({ id: 'suhoor', icon: 'bowl-food', title: t('Suhoor ends in {time}', { time: inWords(today.fajr - ms) }), text: t('There is blessing in it (Sahih al-Bukhari 1923)'), opens: '/ramadan' });
  // Ramadan, Eid and the days of Hajj begin with the new moon, and every country looks for it itself.
  if (h.d === 29 && [8, 9, 11].includes(h.m) && ms >= today.maghrib) {
    const month = t(HIJRI_MONTHS[h.m]);
    out.push({
      id: 'moon', icon: 'moon', title: h.m === 9 ? t('Is it Eid tomorrow?') : t('Does {month} begin tomorrow?', { month }), opens: '/settings/hijri',
      text: after.d === 1 ? t('This app says yes. If your mosque says no, change the date here') : t('This app says no. If your mosque says yes, change the date here'),
    });
  }
  const eid = (h.m === 10 && h.d === 1) || (h.m === 12 && h.d === 10);
  if (eid && between(today.fajr, today.dhuhr)) out.push({ id: 'eid', icon: 'star-and-crescent', title: t('Eid mubarak'), text: t('The takbir and the Eid prayer, step by step'), opens: '/guide/eid' });
  if ((isRamadan(h) && h.d >= 28 && ms >= today.dhuhr) || (eid && h.m === 10 && between(today.fajr, today.sunrise + HOUR))) out.push({ id: 'fitr', icon: 'hand-coins', title: t('Zakat al-Fitr'), text: t('Give it before the Eid prayer. See how much for your home'), opens: '/zakat' });
  // The night belongs to the day that follows it: Tarawih begins the evening before the first fast.
  const isha = ms < today.fajr ? yesterday.isha : today.isha;
  const night = ms < today.fajr ? h : after;
  if (isRamadan(night) && between(isha, isha + 3 * HOUR)) {
    out.push(night.d > 20
      ? { id: 'qadr', icon: 'moon-stars', title: t('One of the last ten nights'), text: t('Look for the Night of Decree. These are its words'), opens: '/dua/201' }
      : { id: 'tarawih', icon: 'mosque', title: t('Tarawih'), text: t('Praying in the nights of Ramadan wipes out past sins (Sahih al-Bukhari 37)'), opens: '/guide/voluntary' });
  }
  if (between(lastThird, ms < today.fajr ? today.fajr : tomorrow.fajr)) out.push({ id: 'night', icon: 'moon-stars', title: t('The last third of the night'), text: t('A time when duas are answered (Sahih al-Bukhari 1145)'), opens: '/duas' });
  if (between(today.fajr, today.dhuhr - HOUR) && !said('morning')) out.push({ id: 'morning', icon: 'sun-horizon', title: t('Morning adhkar'), text: t('Begin the day with remembrance'), opens: '/adhkar/morning' });
  if (between(today.asr, today.isha) && !said('evening')) out.push({ id: 'evening', icon: 'cloud-moon', title: t('Evening adhkar'), text: t('Close the day with remembrance'), opens: '/adhkar/evening' });
  if (friday && between(today.sunrise, today.maghrib)) out.push({ id: 'kahf', icon: 'book-open-text', title: t('Surah Al-Kahf'), text: t('A Friday reading'), opens: '/reader?s=18&a=1' });
  if (friday && between(today.asr, today.maghrib)) out.unshift({ id: 'hour', icon: 'hands', title: t('Make dua before Maghrib'), text: t('Many scholars place the Friday hour of answered dua here'), opens: '/duas' });
  if (!resting && between(today.duhaStart, today.duhaEnd)) out.push({ id: 'duha', icon: 'sun', title: t('Time for duha'), text: t('Two rak\'ahs or more, for another {time}', { time: inWords(today.duhaEnd - ms) }), opens: '/guide/voluntary' });
  if (!resting && ms >= today.maghrib) {
    if (!isRamadan(after) && !noFasting(after)) {
      if (after.m === 12 && after.d === 9) out.unshift({ id: 'arafah', icon: 'bowl-food', title: t('Tomorrow is the day of Arafah'), text: t('Fasting is recommended if you are not on Hajj'), opens: '/fasting' });
      else if (after.m === 1 && (after.d === 9 || after.d === 10)) out.unshift({ id: 'ashura', icon: 'bowl-food', title: t('Fast tomorrow for Ashura'), text: t('The 9th and 10th of Muharram'), opens: '/fasting' });
      else if (isWhiteDay(after)) out.push({ id: 'white', icon: 'moon', title: t('Tomorrow is a white day'), text: t('A recommended day to fast'), opens: '/fasting' });
      else if ([1, 4].includes(weekday(next))) out.push({ id: 'monthu', icon: 'bowl-food', title: t('Fast tomorrow?'), text: t('The Prophet ﷺ used to fast on Mondays and Thursdays'), opens: '/fasting' });
    }
  }
  // Mina and Arafah are less than 25 km from the Kaaba.
  if (distanceKm(now.place.lat, now.place.lon, KAABA.lat, KAABA.lon) < 25) {
    if (h.m === 12 && h.d >= 8 && h.d <= 13) {
      const at = h.d === 8 ? 0 : h.d === 9 ? (ms < today.maghrib ? 1 : 2) : h.d === 10 ? 3 : 6;
      out.unshift({ id: 'hajj', icon: 'steps', title: t(stepsOfGuide(guideById('hajj')!)[at].title), text: t('Hajj, day by day'), opens: `/guide/walk?what=hajj&at=${at}` });
    }
    else out.unshift({ id: 'umrah', icon: 'steps', title: t('Umrah, step by step'), text: t('With a counter for the seven rounds'), opens: '/guide/walk?what=umrah' });
  }
  const flight = nextFlight(s.flights, ms);
  if (flight && tripOfFlight(flight).off - ms < 12 * HOUR) out.unshift({ id: 'flight', icon: 'airplane-tilt', title: t('Your flight to {place}', { place: placeName(flight.to) }), text: t('Prayer times on board and the Qibla from your seat'), opens: `/flight/view?id=${flight.id}` });
  const ramadan = h.m === 8 ? daysBetween(day, fromHijri({ y: h.y, m: 9, d: 1 }, adjust)) : 0;
  if (ramadan > 0 && ramadan <= 10) out.push({ id: 'ramadan', icon: 'moon-stars', title: ramadan === 1 ? t('Ramadan begins tomorrow') : t('Ramadan in {n} days', { n: ramadan }), text: t('See the timetable and choose your reminders'), opens: '/ramadan' });
  if ((ms >= today.isha + 60 * MIN || ms < today.fajr - 3 * HOUR) && !said('sleep')) out.push({ id: 'sleep', icon: 'bed', title: t('Duas before sleep'), text: t('A few words before you rest'), opens: '/adhkar/sleep' });
  return out;
}
