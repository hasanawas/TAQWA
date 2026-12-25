import * as Location from 'expo-location';
import { nearestCity, type CityFile } from '../lib/cities.ts';
import { deviceZone } from '../lib/time.ts';
import type { Place } from '../lib/prayer.ts';

export const loadCities = async (): Promise<CityFile> => (await import('../data/cities.json')).default as unknown as CityFile;

export type LocateResult = { place: Place } | { problem: 'denied' | 'unavailable' };

/** Finds the phone, then names the spot after the nearest city. Nothing is sent anywhere. */
export async function locate(): Promise<LocateResult> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { problem: 'denied' };
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 3000 }).catch(() => null);
    const spot = recent ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const { latitude: lat, longitude: lon } = spot.coords;
    const { place, km } = nearestCity(await loadCities(), lat, lon);
    // Far from any listed city, the phone's own time zone is the better guess.
    return { place: { ...place, lat: +lat.toFixed(4), lon: +lon.toFixed(4), tz: km > 150 ? deviceZone() : place.tz, gps: true } };
  } catch {
    return { problem: 'unavailable' };
  }
}
