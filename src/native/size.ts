import { Platform, useWindowDimensions } from 'react-native';

/** Wider than this, a line of text gets hard to follow. Tablets show the app as a column. */
export const COLUMN = 640;

/** The room the app has. In a browser on a computer that is the phone-sized frame drawn by public/index.html. */
export function useSize(): { width: number; height: number } {
  const { width, height } = useWindowDimensions();
  if (Platform.OS === 'web' && width >= 640 && height >= 600) return { width: 402, height: Math.min(874, height - 48) };
  return { width: Math.min(width, COLUMN), height };
}

// Browsers have a text size of their own in their settings. Usually it is 16.
const BROWSER = Platform.OS === 'web' && typeof document !== 'undefined' ? parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1 : 1;
/** How much larger than usual the person set text on their phone, or in their browser. */
export function useTextScale(): number {
  const { fontScale } = useWindowDimensions();
  return Platform.OS === 'web' ? BROWSER : fontScale || 1;
}
