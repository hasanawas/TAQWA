import { createContext, useContext } from 'react';
import { Platform, useWindowDimensions, type ViewStyle } from 'react-native';

/** Wider than this, a line of text gets hard to follow. On a computer or a tablet the words of a page stand in a column. */
export const COLUMN = 680;
export const column: ViewStyle = { width: '100%', maxWidth: COLUMN, alignSelf: 'center' };

/** Where the parts of the app are found: in a bar at the bottom, in a narrow bar at the side, or in a menu at the side with words. */
export type Menu = 'bottom' | 'rail' | 'side';
const ROOM: Record<Menu, number> = { bottom: 0, rail: 92, side: 264 };
// A phone on its side is wide, but not high enough for a menu.
const menuOf = (width: number, height: number): Menu => (width < 700 || height < 500 ? 'bottom' : width < 1040 ? 'rail' : 'side');
export function useMenu(): Menu {
  const { width, height } = useWindowDimensions();
  return menuOf(width, height);
}

type Size = { width: number; height: number };
/** Part of a page can be narrower than a page usually is, such as one of two columns or a panel. What is in it then measures itself by that. */
export const Room = createContext<Size | null>(null);
/** The room for what a page shows. */
export function useSize(): Size {
  const { width, height } = useWindowDimensions();
  return useContext(Room) ?? { width: Math.min(width - ROOM[menuOf(width, height)], COLUMN), height };
}
/** The whole width of a page, beside the menu. */
export function useArea(): number {
  const { width, height } = useWindowDimensions();
  return width - ROOM[menuOf(width, height)];
}
export const menuWidth = (menu: Menu) => ROOM[menu];

// Browsers have a text size of their own in their settings. Usually it is 16.
const BROWSER = Platform.OS === 'web' && typeof document !== 'undefined' ? parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1 : 1;
/** How much larger than usual the person set text on their phone, or in their browser. */
export function useTextScale(): number {
  const { fontScale } = useWindowDimensions();
  return Platform.OS === 'web' ? BROWSER : fontScale || 1;
}
