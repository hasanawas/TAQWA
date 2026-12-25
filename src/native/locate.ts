import * as Location from 'expo-location';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import cities from '../data/cities.txt';
import { nearestCity, type CityFile } from '../lib/cities.ts';
import { MIN, deviceZone } from '../lib/time.ts';
import { distanceKm, type Place } from '../lib/prayer.ts';
import { choosePlace } from '../state/places';
import { get } from '../state/store';
import { readFile } from './file';

export const loadCities = () => readFile<CityFile>(cities);

export type LocateResult = { place: Place } | { problem: 'denied' | 'unavailable' };

/** Indoors a phone can search for its position without ever giving up. */
const soon = <T,>(work: Promise<T>, ms: number) => Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new Error('too slow')), ms))]);

/** Finds the phone, then names the spot after the nearest city. Nothing is sent anywhere. */
export async function locate(): Promise<LocateResult> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { problem: 'denied' };
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 3000 }).catch(() => null);
    const spot = recent
      ?? (await soon(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 12_000)
        // Some phones know no mobile masts or Wi-Fi around them, or are not allowed to use them. Then the satellites are left.
        .catch(() => soon(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false }), 20_000)));
    const { latitude: lat, longitude: lon } = spot.coords;
    const { place, km } = nearestCity(await loadCities(), lat, lon);
    // Far from any listed city, the phone's own time zone is the better guess.
    return { place: { ...place, lat: +lat.toFixed(4), lon: +lon.toFixed(4), tz: km > 150 ? deviceZone() : place.tz, gps: true } };
  } catch {
    return { problem: 'unavailable' };
  }
}

/** For travellers: looks up the place again when the app is opened, if they asked for that. */
export function useFollowMe() {
  useEffect(() => {
    let last = 0;
    const look = async () => {
      if (!get().follow || Date.now() - last < 15 * MIN) return;
      last = Date.now();
      // Opening the app must never bring up a permission question.
      if (!(await Location.getForegroundPermissionsAsync().catch(() => null))?.granted) return;
      const found = await locate();
      const old = get().place;
      if ('place' in found && (!old || distanceKm(old.lat, old.lon, found.place.lat, found.place.lon) > 3)) choosePlace(found.place);
    };
    void look();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void look(); });
    return () => sub.remove();
  }, []);
}
