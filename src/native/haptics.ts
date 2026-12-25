import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { get } from '../state/store';

const buzz = (ms: number | number[]) => {
  if (typeof navigator !== 'undefined') navigator.vibrate?.(ms);
};
const run = (native: () => Promise<void>, web: number | number[]) => {
  if (Platform.OS === 'web') buzz(web);
  else native().catch(() => {}); // Phones without a vibration motor reject this.
};

/** A light tick for each count. */
export const tick = () => {
  if (get().haptics === 'all') run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), 12);
};
/** A clear double knock when a round is complete, so it can be felt without looking. */
export const knock = () => {
  if (get().haptics !== 'off') run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), [40, 60, 40]);
};
/** Confirms a switch or a mark. */
export const tap = () => {
  if (get().haptics === 'all') run(() => Haptics.selectionAsync(), 8);
};
