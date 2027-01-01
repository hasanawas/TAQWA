// The three things somebody gets for a feeling: an ayah, a dua and a small good deed.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { rtl, t } from '../i18n';
import type { Passage } from '../lib/duas.ts';
import { FEELINGS, type Deed, type Feeling } from '../lib/feelings.ts';
import { ayahEnd } from '../lib/quran.ts';
import { side } from '../native/side';
import { useSize } from '../native/size';
import { HADITHS, hadithSource } from '../state/daily';
import { LANGUAGES, surahName, useText } from '../state/quran';
import { useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { open } from './guide';
import { Mood } from './Mood';
import { Arabic, Btn, Press, Txt } from './ui';

export const openFeeling = (f: Feeling) => router.push(`/feeling/${f.id}`);

/** All feelings, each in its window, or the first ones. */
export function Feelings({ few }: { few?: boolean }) {
  const { c } = useTheme();
  const room = useSize().width - 40;
  const columns = few ? Math.max(4, Math.floor(room / 90)) : Math.max(3, Math.floor(room / 118));
  const each = Math.floor((room - (columns - 1) * 8) / columns);
  return (
    <View style={[styles.windows, { rowGap: few ? 16 : 22 }]}>
      {FEELINGS.slice(0, few ? columns * (columns > 5 ? 1 : 2) : undefined).map((f) => (
        <Press key={f.id} feel="push" onPress={() => openFeeling(f)} style={{ width: each, alignItems: 'center', gap: 7 }}>
          <Mood feeling={f.id} width={Math.min(few ? 66 : 88, each - 8)} />
          <Txt kind="small" center color={c.text} fit={each} style={{ fontFamily: F.medium }}>{t(f.title)}</Txt>
        </Press>
      ))}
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

const styles = StyleSheet.create({ windows: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 } });
