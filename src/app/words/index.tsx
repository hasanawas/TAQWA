import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Lattice } from '../../components/Lattice';
import { meaningOf, SaidLine, WordMore } from '../../components/words';
import { Arabic, Btn, Note, Page, Progress, Row, Section, Sheet, Toggle, Txt } from '../../components/ui';
import { count, rtl, t } from '../../i18n';
import { useToday } from '../../state/clock';
import { patch, useApp } from '../../state/store';
import { anotherWord, dueWords, forgetWord, knownWords, learnWord, PARTS, SHARE, shareOf, wordById, WORDS, wordToday } from '../../state/words';
import { useTheme } from '../../theme';

/** The parts of the prayer with what is said in each, in order. */
const SAID = [...new Set(PARTS.map((p) => p.title))].map((title) => ({ title, lines: PARTS.filter((p) => p.title === title) }));
const percent = (x: number) => Math.round(x * 100);

/** One Arabic word a day, until the whole prayer is understood. */
export default function WordsPage() {
  const { c } = useTheme();
  const own = useApp((s) => s.words);
  const { key } = useToday();
  const [touched, setTouched] = useState<string | null>(null);
  const word = wordToday(own, key);
  const due = dueWords(own, key).length;
  const known = knownWords(own).length;
  const all = WORDS.length;
  const isKnown = !!word && !!own.known[word.id];
  const look = touched ? wordById(touched) : undefined;
  return (
    <Page title={t('Words of the prayer')}>
      <View style={[styles.wall, { backgroundColor: c.wall }]}>
        <Lattice height={210} />
        {word ? (
          <>
            <Txt kind="small" center color={c.onWallSoft}>{t("Today's word")}</Txt>
            <Arabic font="arabicBold" center size={56} line={1.6} color={c.gold}>{word.ar}</Arabic>
            {!rtl() && <Txt kind="strong" center color={c.onWall}>{word.tr}</Txt>}
            <Txt kind="heading" center color={c.onWall}>{meaningOf(word)}</Txt>
            {word.note && <Txt kind="small" center color={c.onWallSoft} style={{ marginTop: 4 }}>{t(word.note)}</Txt>}
            {!isKnown ? <Btn title={t('I know this word now')} kind="gold" onPress={() => learnWord(word.id)} style={styles.go} />
              : known < all ? <Btn title={t('One more word')} kind="wall" icon="plus" onPress={anotherWord} style={styles.go} /> : null}
            {isKnown && <Txt kind="small" center color={c.onWallSoft}>{t('Learned. Tomorrow there is a new one.')}</Txt>}
          </>
        ) : (
          <>
            <Txt kind="heading" center color={c.onWall}>{t('You know every word of the prayer')}</Txt>
            <Txt center color={c.onWallSoft}>{t('May Allah accept your prayers.')}</Txt>
          </>
        )}
      </View>
      {due > 0 && <Row first icon="question" title={count(due, '1 word to check', '{n} words to check')} hint={t('Do you still know what they mean?')} onPress={() => router.push('/words/check')} />}
      {word && <View style={{ marginTop: 18 }}><WordMore w={word} /></View>}

      <Section title={t('How far you are')}>
        <Progress value={known / all} color={known === all ? c.gold : undefined} />
        <Txt style={{ marginTop: 8 }}>{t('{n} of {all} words', { n: known, all })}</Txt>
        <Txt kind="small">{shareOf(own) >= 0.01 ? t('They make up {n}% of all the words in the Quran.', { n: percent(shareOf(own)) }) : t('The {all} words together make up {n}% of all the words in the Quran.', { n: percent(SHARE), all: WORDS.length })}</Txt>
        <Row title={t('Light up the words I know')} hint={t('In the Quran, when it is shown as text')} right={<Toggle label={t('Light up the words I know')} on={own.light} onChange={(light) => patch('words', { light })} />} />
      </Section>

      <Section title={t('What you say in the prayer')}>
        <Txt kind="small">{t('The words you know are gold. Tap any word to learn it.')}</Txt>
        {SAID.map(({ title, lines }) => (
          <View key={title} style={{ marginTop: 18 }}>
            <Txt kind="strong">{t(title)}</Txt>
            {lines.map((p) => <SaidLine key={p.from} words={p.words} onTouch={setTouched} />)}
          </View>
        ))}
      </Section>
      <Note>{t('The meanings are short and simple, to help you follow your prayer. They are no tafsir.')}</Note>

      <Sheet open={!!look} onClose={() => setTouched(null)} title={look ? (rtl() ? look.ar : look.tr) : ''}>
        {look && (
          <View style={{ gap: 12 }}>
            <Arabic font="arabicBold" center size={44} line={1.6} color={c.primary}>{look.ar}</Arabic>
            <Txt kind="heading" center>{meaningOf(look)}</Txt>
            {look.note && <Txt kind="small" center>{t(look.note)}</Txt>}
            <WordMore w={look} onDone={() => setTouched(null)} />
            {own.known[look.id]
              ? <Btn title={t('I do not know it any more')} kind="plain" onPress={() => { forgetWord(look.id); setTouched(null); }} />
              : <Btn title={t('I know this word now')} onPress={() => { learnWord(look.id); setTouched(null); }} />}
          </View>
        )}
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  wall: { borderRadius: 22, paddingHorizontal: 20, paddingVertical: 18, gap: 4, marginTop: 8, marginBottom: 6, overflow: 'hidden' },
  go: { marginTop: 14 },
});
