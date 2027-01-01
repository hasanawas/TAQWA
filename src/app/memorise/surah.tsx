import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AyahWindow } from '../../components/memorise';
import { Wall } from '../../components/Lattice';
import { Arabic, Box, Btn, Page, Press, Row, Sheet, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { GAPS, isDue } from '../../lib/memorise.ts';
import { daysBetween, parseKey } from '../../lib/time.ts';
import { useToday } from '../../state/clock';
import { beginSurah, knownIn, knowSurah, leaveSurah, nextIn } from '../../state/memorise';
import { refText, surahName, surahs } from '../../state/quran';
import { useApp } from '../../state/store';
import { useTheme } from '../../theme';

/** One surah: a window for each ayah, which fills with light as the ayah is known. */
export default function SurahPage() {
  const { c } = useTheme();
  const s = Number(useLocalSearchParams<{ s: string }>().s);
  const m = useApp((x) => x.memorise);
  const { key } = useToday();
  const [touched, setTouched] = useState<number | null>(null);
  const [ask, setAsk] = useState<'know' | 'leave' | null>(null);
  const surah = surahs[s - 1];
  if (!surah) return <Redirect href="/memorise/choose" />;
  const known = knownIn(m, s);
  const next = nextIn(m, s);
  const learn = (a: number) => router.push(`/memorise/learn?s=${s}&a=${a}`);
  const card = touched ? m.ayahs[`${s}:${touched}`] : undefined;
  const wait = card ? daysBetween(parseKey(key), parseKey(card[1])) : 0;
  const touch = (a: number) => (m.ayahs[`${s}:${a}`] ? setTouched(a) : learn(a));
  return (
    <Page title={surahName(s)}>
      <Wall height={150} style={styles.wall}>
        <Arabic font="arabicBold" center size={30} line={1.6} color={c.gold}>{surah.ar}</Arabic>
        <Txt kind="small" center color={c.onWallSoft}>{t('{n} of {all} ayahs', { n: known, all: surah.count })}</Txt>
        <View style={[styles.windows, { direction: 'rtl' }]}>
          {Array.from({ length: surah.count }, (_, i) => i + 1).map((a) => {
            const own = m.ayahs[`${s}:${a}`];
            return (
              <Press key={a} onPress={() => touch(a)} accessibilityLabel={`${refText({ s, a })}. ${own ? t('Known') : t('Not learned yet')}`}>
                <AyahWindow a={a} card={own} due={isDue(own, key)} next={next?.a === a} />
              </Press>
            );
          })}
        </View>
      </Wall>
      <Txt kind="small" style={{ marginVertical: 14 }}>{t('The more light is in a window, the firmer you know the ayah. Tap one to learn it.')}</Txt>
      {next && <Btn title={known ? t('Learn ayah {a}', { a: next.a }) : t('Begin')} onPress={() => { beginSurah(s); learn(next.a); }} style={{ marginBottom: 14 }} />}
      <Box>
        {next && <Row first icon="check" title={t('I know this surah already')} hint={t('The app then only asks it from time to time')} onPress={() => setAsk('know')} />}
        <Row first={!next} icon="book-open-text" title={t('Read it in the Quran')} onPress={() => router.push(`/reader?s=${s}&a=1`)} />
        {(known > 0 || m.surahs.includes(s)) && <Row icon="trash" danger title={t('Take it out of my surahs')} onPress={() => setAsk('leave')} />}
      </Box>

      <Sheet open={touched !== null} onClose={() => setTouched(null)} title={touched ? refText({ s, a: touched }) : ''}>
        {card && (
          <>
            <Txt>{wait <= 0 ? t('To be reviewed today.') : count(wait, 'You will be asked again tomorrow.', 'You will be asked again in {n} days.')}</Txt>
            <Txt kind="small" style={{ marginTop: 4, marginBottom: 14 }}>{t('Step {n} of {all}', { n: card[0] + 1, all: GAPS.length })}</Txt>
            <Btn title={t('Practise it now')} onPress={() => { const a = touched!; setTouched(null); learn(a); }} />
          </>
        )}
      </Sheet>
      <Sheet open={ask === 'know'} onClose={() => setAsk(null)} title={t('I know this surah already')}>
        <Txt style={{ marginBottom: 16 }}>{t('Good. The app asks you for its ayahs over the next two weeks, a few each day. What you have forgotten comes back more often.')}</Txt>
        <Btn title={t('Yes, I know it')} onPress={() => { knowSurah(s); setAsk(null); }} />
      </Sheet>
      <Sheet open={ask === 'leave'} onClose={() => setAsk(null)} title={t('Take it out of my surahs')}>
        <Txt style={{ marginBottom: 16 }}>{t('The app then forgets which of its ayahs you know, and no longer asks for them.')}</Txt>
        <Btn title={t('Take it out')} kind="danger" onPress={() => { leaveSurah(s); setAsk(null); }} />
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  wall: { paddingHorizontal: 12, marginTop: 6, gap: 4 },
  windows: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 },
});
