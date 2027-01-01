// The three things somebody gets for a feeling: an ayah, a dua and a small good deed.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { rtl, t } from '../i18n';
import type { Passage } from '../lib/duas.ts';
import { FEELINGS, type Deed, type Feeling } from '../lib/feelings.ts';
import { ayahEnd } from '../lib/quran.ts';
import { side } from '../native/side';
import { HADITHS, hadithSource } from '../state/daily';
import { LANGUAGES, surahName, useText } from '../state/quran';
import { useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { open } from './guide';
import { Arabic, Btn, Chip, Txt } from './ui';

export const openFeeling = (f: Feeling) => router.push(`/feeling/${f.id}`);

/** All feelings, or the first ones with a way to the rest. */
export function Feelings({ few }: { few?: number }) {
  return (
    <View style={styles.chips}>
      {FEELINGS.slice(0, few).map((f) => <Chip key={f.id} label={t(f.title)} onPress={() => openFeeling(f)} />)}
      {few ? <Chip label={t('More feelings')} icon="plus" onPress={() => router.push('/feeling')} /> : null}
    </View>
  );
}

/** A passage of the Quran with its meaning, in the letters and the language chosen for the Quran. */
export function PassageText({ q: [s, from, to] }: { q: Passage }) {
  const { c } = useTheme();
  const q = useApp((x) => x.quran);
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const ar = useText('ar', true);
  // Whoever reads the app in Arabic gets the words themselves, as with the duas.
  const meaning = useText(rtl() ? null : lang.id, true);
  const part = (text: readonly (readonly string[])[] | null) => text?.[s - 1].slice(from - 1, to);
  const words = part(ar);
  return (
    <View style={{ gap: 14, minHeight: 120 }}>
      {words && <Arabic font={q.font === 'amiri' ? 'quran' : 'quranAlt'} size={q.arabicSize}>{words.map((v, i) => `${v}\u00A0${ayahEnd(from + i)}`).join(' ')}</Arabic>}
      {meaning && <Txt size={17} style={lang.rtl ? { writingDirection: 'rtl', textAlign: side('right') } : undefined}>{part(meaning)!.join(' ')}</Txt>}
      <Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{`${t('Quran')} ${surahName(s)} ${s}:${from}${to > from ? `-${to}` : ''}`}</Txt>
    </View>
  );
}

export function DeedView({ deed }: { deed: Deed }) {
  const { c } = useTheme();
  const h = HADITHS.find((x) => x.id === deed.hadith)!;
  return (
    <View style={{ gap: 12 }}>
      <Txt kind="heading">{t(deed.title)}</Txt>
      {h.ctx ? <Txt kind="small">{t(h.ctx)}</Txt> : null}
      {rtl() ? <Arabic size={21}>{h.ar}</Arabic> : <Txt color={c.soft}>{h.en}</Txt>}
      <Txt kind="small" color={c.primary} style={{ fontFamily: F.strong }}>{hadithSource(h)}</Txt>
      {deed.go ? <Btn kind="soft" title={t('Begin')} label={t(deed.title)} onPress={() => open(deed.go!)} style={{ alignSelf: 'flex-start', minHeight: 44 }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
