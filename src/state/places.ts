import COUNTRIES from '../data/countries.json';
import { t } from '../i18n';
import type { Place } from '../lib/prayer.ts';
import { set } from './store';

/** The country shown with a city. Jerusalem is shown by its name alone. */
export const countryName = (p: Place) => (p.name === 'Jerusalem' ? '' : t((COUNTRIES as Record<string, string>)[p.country] ?? ''));
export const samePlace = (a: Place, b: Place) => a.name === b.name && a.country === b.country && Math.abs(a.lat - b.lat) < 0.5 && Math.abs(a.lon - b.lon) < 0.5;

/** Makes this the place of the prayer times and keeps it in the short list of places used before. */
export function choosePlace(place: Place) {
  set((s) => ({ place, places: [place, ...s.places.filter((p) => !samePlace(p, place))].slice(0, 8) }));
}
export function forgetPlace(place: Place) {
  set((s) => ({ places: s.places.filter((p) => !samePlace(p, place)) }));
}
