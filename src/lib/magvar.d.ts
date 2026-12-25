declare module 'magvar' {
  /** Degrees between true and magnetic north, east is positive. */
  export function magvar(latitude: number, longitude: number, kilometresHigh?: number, when?: number | Date): number;
}
