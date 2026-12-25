// Where the sun and moon stand. Low-precision formulas (Meeus), good to about
// half a degree, which is finer than a hand-held phone can point.
const R = Math.PI / 180;
const wrap = (x: number) => ((x % 360) + 360) % 360;

export type Position = { altitude: number; azimuth: number }; // degrees, azimuth clockwise from north

const daysSince2000 = (ms: number) => ms / 86_400_000 - 10_957.5;

function toHorizon(ms: number, lat: number, lon: number, eclLon: number, eclLat: number): Position {
  const n = daysSince2000(ms);
  const tilt = (23.439 - 0.0000004 * n) * R;
  const l = eclLon * R;
  const b = eclLat * R;
  const ra = Math.atan2(Math.sin(l) * Math.cos(tilt) - Math.tan(b) * Math.sin(tilt), Math.cos(l)) / R;
  const dec = Math.asin(Math.sin(b) * Math.cos(tilt) + Math.cos(b) * Math.sin(tilt) * Math.sin(l));
  const sidereal = wrap(280.46061837 + 360.98564736629 * n + lon);
  const h = wrap(sidereal - ra) * R;
  const phi = lat * R;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h)) / R;
  const azimuth = wrap(Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / R + 180);
  return { altitude, azimuth };
}

const sunLongitude = (ms: number) => {
  const n = daysSince2000(ms);
  const g = (357.528 + 0.9856003 * n) * R;
  return wrap(280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
};
const moonPlace = (ms: number) => {
  const n = daysSince2000(ms);
  const m = (134.963 + 13.064993 * n) * R;
  const f = (93.272 + 13.22935 * n) * R;
  const d = (297.85 + 12.190749 * n) * R;
  const sun = (357.528 + 0.9856003 * n) * R;
  return {
    lon: wrap(218.316 + 13.176396 * n + 6.289 * Math.sin(m) + 1.274 * Math.sin(2 * d - m) + 0.658 * Math.sin(2 * d) - 0.186 * Math.sin(sun)),
    lat: 5.128 * Math.sin(f),
  };
};

export const sunAt = (ms: number, lat: number, lon: number) => toHorizon(ms, lat, lon, sunLongitude(ms), 0);
export const moonAt = (ms: number, lat: number, lon: number) => {
  const m = moonPlace(ms);
  return toHorizon(ms, lat, lon, m.lon, m.lat);
};
/** 0 new moon, 0.25 first quarter, 0.5 full moon, 0.75 last quarter. */
export const moonPhase = (ms: number) => wrap(moonPlace(ms).lon - sunLongitude(ms)) / 360;

/** The next moment today when the sun stands over a bearing, or null if it never does while up. */
export function sunOverBearing(from: number, until: number, lat: number, lon: number, bearing: number): number | null {
  const gap = (ms: number) => ((sunAt(ms, lat, lon).azimuth - bearing + 540) % 360) - 180;
  let last = gap(from);
  for (let t = from + 120_000; t <= until; t += 120_000) {
    const g = gap(t);
    if (last < 0 !== g < 0 && Math.abs(g - last) < 90 && sunAt(t, lat, lon).altitude > 0) return t;
    last = g;
  }
  return null;
}
