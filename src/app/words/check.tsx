import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { meaningOf } from '../../components/words';
import { Arabic, Btn, goBack, Page, Press, Progress, Txt } from '../../components/ui';
import { rtl, t } from '../../i18n';
import { knock } from '../../native/haptics';
import { useToday } from '../../state/clock';
import { get } from '../../state/store';
import { checkWord, dueWords, WORDS, type PrayerWord } from '../../state/words';
import { useTheme } from '../../theme';

const shuffled = <T,>(list: T[]): T[] => list.map((x) => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map(({ x }) => x);
type Ask = { w: PrayerWord; answers: PrayerWord[]; again?: boolean };
const ask = (w: PrayerWord, again = false): Ask => ({ w, again, answers: shuffled([w, ...shuffled(WORDS.filter((x) => x.id !== w.id)).slice(0, 3)]) });

/** Which meaning belongs to the word? A wrong answer comes again at the end. */
export default function CheckWords() {
  const { c } = useTheme();
  const { key } = useToday();
  const [asks, setAsks] = useState(() => shuffled(dueWords(get().words, key)).slice(0, 10).map((w) => ask(w)));
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const now = asks[at];
  if (!now) {
    return (
      <Page title={t('Words of the prayer')} footer={<Btn title={t('Done')} onPress={goBack} />}>
        <Txt kind="title" style={{ marginTop: 20 }}>{t('Well done')}</Txt>
        <Txt style={{ marginTop: 8 }}>{t('Listen for these words in your next prayer.')}</Txt>
      </Page>
    );
  }
  const choose = (id: string) => {
    if (chosen) return;
    setChosen(id);
    const right = id === now.w.id;
    if (!now.again) checkWord(now.w.id, right ? 'knew' : 'forgot');
    if (right) knock();
    else setAsks([...asks, ask(now.w, true)]);
  };
  return (
    <Page title={t('Words of the prayer')} footer={chosen ? <Btn title={t('Go on')} onPress={() => { setChosen(null); setAt(at + 1); }} /> : undefined}>
      <Progress value={at / asks.length} />
      <Arabic font="arabicBold" center size={56} line={1.7} color={c.primary} style={{ marginTop: 20 }}>{now.w.ar}</Arabic>
      <Txt kind="small" center>{rtl() ? t('What does it mean?') : now.w.tr}</Txt>
      <View style={{ gap: 10, marginTop: 24 }}>
        {now.answers.map((x) => {
          const right = chosen && x.id === now.w.id;
          const wrong = chosen === x.id && !right;
          return (
            <Press key={x.id} feel="push" onPress={() => choose(x.id)} accessibilityState={{ disabled: !!chosen, selected: chosen === x.id }} style={[styles.answer, { borderColor: right ? c.primary : wrong ? c.danger : c.line, backgroundColor: right ? c.tint : c.raised }]}>
              <Txt style={{ flex: 1 }} color={right ? c.onTint : c.text}>{meaningOf(x)}</Txt>
              {right ? <Icon name="check" size={20} color={c.onTint} /> : wrong ? <Icon name="x" size={20} color={c.danger} /> : null}
            </Press>
          );
        })}
      </View>
      {chosen && <Txt kind="small" center accessibilityLiveRegion="polite" style={{ marginTop: 14 }}>{chosen === now.w.id ? t('Right') : t('Not quite. It comes again in a moment.')}</Txt>}
    </Page>
  );
}

const styles = StyleSheet.create({
  answer: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 12 },
});
