import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { minutesText } from '../lib/time.ts';
import { use24 } from '../state/clock';
import { useTheme } from '../theme';
import { Txt } from './ui';

export type Mark24 = { minutes: number; main: boolean };

/** One day from midnight to midnight, with a light wherever the phone will ring. */
export function DayLine({ marks, now, quiet }: { marks: Mark24[]; now?: number; quiet?: { from: number; to: number } }) {
  const { c, scale, fs } = useTheme();
  const h24 = use24();
  // The words for midnight and noon are long. In large text there is only room for these two.
  const hours = scale > 1.2 && !h24 ? [0, 720] : [0, 360, 720, 1080];
  const at = (m: number) => `${(m / 1440) * 100}%` as const;
  const quietParts = !quiet ? [] : quiet.from <= quiet.to ? [[quiet.from, quiet.to]] : [[quiet.from, 1440], [0, quiet.to]];
  return (
    <View accessible accessibilityLabel={t('Your phone rings at {times}', { times: marks.map((m) => minutesText(m.minutes, h24).join(' ').trim()).join(', ') || t('no time today') })}>
      <View style={styles.line}>
        <View style={[styles.base, { backgroundColor: c.dark ? '#FFFFFF24' : '#FFFFFF30' }]} />
        {quietParts.map(([a, b]) => <View key={a} style={[styles.quiet, { start: at(a), width: at(b - a), backgroundColor: c.dark ? '#00000038' : c.tone('#02231A66') }]} />)}
        {now !== undefined && <View style={[styles.now, { start: at(now), backgroundColor: c.onWallSoft }]} />}
        {marks.map((m, i) => (
          <View key={i} style={[styles.dot, { start: at(m.minutes), backgroundColor: m.main ? c.gold : c.onWall }, !m.main && styles.small]} />
        ))}
      </View>
      <View style={{ height: fs(18) }}>
        {hours.map((m) => (
          <Txt key={m} kind="tiny" color={c.onWallSoft} style={{ position: 'absolute', start: at(m) }}>{h24 ? minutesText(m, true)[0] : m === 0 ? t('Midnight') : m === 720 ? t('Noon') : minutesText(m, false).join(' ').replace(':00', '')}</Txt>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { height: 34, justifyContent: 'center' },
  base: { height: 2, borderRadius: 1 },
  quiet: { position: 'absolute', top: 3, bottom: 3, borderRadius: 8 },
  now: { position: 'absolute', width: 2, height: 24, borderRadius: 1, marginStart: -1 },
  dot: { position: 'absolute', width: 12, height: 12, borderRadius: 6, marginStart: -6 },
  small: { width: 7, height: 7, borderRadius: 4, marginStart: -3.5 },
});
