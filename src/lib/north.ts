import { magvar } from 'magvar';

/**
 * How far a compass needle points away from true north at a place, in degrees, east is positive.
 * From the World Magnetic Model 2025, which holds until 2030. In Colombo it is 2° west, in Cape Town 27° west.
 */
export const needleOff = (lat: number, lon: number, at: number) => magvar(lat, lon, 0, new Date(at));
