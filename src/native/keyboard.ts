// The keyboard of a phone lies above the app and takes none of its room away. So pages and panels stand in a
// <KeyboardAvoidingView behavior="padding">, which makes them shorter. A browser does all of this by itself.
import { useRef, type RefObject } from 'react';
import { Platform, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

/** When a list gets shorter, it moves until the field someone types in is seen again. Android's lists do that themselves. */
export function useFieldInSight(list: RefObject<ScrollViewInstance | null>) {
  const at = useRef(0);
  if (Platform.OS !== 'ios') return null;
  return {
    scrollEventThrottle: 32,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => { at.current = e.nativeEvent.contentOffset.y; },
    onLayout: () => {
      const field = TextInput.State.currentlyFocusedInput();
      if (!field || !list.current?.contains(field)) return;
      const hidden = field.getBoundingClientRect().bottom + 16 - list.current.getBoundingClientRect().bottom;
      if (hidden > 0) list.current.scrollTo({ y: at.current + hidden });
    },
  };
}
