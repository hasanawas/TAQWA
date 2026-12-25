import { Platform } from 'react-native';
import { rtl } from '../i18n';

/**
 * The side of the screen a text stands on. Where the page runs from right to left, phones turn
 * `left` and `right` of a text around by themselves. Browsers do not, and neither do fields to write in.
 */
export function side(on: 'left' | 'right'): 'left' | 'right' {
  if (Platform.OS === 'web' || !rtl()) return on;
  return on === 'left' ? 'right' : 'left';
}
