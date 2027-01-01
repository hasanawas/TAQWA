import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Source } from '../../components/guide';
import { Wall } from '../../components/Lattice';
import { Btn, goBack, Page, Press, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { QUESTIONS, QUIZ } from '../../lib/kids.ts';
import { shuffled } from '../../lib/shuffle.ts';
import { knock, tick } from '../../native/haptics';
import { useTheme } from '../../theme';

const newSeed = () => Math.floor(Math.random() * 1e9);

/** Five questions. Each right answer lights a window. After a wrong one the child simply tries again. */
export default function Quiz() {
  const { c } = useTheme();
  const [seed, setSeed] = useState(newSeed);
  const [at, setAt] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const over = at === QUIZ;
  const q = QUESTIONS[shuffled(QUESTIONS.length, seed)[Math.min(at, QUIZ - 1)]];
  const right = tried.includes(0);
  const lit = at + (right ? 1 : 0);
  const next = () => { setTried([]); setAt(at + 1); };
  return (
    <Page title={t('Quiz')}>
      <Wall height={120} style={styles.windows}><View style={styles.five} accessible accessibilityLabel={t('{n} of {all}', { n: lit, all: QUIZ })}>
        {Array.from({ length: QUIZ }, (_, i) => (
          <Svg key={i} width={44} height={52} aria-hidden>
            <Path d={archPath(41, 49, 1.5, 1.5, 5)} fill={i < lit ? c.gold : '#FFFFFF17'} stroke={i < lit || i === at ? c.gold : c.onWallSoft} strokeOpacity={i <= at ? 1 : 0.5} strokeWidth={1.6} />
            {i < lit && <Circle cx={22} cy={31} r={6} fill="#FAF8F0" />}
          </Svg>
        ))}
      </View></Wall>
      {over ? (
        <View style={{ gap: 12, marginTop: 40 }}>
          <Txt kind="title" center>{t('Well done! All the windows are lit.')}</Txt>
          <Txt center color={c.soft}>{t('May Allah give you more knowledge.')}</Txt>
          <Btn title={t('Play again')} onPress={() => { setSeed(newSeed()); setAt(0); setTried([]); }} style={{ marginTop: 20 }} />
          <Btn kind="plain" title={t('Done')} onPress={goBack} />
        </View>
      ) : (
        <View style={{ gap: 12, marginTop: 28 }}>
          <Txt kind="title" size={24} center accessibilityRole="header" style={{ marginBottom: 12 }}>{t(q.text)}</Txt>
          {shuffled(q.options.length, seed + at).map((o) => {
            const won = o === 0 && right;
            const off = (right && !won) || (o !== 0 && tried.includes(o));
            return (
              <Press key={o} feel="push" quiet disabled={off} onPress={() => { if (right) return; setTried([...tried, o]); if (o === 0) knock(); else tick(); }} style={[styles.option, { borderColor: won ? c.primary : c.line, backgroundColor: won ? c.primary : c.raised, opacity: off ? 0.4 : 1 }]}>
                <Txt kind="strong" size={18} center color={won ? c.onPrimary : c.text}>{t(q.options[o].label)}</Txt>
              </Press>
            );
          })}
          <View style={{ minHeight: 120, gap: 6, marginTop: 6 }} accessibilityLiveRegion="polite">
            {right ? (
              <>
                <Txt center>{t(q.note)}</Txt>
                <Source center>{q.src}</Source>
                <Btn title={at === QUIZ - 1 ? t('Finish') : t('Next question')} onPress={next} style={{ marginTop: 10 }} />
              </>
            ) : tried.length ? <Txt center color={c.soft}>{t('Not this one. Try again!')}</Txt> : null}
          </View>
        </View>
      )}
    </Page>
  );
}
const styles = StyleSheet.create({
  windows: { paddingVertical: 16, marginTop: 6 },
  five: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  option: { minHeight: 58, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
});
