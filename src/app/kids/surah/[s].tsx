import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { KnowBtn } from '../../../components/kids';
import { RecitalBar } from '../../../components/recital';
import { Arabic, Btn, Card, Page, Press, Txt, useLeave } from '../../../components/ui';
import { rtl, t } from '../../../i18n';
import { ayahEnd, BASMALAH } from '../../../lib/quran.ts';
import { KID_SURAHS } from '../../../lib/kids.ts';
import { wordsOf } from '../../../lib/recite.ts';
import { side } from '../../../native/side';
import { LANGUAGES, surahName, useText } from '../../../state/quran';
import { getReady, recite, stopReciting, useBeat, useRecital } from '../../../state/recite';
import { useApp } from '../../../state/store';
import { useTheme } from '../../../theme';

export default function KidSurah() {
  const { s } = useLocalSearchParams<{ s: string }>();
  return KID_SURAHS.includes(Number(s)) ? <Learn key={s} s={Number(s)} /> : <Redirect href="/kids" />;
}

/** A short surah in large letters. A tap on an ayah recites from there, and the word that is heard lights up. */
function Learn({ s }: { s: number }) {
  const { c } = useTheme();
  const ar = useText('ar', true)?.[s - 1];
  const language = useApp((x) => x.quran.language);
  const meaning = useText(language, true)?.[s - 1];
  const font = useApp((x) => x.quran.font) === 'amiri' ? 'quran' : 'quranAlt';
  const now = useRecital();
  const at = now?.at.s === s ? now.at.a : null;
  const gone = !!now && now.at.s !== s;
  useEffect(() => getReady(), []);
  // The recitation ends with this surah, and when the page is left.
  useEffect(() => { if (gone) stopReciting(); }, [gone]);
  useLeave(stopReciting);
  const way = LANGUAGES.find((l) => l.id === language)?.rtl;
  return (
    <View style={{ flex: 1 }}>
      <Page title={surahName(s)}>
        {!now && <Btn icon="play" title={t('Listen')} onPress={() => recite({ s, a: 1 })} style={{ marginTop: 6, marginBottom: 14 }} />}
        <Card style={styles.page}>
          {s !== 1 && <Arabic font={font} center size={25} color={c.soft}>{BASMALAH}</Arabic>}
          {ar?.map((text, i) => (
            <Press key={i} feel="row" onPress={() => recite({ s, a: i + 1 })} accessibilityHint={t('Plays this ayah')} style={[styles.ayah, at === i + 1 && { backgroundColor: c.tint }]}>
              <Arabic font={font} center size={31}>{at === i + 1 ? <Lit text={text} /> : text}{` ${ayahEnd(i + 1)}`}</Arabic>
              {!rtl() && meaning ? <Txt center color={c.soft} style={way && { writingDirection: 'rtl', textAlign: side('right') }}>{meaning[i]}</Txt> : null}
            </Press>
          ))}
        </Card>
        <View style={{ marginTop: 20 }}><KnowBtn id={`surah/${s}`} /></View>
      </Page>
      <RecitalBar low />
    </View>
  );
}

function Lit({ text }: { text: string }) {
  const { c } = useTheme();
  const w = useBeat()?.w;
  return wordsOf(text).map(({ word, n }, i) => (
    <Text key={i}>{i ? ' ' : ''}{n && n === w ? <Text style={{ backgroundColor: `${c.gold}80` }}>{word}</Text> : word}</Text>
  ));
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 8, paddingVertical: 12, gap: 4 },
  ayah: { borderRadius: 16, paddingHorizontal: 10, paddingVertical: 10 },
});
