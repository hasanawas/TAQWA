// The All Ceylon Jamiyyathul Ulama (ACJU) publishes one timetable for each of 13 zones of Sri Lanka,
// and the mosques of a zone call the adhan by it. https://www.acju.lk/prayer-times/
// Every table fits the sun as seen from one point, with the same angles and minutes (see the
// method "acju" in prayer.ts). The points below were found by comparing 6 to 25 dates per zone with the
// tables of 2026: 9 of 10 times are the same to the minute, the others are one minute off.

export type Zone = {
  name: string;
  /** The point its timetable is made for: latitude, longitude. */
  at: [number, number];
  /** Towns in the zone, to find the zone of a place: latitude and longitude, one after the other. */
  towns: number[];
};

export const ZONES: Zone[] = [
  { name: 'Colombo, Gampaha, Kalutara', at: [6.98, 79.84], towns: [6.935, 79.849, 7.208, 79.836, 7.09, 79.993, 6.955, 80.21, 6.844, 80.002, 6.583, 79.959, 6.479, 79.983, 6.433, 80.01, 6.716, 80.063, 6.481, 80.127, 6.522, 80.114, 6.666, 80.166, 7.22, 80.01, 7.24, 80.125, 7.144, 80.096] },
  { name: 'Jaffna', at: [9.72, 79.83], towns: [9.668, 80.007, 9.817, 80.233, 9.66, 80.16, 9.69, 79.86, 9.5, 79.69, 9.6, 80.33] },
  { name: 'Mullaitivu, Kilinochchi, Vavuniya', at: [9.5, 80.44], towns: [9.396, 80.398, 9.267, 80.814, 9.13, 80.446, 8.751, 80.497, 9.31, 80.69, 8.66, 80.3, 9.5, 80.21, 9.05, 80.3, 8.95, 80.65] },
  { name: 'Mannar, Puttalam', at: [8.16, 79.76], towns: [8.977, 79.914, 9.1, 79.73, 8.83, 80.04, 8.855, 80.2, 8.7, 79.96, 8.036, 79.828, 8.233, 79.766, 7.576, 79.795, 7.41, 79.83, 7.35, 79.84, 7.88, 80.01, 7.3, 79.88, 8.2, 79.95] },
  { name: 'Anuradhapura, Polonnaruwa', at: [8.48, 80.42], towns: [8.312, 80.413, 8.04, 80.597, 8.54, 80.49, 8.27, 80.21, 8.58, 80.86, 8.64, 80.68, 8.15, 80.3, 8.14, 80.41, 8.84, 80.76, 8.3, 80.72, 7.94, 81.003, 8.14, 80.97, 8.04, 80.95, 7.95, 81.25, 8.036, 80.75, 7.79, 81.19] },
  { name: 'Kurunegala', at: [7.62, 80.38], towns: [7.484, 80.368, 7.469, 80.04, 7.75, 80.11, 7.82, 80.28, 7.995, 80.27, 7.63, 80.24, 7.33, 80.3, 7.29, 80.24, 7.43, 80.21, 7.33, 80.12, 7.43, 80.44, 7.55, 80.45, 7.33, 80.02, 7.6, 80.08, 7.65, 80.5] },
  { name: 'Kandy, Matale, Nuwara Eliya', at: [7.44, 80.66], towns: [7.291, 80.634, 7.366, 80.617, 7.164, 80.57, 7.47, 80.622, 7.86, 80.652, 7.95, 80.76, 7.76, 80.57, 7.52, 80.68, 7.55, 80.79, 6.971, 80.783, 6.892, 80.596, 7.05, 80.53, 6.99, 80.87, 7.09, 80.86, 7.17, 80.77, 7.3, 80.76, 6.99, 80.49, 7.254, 80.52, 7.3, 80.85] },
  { name: 'Batticaloa, Ampara', at: [7.82, 81.71], towns: [7.71, 81.692, 7.778, 81.604, 8.133, 81.433, 7.923, 81.512, 7.675, 81.73, 7.409, 81.835, 7.218, 81.85, 6.876, 81.827, 7.298, 81.682, 7.36, 81.64, 7.53, 81.35, 7.21, 81.54, 7.05, 81.75] },
  { name: 'Trincomalee', at: [9.1, 81.01], towns: [8.578, 81.229, 8.497, 81.179, 8.456, 81.266, 8.36, 80.97, 8.942, 80.985, 8.67, 80.96, 8.82, 81.1, 8.37, 81.32] },
  { name: 'Badulla, Monaragala, Padiyatalawa, Dehiattakandiya', at: [7.06, 81.08], towns: [6.98, 81.058, 6.83, 80.99, 6.77, 80.96, 6.9, 80.91, 7.32, 81, 6.93, 81.15, 6.871, 81.349, 7.16, 81.22, 6.737, 81.103, 6.757, 81.24, 6.413, 81.335, 6.91, 81.55, 7.39, 81.24, 7.67, 81.05, 6.44, 81.13, 6.799, 81.481] },
  { name: 'Ratnapura, Kegalle', at: [6.76, 80.39], towns: [6.686, 80.404, 6.66, 80.69, 6.34, 80.85, 6.62, 80.54, 6.78, 80.37, 6.85, 80.27, 6.47, 80.61, 6.53, 80.4, 7.252, 80.344, 7.252, 80.447, 7.32, 80.39, 7.23, 80.2, 7.04, 80.26, 7.03, 80.3, 6.93, 80.34, 6.97, 80.27] },
  { name: 'Galle, Matara', at: [6.14, 80.22], towns: [6.046, 80.21, 6.236, 80.054, 6.426, 79.996, 6.29, 80.16, 6.14, 80.1, 5.975, 80.43, 5.949, 80.535, 5.928, 80.589, 6.1, 80.48, 6.34, 80.56, 6.08, 80.65, 6.08, 80.56, 5.97, 80.69, 6.22, 80.33, 6.17, 80.18, 6.37, 80.36] },
  { name: 'Hambantota', at: [6.14, 80.79], towns: [6.124, 81.119, 6.023, 80.797, 6.05, 80.74, 6.12, 81.02, 6.28, 81.29, 6.15, 80.7, 6.25, 80.77, 6.16, 80.9, 6.31, 80.99, 6.35, 81.2, 6.21, 81.33] },
];

/** The zone, from 1 to 13, of a place in Sri Lanka: that of the nearest town. */
export function zoneOf(lat: number, lon: number): number {
  let best = 1;
  let least = Infinity;
  ZONES.forEach(({ towns }, z) => {
    for (let i = 0; i < towns.length; i += 2) {
      const d = (towns[i] - lat) ** 2 + (towns[i + 1] - lon) ** 2;
      if (d < least) {
        least = d;
        best = z + 1;
      }
    }
  });
  return best;
}
