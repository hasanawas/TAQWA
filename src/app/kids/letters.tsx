import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Arabic, Page, Press, Txt } from '../../components/ui';
import { rtl, t } from '../../i18n';
import { LETTERS } from '../../lib/kids.ts';
import { useSize } from '../../native/size';
import { useDone } from '../../state/kids';
import { useTheme } from '../../theme';

/** The 28 letters, from right to left, as they are taught. */
export default function Letters() {
  const { c } = useTheme();
  const { width } = useSize();
  const room = (width - 40) / (width > 560 ? 7 : 4);
  const done = useDone();
  return (
    <Page title={t('The Arabic letters')}>
      <Txt style={{ marginTop: 6 }}>{t('Tap a letter to hear it in a word of the Quran and to write it with your finger.')}</Txt>
      <View style={[styles.grid, { direction: 'rtl' }]}>
        {LETTERS.map((l, i) => {
          const on = done.includes(`letter/${i}`);
          return (
            <Press key={l.ar} feel="push" onPress={() => router.push(`/kids/letter/${i + 1}` as Href)} accessibilityLabel={`${rtl() ? l.called : l.latin}${on ? `, ${t('learned')}` : ''}`} style={[styles.cell, { width: room }]}>
              <View style={styles.window}>
                <Svg width={72} height={82} style={StyleSheet.absoluteFill} aria-hidden>
                  <Path d={archPath(70, 80, 1, 1, 6)} fill={on ? c.tone('#0B6B50') : c.tint} stroke={on ? c.gold : c.primary} strokeOpacity={on ? 1 : 0.35} strokeWidth={1.4} />
                </Svg>
                <Arabic font="arabicBold" center size={31} line={1.7} color={on ? '#FAF8F0' : c.onTint} style={{ marginTop: 6 }}>{l.ar}</Arabic>
              </View>
              <Txt kind="tiny" center fit={room - 4}>{rtl() ? l.called : l.latin}</Txt>
            </Press>
          );
        })}
      </View>
    </Page>
  );
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginTop: 20 },
  cell: { alignItems: 'center', gap: 4 },
  window: { width: 72, height: 82, alignItems: 'center', justifyContent: 'center' },
});
