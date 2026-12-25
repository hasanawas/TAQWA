import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useNow } from './state/clock';
import { useApp } from './state/store';

const light = {
  dark: false,
  bg: '#FAF8F0',
  raised: '#FFFEFB',
  sunken: '#F0EEE2',
  line: '#E1DECF',
  text: '#202B26',
  soft: '#55635B',
  faint: '#9AA69D',
  primary: '#0B6B50',
  onPrimary: '#FAF8F0',
  tint: '#E2ECE1',
  onTint: '#064E3B',
  wall: '#064E3B',
  wallRaised: '#0B6B50',
  onWall: '#FAF8F0',
  onWallSoft: '#B4CFBB',
  gold: '#D6B56D',
  danger: '#9A3B2F',
  scrim: 'rgba(3, 30, 23, 0.55)',
};
export type Colors = typeof light;
const dark: Colors = {
  dark: true,
  bg: '#081A15',
  raised: '#10291F',
  sunken: '#0C2119',
  line: '#1F3C32',
  text: '#F1EEE2',
  soft: '#A9BDB0',
  faint: '#5F776B',
  primary: '#A7C4AE',
  onPrimary: '#06271E',
  tint: '#15362A',
  onTint: '#D5E4D7',
  wall: '#0A2A21',
  wallRaised: '#11402F',
  onWall: '#FAF8F0',
  onWallSoft: '#A7C4AE',
  gold: '#D6B56D',
  danger: '#E8A192',
  scrim: 'rgba(0, 0, 0, 0.6)',
};

/** Fonts. Outfit carries titles and numbers, Figtree carries reading text. */
export const F = {
  title: 'Outfit_600SemiBold',
  number: 'Outfit_500Medium',
  text: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  strong: 'Figtree_600SemiBold',
  arabic: 'Amiri_400Regular',
  arabicBold: 'Amiri_700Bold',
  quran: 'AmiriQuran_400Regular',
  quranAlt: 'ScheherazadeNew_400Regular',
} as const;

type Theme = { c: Colors; /** Scales a text size by the user's choice. */ fs: (n: number) => number };
const Context = createContext<Theme>({ c: light, fs: (n) => n });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const look = useApp((s) => s.look);
  const now = useNow();
  const night = now ? now.ms < now.today.sunrise || now.ms >= now.today.maghrib : system === 'dark';
  const isDark = look.theme === 'dark' || (look.theme === 'system' && system === 'dark') || (look.theme === 'sun' && night);
  const value = useMemo<Theme>(() => ({ c: isDark ? dark : light, fs: (n) => Math.round(n * look.text * 10) / 10 }), [isDark, look.text]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useTheme = () => useContext(Context);
