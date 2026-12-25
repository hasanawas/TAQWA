// Letters that Outfit and Figtree do not have. Phones have some of their own for Arabic,
// but only in one weight, so titles would look like any other text.
import { Alexandria_600SemiBold } from '@expo-google-fonts/alexandria/600SemiBold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import * as Font from 'expo-font';
import type { ReactNode } from 'react';

type Script = { letters: RegExp; plain: string; strong: string; fonts: Record<string, Font.FontSource> };
const SCRIPTS: Record<string, Script> = {
  ar: { letters: /[\u0600-\u06ff]/, plain: 'IBMPlexSansArabic_400Regular', strong: 'Alexandria_600SemiBold', fonts: { IBMPlexSansArabic_400Regular, Alexandria_600SemiBold } },
};
const ready = new Set<string>();

/** Gets the letters of a language, if it needs any. Without them the phone shows its own. */
export async function loadScript(language: string) {
  const script = SCRIPTS[language];
  if (!script || ready.has(language)) return;
  try {
    await Font.loadAsync(script.fonts);
    ready.add(language);
  } catch {} // the phone's own letters are fine too
}

const holds = (children: ReactNode, letters: RegExp): boolean =>
  typeof children === 'string' ? letters.test(children) : Array.isArray(children) && children.some((x) => holds(x, letters));

/** The script a text needs, if it is one of these. */
export const scriptOf = (children: ReactNode) => Object.keys(SCRIPTS).find((id) => holds(children, SCRIPTS[id].letters));
/** The font for a script, or undefined while the phone's own letters have to do. */
export const scriptFont = (id: string, strong: boolean) => (ready.has(id) ? SCRIPTS[id][strong ? 'strong' : 'plain'] : undefined);
/** The font for a field, by the letters that stand in it. */
export function fieldFont({ value, placeholder }: { value?: string; placeholder?: string }, strong = false) {
  const script = scriptOf(value || placeholder);
  return script && scriptFont(script, strong);
}
