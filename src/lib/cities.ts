import { t } from '../i18n/index.ts';
import type { Place } from './prayer.ts';
import { distanceKm } from './prayer.ts';

export type CityFile = { tz: string[]; rows: [name: string, country: string, lat: number, lon: number, tz: number][]; aliases: Record<string, string> };

const SPECIAL: Record<string, string> = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', æ: 'ae', œ: 'oe', ß: 'ss', ı: 'i', ə: 'e' };
/** Lower case without accents, dashes or apostrophes, so "Tromso" finds "Tromsø". */
export const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[øłđðþæœßıə]/g, (c) => SPECIAL[c]).replace(/[-.]/g, ' ').replace(/['’`ʻʿ\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim();

/** Towns that are also known by a name in the languages of the app. */
const named = (country: string) => country === 'LK' || country === 'SA';
export const placeName = (p: { name: string; country: string }) => (named(p.country) ? t(p.name) : p.name);

const toPlace = (f: CityFile, r: CityFile['rows'][number]): Place => ({ name: r[0], country: r[1], lat: r[2], lon: r[3], tz: f.tz[r[4]] });

let folded: string[] | null = null;

/** Finds cities by name. The list is sorted by population, so bigger places come first. */
export function searchCities(f: CityFile, query: string, country?: string, limit = 25): Place[] {
  const q = fold(query);
  if (q.length < 2) return [];
  folded ??= f.rows.map((r) => fold(r[0]));
  const names = folded;
  const found: { i: number; score: number }[] = [];
  const alias = Object.entries(f.aliases).filter(([a]) => a.startsWith(q)).map(([, target]) => target);
  for (let i = 0; i < names.length; i++) {
    const row = f.rows[i];
    const n = names[i];
    const own = named(row[1]) ? fold(t(row[0])) : n;
    let score = -1;
    if (alias.includes(`${row[0]}|${row[1]}`)) score = 0;
    else if (n === q || own === q) score = 1;
    else if (n.startsWith(q) || own.startsWith(q)) score = 2;
    else if (n.includes(' ' + q)) score = 3;
    if (score < 0) continue;
    // Prefer places in the user's own country.
    found.push({ i, score: score + (country && row[1] !== country ? 0.5 : 0) });
  }
  return found.sort((a, b) => a.score - b.score || a.i - b.i).slice(0, limit).map(({ i }) => toPlace(f, f.rows[i]));
}

/** The nearest city names a GPS position and gives its time zone. */
export function nearestCity(f: CityFile, lat: number, lon: number): { place: Place; km: number } {
  let best = 0;
  let bestKm = Infinity;
  for (let i = 0; i < f.rows.length; i++) {
    const r = f.rows[i];
    if (Math.abs(r[2] - lat) > 3 && bestKm < 300) continue;
    const km = distanceKm(lat, lon, r[2], r[3]);
    if (km < bestKm) {
      bestKm = km;
      best = i;
    }
  }
  return { place: toPlace(f, f.rows[best]), km: bestKm };
}
