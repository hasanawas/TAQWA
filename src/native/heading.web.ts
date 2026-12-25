export type Heading = { degrees: number; accuracy: number; trueNorth: boolean };
export type NoHeading = 'ask' | 'blocked' | 'none';

export const compassNeedsPlace = false;

type Orientation = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type WithPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };

export async function watchHeading(tapped: boolean, onHeading: (h: Heading) => void, onFail: (why: NoHeading) => void): Promise<() => void> {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') {
    onFail('none');
    return () => {};
  }
  // Some browsers only share the compass after the person has tapped something.
  const { requestPermission } = DeviceOrientationEvent as unknown as WithPermission;
  if (requestPermission && !tapped) {
    onFail('ask');
    return () => {};
  }
  if (requestPermission && (await requestPermission.call(DeviceOrientationEvent).catch(() => 'denied')) !== 'granted') {
    onFail('none');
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
  const timer = setTimeout(() => !heard && onFail('none'), 1500);
  return () => {
    clearTimeout(timer);
    window.removeEventListener(type, listen);
  };
}
