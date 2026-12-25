// Letters that Outfit and Figtree do not have. Phones have some of their own for these scripts,
// but only in one weight, so titles would look like any other text.
import { HindMadurai_400Regular } from '@expo-google-fonts/hind-madurai/400Regular';
import { HindMadurai_600SemiBold } from '@expo-google-fonts/hind-madurai/600SemiBold';
import { NotoSansSinhala_400Regular } from '@expo-google-fonts/noto-sans-sinhala/400Regular';
import { NotoSansSinhala_600SemiBold } from '@expo-google-fonts/noto-sans-sinhala/600SemiBold';
import * as Font from 'expo-font';
import type { ReactNode } from 'react';

type Script = { letters: RegExp; plain: string; strong: string; fonts: Record<string, Font.FontSource> };
const SCRIPTS: Record<string, Script> = {
  ta: { letters: /[\u0b80-\u0bff]/, plain: 'HindMadurai_400Regular', strong: 'HindMadurai_600SemiBold', fonts: { HindMadurai_400Regular, HindMadurai_600SemiBold } },
  si: { letters: /[\u0d80-\u0dff]/, plain: 'NotoSansSinhala_400Regular', strong: 'NotoSansSinhala_600SemiBold', fonts: { NotoSansSinhala_400Regular, NotoSansSinhala_600SemiBold } },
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
export function fieldFont({ value, placeholder }: { value?: string; placeholder?: string }) {
  const script = scriptOf(value || placeholder);
  return script && scriptFont(script, false);
}
