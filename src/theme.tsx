import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { colorAt, colorsOf, paperOf, type Colors, type ThemeColor } from './lib/colors.ts';
import { useTextScale } from './native/size';
import { useNow } from './state/clock';
import { useApp } from './state/store';

export type { Colors };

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
  /** The theme they belong to. */
  color: ThemeColor;
  /** How much larger than usual the text is: the phone's own setting times the one in the app. */
  scale: number;
  /** A text size, scaled. `most` holds the scale back where the room is fixed. */
  fs: (n: number, most?: number) => number;
  /** The phone's own setting, for Arabic, which has its own sizes in the app. */
  phone: number;
};
const Context = createContext<Theme>({ c: colorsOf('emerald', false), color: 'emerald', scale: 1, fs: (n) => n, phone: 1 });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const phone = useTextScale();
  const look = useApp((s) => s.look);
  const now = useNow();
  const night = now ? now.ms < now.today.sunrise || now.ms >= now.today.maghrib : system === 'dark';
  const isDark = look.theme === 'dark' || (look.theme === 'system' && system === 'dark') || (look.theme === 'sun' && night);
  const color = look.byPrayer && now ? colorAt(now.ms, now.today) : look.color;
  const value = useMemo<Theme>(() => {
    const scale = Math.min(MOST, look.text * phone);
    return {
      c: colorsOf(color, isDark, look.black),
      color,
      scale,
      fs: (n, most = MOST) => Math.round(n * Math.min(scale, most) * 10) / 10,
      phone: Math.min(1.4, Math.max(1, phone)),
    };
  }, [isDark, color, look.black, look.text, phone]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useTheme = () => useContext(Context);

/** What is inside stands on the paper that the person chose for reading the Quran. */
export function QuranPaper({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const paper = useApp((s) => s.quran.design.paper);
  const value = useMemo(() => (paper === 'app' ? theme : { ...theme, c: paperOf(theme.color, paper) }), [theme, paper]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
