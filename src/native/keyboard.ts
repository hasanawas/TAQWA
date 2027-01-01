// The keyboard of a phone lies above the app and takes none of its room away. So pages and panels stand in a
// <KeyboardAvoidingView behavior="padding">, which makes them shorter. A browser does all of this by itself.
import type { RefObject } from 'react';
import { Platform, TextInput, type ScrollViewInstance } from 'react-native';

const ROOM = 16;

/** Keeps all of the field someone types in on the screen: when the keyboard makes the list shorter, and when something above the field comes or goes. */
export function useFieldInSight(list: RefObject<ScrollViewInstance | null>) {
  if (Platform.OS === 'web') return null;
  const look = () => {
    const field = TextInput.State.currentlyFocusedInput();
    const inside = list.current?.firstElementChild;
    if (!list.current || !field || !inside?.contains(field)) return;
    const [seen, all, it] = [list.current, inside, field].map((x) => x.getBoundingClientRect());
    // In a field that is higher than the list, Android itself goes to the line that is written.
    if (Platform.OS === 'android' && it.height + 2 * ROOM > seen.height) return;
    // Counted from the beginning of the list, because Android may be moving it a little at the same moment.
    const now = seen.top - all.top;
    const y = Math.max(0, Math.min(now, it.top - all.top - ROOM), it.bottom - all.top + ROOM - seen.height);
    if (Math.abs(y - now) > 1) list.current.scrollTo({ y });
  };
  return { onLayout: look, onContentSizeChange: look };
}
