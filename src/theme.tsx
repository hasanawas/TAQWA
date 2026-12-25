import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useTextScale } from './native/size';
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

/** Text never grows more than this, however the phone and the app are set. */
const MOST = 1.7;

type Theme = {
  c: Colors;
  /** How much larger than usual the text is: the phone's own setting times the one in the app. */
  scale: number;
  /** A text size, scaled. `most` holds the scale back where the room is fixed. */
  fs: (n: number, most?: number) => number;
  /** The phone's own setting, for Arabic, which has its own sizes in the app. */
  phone: number;
};
const Context = createContext<Theme>({ c: light, scale: 1, fs: (n) => n, phone: 1 });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const phone = useTextScale();
  const look = useApp((s) => s.look);
  const now = useNow();
  const night = now ? now.ms < now.today.sunrise || now.ms >= now.today.maghrib : system === 'dark';
  const isDark = look.theme === 'dark' || (look.theme === 'system' && system === 'dark') || (look.theme === 'sun' && night);
  const value = useMemo<Theme>(() => {
    const scale = Math.min(MOST, look.text * phone);
    return {
      c: isDark ? dark : light,
      scale,
      fs: (n, most = MOST) => Math.round(n * Math.min(scale, most) * 10) / 10,
      phone: Math.min(1.4, Math.max(1, phone)),
    };
  }, [isDark, look.text, phone]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useTheme = () => useContext(Context);
