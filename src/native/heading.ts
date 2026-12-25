import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type Heading = { degrees: number; /** 0 is unusable, 3 is best. */ accuracy: number; trueNorth: boolean };
/** Ask: the person has to agree first. Blocked: they said no. None: there is no compass. */
export type NoHeading = 'ask' | 'blocked' | 'none';

/** Why the phone asks about the location when the compass is turned on. */
export const compassNeedsPlace = Platform.OS === 'ios';

/**
 * Streams the direction the top of the phone points to. Returns a function that stops it.
 * Pass true once the person has tapped the button that turns the compass on.
 */
export async function watchHeading(tapped: boolean, onHeading: (h: Heading) => void, onFail: (why: NoHeading) => void): Promise<() => void> {
  try {
    if (compassNeedsPlace) {
      const { granted } = await (tapped ? Location.requestForegroundPermissionsAsync() : Location.getForegroundPermissionsAsync());
      if (!granted) {
        onFail(tapped ? 'blocked' : 'ask');
        return () => {};
      }
    }
    // Many cheaper phones have no compass. Nothing says so, there is just no answer.
    const timer = setTimeout(() => onFail('none'), 2500);
    const sub = await Location.watchHeadingAsync(
      (h) => {
        clearTimeout(timer);
        const trueNorth = h.trueHeading >= 0;
        onHeading({ degrees: trueNorth ? h.trueHeading : h.magHeading, accuracy: h.accuracy, trueNorth });
      },
      () => onFail('none'),
    );
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  } catch {
    onFail('none');
    return () => {};
  }
}
