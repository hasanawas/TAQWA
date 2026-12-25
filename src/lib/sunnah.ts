// The voluntary prayers that go with the day, with where each one comes from.
// Schools differ in how many they count, so the texts give the range people follow.
import { t } from '../i18n/index.ts';
import type { Prayer, TimeKey } from './prayer.ts';

export type SunnahId =
  | 'sunnah-fajr' | 'sunnah-dhuhr' | 'sunnah-dhuhr2' | 'sunnah-asr' | 'sunnah-maghrib' | 'sunnah-isha' | 'sunnah-jumuah'
  | 'witr' | 'duha' | 'tahajjud';

export type Sunnah = {
  id: SunnahId;
  /** The daily prayer it belongs to. */
  prayer?: Prayer;
  side?: 'before' | 'after';
  /** {p} stands for the prayer's name, which the user can change. */
  title: string;
  /** Short enough to go inside a prayer reminder. */
  brief?: string;
  rakahs: string;
  about: string;
  source: string;
};

export const SUNNAH: Sunnah[] = [
  { id: 'sunnah-fajr', prayer: 'fajr', side: 'before', title: 'Two before {p}', brief: 'two before', rakahs: "2 rak'ahs", about: 'The Prophet ﷺ said these two are better than this world and everything in it.', source: 'Sahih Muslim 725' },
  { id: 'sunnah-dhuhr', prayer: 'dhuhr', side: 'before', title: 'Four before {p}', brief: 'four before', rakahs: "4 rak'ahs, or 2", about: 'The Prophet ﷺ never left four before Dhuhr. Ibn Umar counted two, so many people pray two.', source: 'Sahih al-Bukhari 1182 and 1180' },
  { id: 'sunnah-dhuhr2', prayer: 'dhuhr', side: 'after', title: 'Two after {p}', brief: 'two after', rakahs: "2 rak'ahs", about: 'Part of the twelve of each day.', source: 'Sahih Muslim 728, Jami at-Tirmidhi 415' },
  { id: 'sunnah-asr', prayer: 'asr', side: 'before', title: 'Four before {p}', brief: 'four before, if you wish', rakahs: "4 rak'ahs, if you wish", about: 'Not one of the twelve. The Prophet ﷺ asked Allah to have mercy on whoever prays them.', source: 'Jami at-Tirmidhi 430' },
  { id: 'sunnah-maghrib', prayer: 'maghrib', side: 'after', title: 'Two after {p}', brief: 'two after', rakahs: "2 rak'ahs", about: 'Part of the twelve of each day. The Prophet ﷺ used to pray them at home.', source: 'Sahih al-Bukhari 1180' },
  { id: 'sunnah-isha', prayer: 'isha', side: 'after', title: 'Two after {p}', brief: 'two after, then Witr', rakahs: "2 rak'ahs", about: 'Part of the twelve of each day. The Prophet ﷺ used to pray them at home.', source: 'Sahih al-Bukhari 1180' },
  { id: 'sunnah-jumuah', title: "After Jumu'ah", brief: 'two or four after', rakahs: "4 rak'ahs, or 2 at home", about: "Whoever prays after Jumu'ah should pray four. Ibn Umar reported that the Prophet ﷺ prayed two at home.", source: 'Sahih Muslim 881, Sahih al-Bukhari 937' },
  { id: 'witr', title: 'Witr', rakahs: '1, 3 or another odd number', about: 'The last prayer of the night. Pray it any time between Isha and Fajr. Hanafis count it as necessary.', source: 'Sahih al-Bukhari 998, Sahih Muslim 755' },
  { id: 'duha', title: 'Duha', rakahs: "2 rak'ahs or more", about: 'The morning prayer, from about 20 minutes after sunrise until just before Dhuhr. Two rak\'ahs count as charity for every joint of the body.', source: 'Sahih Muslim 720' },
  { id: 'tahajjud', title: 'Night prayer', rakahs: 'Two at a time, as many as you like', about: 'After you have slept, best in the last third of the night.', source: 'Sahih al-Bukhari 1145, Sahih Muslim 1163' },
];

export const TWELVE = 'Whoever prays twelve rak\'ahs of voluntary prayer in a day, Allah builds a house for them in Paradise.';
export const TWELVE_SOURCE = 'Sahih Muslim 728';

export const sunnahById = (id: string) => SUNNAH.find((s) => s.id === id);
/** The voluntary prayers around one daily prayer. On Fridays, Dhuhr is Jumu'ah. */
export const sunnahOf = (p: Prayer, friday: boolean) =>
  p === 'dhuhr' && friday ? SUNNAH.filter((s) => s.id === 'sunnah-jumuah')
  : p === 'isha' ? SUNNAH.filter((s) => s.prayer === p || s.id === 'witr')
  : SUNNAH.filter((s) => s.prayer === p);

export const sunnahTitle = (s: Sunnah, names: Record<TimeKey, string>) => t(s.title, s.prayer && { p: names[s.prayer] });

/** "Sunnah: four before, two after." or nothing. */
export function sunnahLine(p: Prayer, friday: boolean): string {
  const parts = sunnahOf(p, friday).flatMap((s) => (s.brief ? [t(s.brief)] : []));
  return parts.length ? t('Sunnah: {what}.', { what: parts.join(', ') }) : '';
}
