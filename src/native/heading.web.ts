export type Heading = { degrees: number; accuracy: number; trueNorth: boolean };

type Orientation = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type WithPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Safari on iPhone only shares the compass after the user taps something. */
export const compassNeedsTap = () =>
  typeof DeviceOrientationEvent !== 'undefined' && typeof (DeviceOrientationEvent as unknown as WithPermission).requestPermission === 'function';

export async function watchHeading(onHeading: (h: Heading) => void, onFail: () => void): Promise<() => void> {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    onFail();
    return () => {};
  }
  const ask = (DeviceOrientationEvent as unknown as WithPermission).requestPermission;
  if (ask && (await ask().catch(() => 'denied')) !== 'granted') {
    onFail();
    return () => {};
  }
  let heard = false;
  const listen = (event: Event) => {
    const e = event as Orientation;
    const degrees = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
    if (degrees === null || Number.isNaN(degrees)) return;
    heard = true;
    const spread = e.webkitCompassAccuracy ?? 15;
    onHeading({ degrees: degrees % 360, accuracy: spread < 0 ? 0 : spread <= 20 ? 3 : spread <= 35 ? 2 : 1, trueNorth: false });
  };
  const type = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(type, listen);
  const timer = setTimeout(() => !heard && onFail(), 1500);
  return () => {
    clearTimeout(timer);
    window.removeEventListener(type, listen);
  };
}
