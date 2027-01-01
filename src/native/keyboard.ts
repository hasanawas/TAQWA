// The keyboard of a phone lies above the app and takes none of its room away. So pages and panels stand in a
// <KeyboardAvoidingView behavior="padding">, which makes them shorter. A browser does all of this by itself.
import type { RefObject } from 'react';
import { Platform, TextInput, type ScrollViewInstance } from 'react-native';

const ROOM = 16;

/** When the keyboard makes a list shorter, the list moves until all of the field someone types in is seen. */
export function useFieldInSight(list: RefObject<ScrollViewInstance | null>) {
  if (Platform.OS === 'web') return null;
  return {
    onLayout: () => {
      const field = TextInput.State.currentlyFocusedInput();
      const inside = list.current?.firstElementChild;
      if (!list.current || !field || !inside?.contains(field)) return;
      const [seen, all, it] = [list.current, inside, field].map((x) => x.getBoundingClientRect());
      // Counted from the beginning of the list, because Android may be moving it a little at the same moment.
      const y = it.bottom + ROOM - all.top - seen.height;
      if (y > seen.top - all.top) list.current.scrollTo({ y });
    },
  };
}
