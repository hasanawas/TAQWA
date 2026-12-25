import type { IconName } from '../components/Icon';
import { t } from '../i18n';
import { roundOf, type SetId } from '../lib/duas.ts';
import { guideById, stepsOfGuide } from '../lib/guide.ts';
import { isRamadan, isWhiteDay, noFasting, toHijri } from '../lib/hijri.ts';
import { distanceKm, KAABA } from '../lib/prayer.ts';
import { addDays, HOUR, inWords, MIN, weekday } from '../lib/time.ts';
import { FRIDAY, type Now } from './clock';
import { hijriAdjust, isRest, type State } from './store';

export type Idea = { id: string; icon: IconName; title: string; text: string; opens: string };

/** What fits this hour of this day, most fitting first. */
export function rightNow(now: Now, s: State): Idea[] {
  const { ms, today, yesterday, tomorrow, hijri, day } = now;
  const out: Idea[] = [];
  const said = (set: SetId) => s.duas.progress[set]?.date === roundOf(set, now).key && s.duas.progress[set].done;
  const friday = weekday(day) === FRIDAY;
  const between = (a: number, b: number) => ms >= a && ms < b;
  const lastThird = ms < today.fajr ? yesterday.lastThird : today.lastThird;
  const adjust = hijriAdjust(s);
  const resting = isRest(s, now.key);

  if (isRamadan(hijri) && between(today.maghrib - HOUR, today.maghrib)) out.push({ id: 'iftar', icon: 'bowl-food', title: t('Iftar in {time}', { time: inWords(today.maghrib - ms) }), text: t('The dua for breaking your fast'), opens: '/dua/69' });
  if (between(lastThird, ms < today.fajr ? today.fajr : tomorrow.fajr)) out.push({ id: 'night', icon: 'moon-stars', title: t('The last third of the night'), text: t('A time when duas are answered (Sahih al-Bukhari 1145)'), opens: '/duas' });
  if (between(today.fajr, today.dhuhr - HOUR) && !said('morning')) out.push({ id: 'morning', icon: 'sun-horizon', title: t('Morning adhkar'), text: t('Begin the day with remembrance'), opens: '/adhkar/morning' });
  if (between(today.asr, today.isha) && !said('evening')) out.push({ id: 'evening', icon: 'cloud-moon', title: t('Evening adhkar'), text: t('Close the day with remembrance'), opens: '/adhkar/evening' });
  if (friday && between(today.sunrise, today.maghrib)) out.push({ id: 'kahf', icon: 'book-open-text', title: t('Surah Al-Kahf'), text: t('A Friday reading'), opens: '/reader?s=18&a=1' });
  if (friday && between(today.asr, today.maghrib)) out.unshift({ id: 'hour', icon: 'hands', title: t('Make dua before Maghrib'), text: t('Many scholars place the Friday hour of answered dua here'), opens: '/duas' });
  if (!resting && between(today.duhaStart, today.duhaEnd)) out.push({ id: 'duha', icon: 'sun', title: t('Time for duha'), text: t('Two rak\'ahs or more, for another {time}', { time: inWords(today.duhaEnd - ms) }), opens: '/guide/voluntary' });
  if (!resting && ms >= today.maghrib) {
    const next = addDays(day, 1);
    const h = toHijri(next, adjust);
    if (!isRamadan(h) && !noFasting(h)) {
      if (h.m === 12 && h.d === 9) out.unshift({ id: 'arafah', icon: 'bowl-food', title: t('Tomorrow is the day of Arafah'), text: t('Fasting is recommended if you are not on Hajj'), opens: '/fasting' });
      else if (h.m === 1 && (h.d === 9 || h.d === 10)) out.unshift({ id: 'ashura', icon: 'bowl-food', title: t('Fast tomorrow for Ashura'), text: t('The 9th and 10th of Muharram'), opens: '/fasting' });
      else if (isWhiteDay(h)) out.push({ id: 'white', icon: 'moon', title: t('Tomorrow is a white day'), text: t('A recommended day to fast'), opens: '/fasting' });
      else if ([1, 4].includes(weekday(next))) out.push({ id: 'monthu', icon: 'bowl-food', title: t('Fast tomorrow?'), text: t('The Prophet ﷺ used to fast on Mondays and Thursdays'), opens: '/fasting' });
    }
  }
  // Mina and Arafah are less than 25 km from the Kaaba.
  if (distanceKm(now.place.lat, now.place.lon, KAABA.lat, KAABA.lon) < 25) {
    const h = toHijri(day, adjust);
    if (h.m === 12 && h.d >= 8 && h.d <= 13) {
      const at = h.d === 8 ? 0 : h.d === 9 ? (ms < today.maghrib ? 1 : 2) : h.d === 10 ? 3 : 6;
      out.unshift({ id: 'hajj', icon: 'steps', title: t(stepsOfGuide(guideById('hajj')!)[at].title), text: t('Hajj, day by day'), opens: `/guide/walk?what=hajj&at=${at}` });
    }
    else out.unshift({ id: 'umrah', icon: 'steps', title: t('Umrah, step by step'), text: t('With a counter for the seven rounds'), opens: '/guide/walk?what=umrah' });
  }
  if ((ms >= today.isha + 60 * MIN || ms < today.fajr - 3 * HOUR) && !said('sleep')) out.push({ id: 'sleep', icon: 'bed', title: t('Duas before sleep'), text: t('A few words before you rest'), opens: '/adhkar/sleep' });
  return out;
}
