import * as Location from 'expo-location';

export type Heading = { degrees: number; /** 0 is unusable, 3 is best. */ accuracy: number; trueNorth: boolean };

export const compassNeedsTap = () => false;

/** Streams the direction the top of the phone points to. Returns a function that stops it. */
export async function watchHeading(onHeading: (h: Heading) => void, onFail: () => void): Promise<() => void> {
  try {
    const sub = await Location.watchHeadingAsync((h) => {
      const trueNorth = h.trueHeading >= 0;
      onHeading({ degrees: trueNorth ? h.trueHeading : h.magHeading, accuracy: h.accuracy, trueNorth });
    }, onFail);
    return () => sub.remove();
  } catch {
    onFail();
    return () => {};
  }
}
