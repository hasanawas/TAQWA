import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { Choice, Page, Press, Row, Section, Toggle, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { patch, set, useApp, type State } from '../../state/store';
import { F, useTheme } from '../../theme';

type Theme = State['look']['theme'];
const THEMES: { id: Theme; label: string; hint: string }[] = [
  { id: 'system', label: 'Like my phone', hint: 'Follows the setting of your phone' },
  { id: 'light', label: 'Light', hint: 'Always light' },
  { id: 'dark', label: 'Dark', hint: 'Always dark' },
  { id: 'sun', label: 'With the sun', hint: 'Dark from Maghrib until sunrise' },
];

/** A tiny picture of the first page in light, dark, or half and half. */
function Preview({ id }: { id: Theme }) {
  const { c } = useTheme();
  const half = (dark: boolean, x: number, w: number) => (
    <>
      <Rect x={x} y={0} width={w} height={74} fill={dark ? '#081A15' : '#FAF8F0'} />
      <Rect x={x} y={0} width={w} height={38} fill={dark ? '#0A2A21' : '#064E3B'} />
      <Rect x={x + 6} y={48} width={w - 12} height={4} rx={2} fill={dark ? '#A7C4AE' : '#0B6B50'} />
      <Rect x={x + 6} y={58} width={(w - 12) * 0.7} height={4} rx={2} fill={dark ? '#1F3C32' : '#E1DECF'} />
    </>
  );
  return (
    <Svg width={64} height={74} viewBox="0 0 64 74" style={{ borderRadius: 12, overflow: 'hidden' }}>
      {id === 'light' ? half(false, 0, 64) : id === 'dark' ? half(true, 0, 64) : <>{half(false, 0, 32)}{half(true, 32, 32)}</>}
      <Path d={archPath(26, 30, 19, 8)} fill={id === 'dark' ? '#043629' : '#A7C4AE'} />
      <Circle cx={32} cy={26} r={5} fill={c.gold} />
    </Svg>
  );
}

export default function Look() {
  const { c, scale } = useTheme();
  const look = useApp((s) => s.look);
  const haptics = useApp((s) => s.haptics);
  return (
    <Page title={t('Look and feel')}>
      <Section title={t('Light and dark')} style={{ marginTop: 14 }}>
        <View accessibilityRole="radiogroup" style={styles.themes}>
          {THEMES.map((o) => {
            const on = look.theme === o.id;
            return (
              <Press key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${t(o.label)}. ${t(o.hint)}`} onPress={() => patch('look', { theme: o.id })} style={[styles.theme, scale > 1.1 && styles.stacked, { borderColor: on ? c.primary : c.line, backgroundColor: on ? c.tint : 'transparent' }]}>
                <Preview id={o.id} />
                <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
                  <Txt kind="small" color={c.text} style={{ fontFamily: F.strong }}>{t(o.label)}</Txt>
                  <Txt kind="tiny">{t(o.hint)}</Txt>
                </View>
              </Press>
            );
          })}
        </View>
      </Section>
      <Section title={t('Text size')}>
        <Choice label={t('Text size')} options={[{ id: 0.9, label: t('Small') }, { id: 1, label: t('Normal') }, { id: 1.15, label: t('Large') }, { id: 1.3, label: t('Largest') }]} value={look.text} onChange={(text) => patch('look', { text })} />
        <Txt style={{ marginTop: 14 }}>{t('The deeds Allah loves most are the steady ones, even if they are small.')}</Txt>
        <Txt kind="small" style={{ marginTop: 4 }}>{t('The Quran, duas and hadith have their own text size on their pages.')}</Txt>
      </Section>
      <Section title={t('Clock')}>
        <Choice label={t('Clock')} options={[{ id: 'auto', label: t('Like my phone') }, { id: '12', label: `6:15 ${t('PM')}` }, { id: '24', label: '18:15' }]} value={look.clock} onChange={(clock) => patch('look', { clock })} />
      </Section>
      <Section title={t('Vibration')}>
        <Choice label={t('Vibration')} options={[{ id: 'all', label: t('All') }, { id: 'rounds', label: t('Only rounds') }, { id: 'off', label: t('Off') }]} value={haptics} onChange={(id) => set({ haptics: id })} />
        <Txt kind="small" style={{ marginTop: 8 }}>{haptics === 'all' ? t('A light touch for every count and switch, and a stronger one when a round is complete.') : haptics === 'rounds' ? t('Only when a round of the tasbih is complete.') : t('The app never vibrates while you use it. Reminders have their own setting.')}</Txt>
      </Section>
      <Section>
        <Row first title={t('Moving screens')} hint={t('Pages slide when they open')} right={<Toggle label={t('Moving screens')} on={look.motion} onChange={(motion) => patch('look', { motion })} />} />
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  theme: { width: '48.4%', flexGrow: 1, flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1.5, borderRadius: 18, padding: 10 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
});
