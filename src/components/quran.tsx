// Pieces of the Quran reader.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { rtl, t } from '../i18n';
import type { Ayah } from '../lib/quran.ts';
import { side } from '../native/side';
import { copyText, shareText } from '../native/share';
import { isSaved, keepPlace, LANGUAGES, refText, setMark, surahs, toggleSaved, useText } from '../state/quran';
import { recite } from '../state/recite';
import { patch, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { PageStyle } from './mushaf';
import { Arabic, Btn, Choice, Pick, Row, Section, Stepper, Toggle, Txt } from './ui';

/** The head of a surah: its name on an emerald band, then the basmalah. */
export function SurahHead({ s, basmalah, size, font }: { s: number; basmalah: string; size: number; font: 'quran' | 'quranAlt' }) {
  const { c } = useTheme();
  const x = surahs[s - 1];
  return (
    <View style={{ gap: 14, marginTop: 14, marginBottom: 10 }}>
      <View style={[styles.head, { backgroundColor: c.wall }]} accessible accessibilityRole="header" accessibilityLabel={rtl() ? `سورة ${x.ar}` : `${x.en}, ${x.meaning}`}>
        <Svg width={30} height={36} style={styles.left} aria-hidden><Path d={archPath(26, 32, 2, 2, 3)} fill="none" stroke={c.gold} strokeWidth={1.4} /></Svg>
        <View style={{ alignItems: 'center', gap: 1 }}>
          <Arabic font="arabicBold" center size={25} line={1.6} color={c.onWall}>{`سورة ${x.ar}`}</Arabic>
          <Txt kind="tiny" center color={c.onWallSoft}>{`${rtl() ? '' : `${x.en} · ${x.meaning} · `}${t('{n} ayahs', { n: x.count })} · ${x.type === 'meccan' ? t('Makkah') : t('Madinah')}`}</Txt>
        </View>
        <Svg width={30} height={36} style={styles.right} aria-hidden><Path d={archPath(26, 32, 2, 2, 3)} fill="none" stroke={c.gold} strokeWidth={1.4} /></Svg>
      </View>
      {/* Al-Fatihah has it as its first ayah, and At-Tawbah begins without it. */}
      {s !== 1 && s !== 9 && <Arabic font={font} center size={size} color={c.text}>{basmalah}</Arabic>}
    </View>
  );
}

/** What can be done with one ayah. */
export function AyahActions({ x, onDone }: { x: Ayah; onDone: () => void }) {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const ar = useText('ar');
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const meaning = useText(lang.id);
  const [did, setDid] = useState<'copied' | 'kept' | null>(null);
  const saved = isSaved(q, x);
  const marked = q.mark?.s === x.s && q.mark.a === x.a;
  const text = [ar?.[x.s - 1][x.a - 1], meaning?.[x.s - 1][x.a - 1], `${t('Quran')} ${refText(x)}`].filter(Boolean).join('\n\n');
  return (
    <>
      {meaning ? <Txt style={lang.rtl ? { writingDirection: 'rtl', textAlign: side('right') } : undefined}>{meaning[x.s - 1][x.a - 1]}</Txt> : null}
      <Txt kind="tiny" style={{ marginTop: 6, marginBottom: 8 }}>{`${lang.name}, ${lang.by}`}</Txt>
      <Btn
        title={did === 'kept' ? t('The bookmark is here') : marked ? t('Take the bookmark away') : t('Put my bookmark here')}
        kind={marked && did !== 'kept' ? 'plain' : 'soft'}
        icon={did === 'kept' ? 'check' : undefined}
        onPress={() => {
          if (marked) { setMark(null); onDone(); return; }
          keepPlace(x);
          setMark(x);
          setDid('kept');
          setTimeout(onDone, 700);
        }}
        style={{ marginBottom: 6 }}
      />
      <Row first arrow={false} icon="play" title={t('Listen from here')} onPress={() => { recite(x); onDone(); }} />
      <Row icon="brain" title={t('Learn it by heart')} onPress={() => { onDone(); router.push(`/memorise/learn?s=${x.s}&a=${x.a}`); }} />
      <Row arrow={false} icon="bookmark-simple" title={saved ? t('Take out of saved') : t('Save this ayah')} onPress={() => { toggleSaved(x); onDone(); }} />
      <Row arrow={false} icon={did === 'copied' ? 'check' : 'copy'} title={did === 'copied' ? t('Copied') : t('Copy')} onPress={() => void copyText(text).then(() => { setDid('copied'); setTimeout(onDone, 700); })} />
      <Row arrow={false} icon="share-network" title={t('Share')} onPress={() => void shareText(text)} />
      <Txt kind="tiny" color={c.soft} style={{ marginTop: 6 }}>{t('A translation gives the meaning as its writer understood it. Only the Arabic is the Quran.')}</Txt>
    </>
  );
}

export function QuranText() {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const [languages, setLanguages] = useState(false);
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  if (languages) {
    return <Pick options={LANGUAGES.map((l) => ({ id: l.id, label: l.name, hint: l.by }))} value={lang.id} onChange={(language) => { patch('quran', { language, meaning: true }); setLanguages(false); }} />;
  }
  // The page may not go blank, so the last thing shown cannot be switched off.
  const only = (k: 'arabic' | 'meaning' | 'transliteration') => q[k] && [q.arabic, q.meaning, q.transliteration].filter(Boolean).length === 1;
  const line = (k: 'arabic' | 'meaning' | 'transliteration', title: string, hint?: string, first?: boolean) => (
    <Row first={first} title={title} hint={hint} right={<Toggle label={title} on={q[k]} disabled={only(k)} onChange={(on) => patch('quran', { [k]: on })} />} />
  );
  const language = <Row title={t('Language of the meaning')} hint={`${lang.name}, ${lang.by}`} onPress={() => setLanguages(true)} />;
  if (q.printed) return <><PageStyle />{language}<Txt kind="tiny" color={c.soft} style={{ marginTop: 8 }}>{t('Tap an ayah to see its meaning, save it or share it.')}</Txt></>;
  return (
    <>
      <PageStyle />
      {line('arabic', t('Arabic'))}
      {line('meaning', t('Meaning'))}
      {!rtl() && line('transliteration', t('Arabic in Latin letters'), t('A help for beginners. It cannot show every sound'))}
      {language}
      <Section title={t('Arabic letters')}>
        <Choice label={t('Arabic letters')} options={[{ id: 'amiri', label: 'Amiri' }, { id: 'scheherazade', label: 'Scheherazade' }]} value={q.font} onChange={(font) => patch('quran', { font })} />
        <Arabic font={q.font === 'amiri' ? 'quran' : 'quranAlt'} center size={q.arabicSize} style={{ marginVertical: 8 }}>ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ</Arabic>
        <Row title={t('Size of the Arabic')} right={<Stepper label={t('Size of the Arabic')} value={q.arabicSize} min={20} max={52} step={2} onChange={(arabicSize) => patch('quran', { arabicSize })} />} />
        <Row title={t('Size of the meaning')} right={<Stepper label={t('Size of the meaning')} value={q.meaningSize} min={13} max={28} onChange={(meaningSize) => patch('quran', { meaningSize })} />} />
      </Section>
      <Txt kind="tiny" color={c.soft} style={{ marginTop: 8, fontFamily: F.text }}>{t('With only the Arabic switched on, the page reads like a mushaf. Tap an ayah to see its meaning.')}</Txt>
    </>
  );
}

const styles = StyleSheet.create({
  head: { borderRadius: 18, paddingVertical: 10, paddingHorizontal: 46, minHeight: 76, justifyContent: 'center' },
  left: { position: 'absolute', left: 14, top: 20 },
  right: { position: 'absolute', right: 14, top: 20 },
});
