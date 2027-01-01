// The words of the prayer.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { rtl, t } from '../i18n';
import { side } from '../native/side';
import { LANGUAGES, refText, useText } from '../state/quran';
import { useApp } from '../state/store';
import { PARTS, wordIn, type PrayerWord, type Said } from '../state/words';
import { useTheme, type Colors } from '../theme';
import { Arabic, Btn, Press, Txt } from './ui';

/** The gold of a word that is known. On light paper it is darker, so that it can be read. */
export const knownInk = (c: Colors) => (c.dark ? c.gold : '#87600F');
/** In Arabic a word is explained, in other languages it is translated. */
export const meaningOf = (w: PrayerWord) => (rtl() ? w.ex : w.en);

/** An ayah in which the words someone knows are gold. Put it inside a text. */
export function WithKnown({ text, only }: { text: string; /** Just this word, known or not. */ only?: string }) {
  const { c } = useTheme();
  const known = useApp((s) => s.words.known);
  const out: (string | { word: string })[] = [];
  text.split(' ').forEach((word, i) => {
    const id = wordIn(word);
    const space = i ? ' ' : '';
    if (id && (only ? id === only : known[id])) out.push(space, { word });
    else if (typeof out[out.length - 1] === 'string') out[out.length - 1] += `${space}${word}`;
    else out.push(`${space}${word}`);
  });
  return out.map((x, i) => (typeof x === 'string' ? x : <Text key={i} style={{ color: knownInk(c) }}>{x.word}</Text>));
}

/** A line of the prayer, each word above its meaning. */
export function SaidLine({ words, onTouch }: { words: Said[]; onTouch?: (id: string) => void }) {
  const { c } = useTheme();
  const known = useApp((s) => s.words.known);
  return (
    <View style={[styles.line, { direction: 'rtl' }]}>
      {words.map((w, i) => {
        const on = !!known[w.id];
        return (
          <Press key={i} disabled={!onTouch} onPress={() => onTouch?.(w.id)} accessibilityLabel={rtl() ? w.ar : `${w.ar}, ${w.en}`} style={[styles.word, { opacity: 1 }]}>
            <Arabic font={on ? 'arabicBold' : 'arabic'} center size={25} line={1.7} color={on ? knownInk(c) : c.text}>{w.ar}</Arabic>
            {!rtl() && w.en ? <Txt kind="tiny" center>{w.en}</Txt> : null}
          </Press>
        );
      })}
    </View>
  );
}

/** Where a word is said in the prayer, and an ayah that has it. */
export function WordMore({ w, onDone }: { w: PrayerWord; onDone?: () => void }) {
  const { c } = useTheme();
  const q = useApp((s) => s.quran);
  const ar = useText('ar');
  const lang = LANGUAGES.find((l) => l.id === q.language) ?? LANGUAGES[0];
  const meaning = useText(lang.id);
  const part = PARTS.find((p) => p.words.some((x) => x.id === w.id));
  const [s, a] = (w.at ?? '').split(':').map(Number);
  return (
    <View style={{ gap: 18 }}>
      {part && (
        <View style={{ gap: 6 }}>
          <Txt kind="small">{t('In the prayer: {part}', { part: t(part.title) })}</Txt>
          <Arabic size={23} line={1.9}>
            {part.words.map((x, i) => <Text key={i} style={x.id === w.id ? { color: knownInk(c) } : undefined}>{`${i ? ' ' : ''}${x.ar}`}</Text>)}
          </Arabic>
        </View>
      )}
      {w.at && ar && (
        <View style={{ gap: 6 }}>
          <Txt kind="small">{w.n === 1 ? t('Once in the Quran') : t('{n} times in the Quran, such as here:', { n: w.n })}</Txt>
          <Arabic font="quran" size={23}><WithKnown text={ar[s - 1][a - 1]} only={w.id} /></Arabic>
          {meaning && <Txt color={c.soft} style={lang.rtl ? { writingDirection: 'rtl', textAlign: side('right') } : undefined}>{meaning[s - 1][a - 1]}</Txt>}
          <Btn title={refText({ s, a })} kind="plain" icon="book-open-text" onPress={() => { onDone?.(); router.push(`/reader?s=${s}&a=${a}`); }} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 10, paddingVertical: 12 },
  word: { alignItems: 'center', maxWidth: 130, minHeight: 44 },
});
