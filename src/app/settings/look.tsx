import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { archPath } from '../../components/Arch';
import { ModePhone, Phones } from '../../components/phones';
import { Box, Card, Choice, Page, Press, Row, Section, Toggle, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { colorsOf, DAY_COLORS, THEME_COLORS, type ThemeColor } from '../../lib/colors.ts';
import { useSize } from '../../native/size';
import { patch, set, useApp, type State } from '../../state/store';
import { F, useTheme } from '../../theme';

type Theme = State['look']['theme'];
const THEMES: { id: Theme; label: string; hint: string }[] = [
  { id: 'system', label: 'Like my phone', hint: 'Follows the setting of your phone' },
  { id: 'light', label: 'Light', hint: 'Always light' },
  { id: 'dark', label: 'Dark', hint: 'Always dark' },
  { id: 'sun', label: 'With the sun', hint: 'Dark from Maghrib until sunrise' },
];

/** A small window in the colors of a theme. */
function Swatch({ id, on }: { id: ThemeColor; on: boolean }) {
  const p = colorsOf(id, false);
  return (
    <Svg width={46} height={54} viewBox="0 0 46 54" aria-hidden>
      <Path d={archPath(42, 50, 2, 2, 6)} fill={p.wall} />
      <Path d={archPath(24, 30, 11, 22, 3)} fill={p.tone('#A7C4AE')} />
      <Circle cx={23} cy={40} r={4.5} fill={p.gold} />
      {on && <Path d="M15 15L21 21L32 10" stroke={p.onWall} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
    </Svg>
  );
}

/** Six small windows, one for each part of the day. */
function DayWindows() {
  const [w, h, gap] = [19, 25, 4];
  const wide = DAY_COLORS.length * (w + gap) - gap;
  return (
    <Svg width={wide} height={h} viewBox={`0 0 ${wide} ${h}`} style={{ flexShrink: 0 }} aria-hidden>
      {DAY_COLORS.map(({ from, color }, i) => {
        const p = colorsOf(color, false);
        return (
          <G key={from} transform={`translate(${i * (w + gap)} 0)`}>
            <Path d={archPath(w, h, 0, 0, 2.5)} fill={p.wall} />
            <Path d={`M0 19C5 15 9 16 ${w / 2} 17.5S15 15 ${w} 17V22.5a2.5 2.5 0 0 1-2.5 2.5H2.5A2.5 2.5 0 0 1 0 22.5Z`} fill={p.tone('#4F8C74')} />
            <Circle cx={w / 2} cy={[17, 13, 10, 12.5, 16.5, 11][i]} r={2.6} fill={from === 'isha' ? '#F2E6C4' : p.gold} />
          </G>
        );
      })}
    </Svg>
  );
}

export default function Look() {
  const { c, color, scale } = useTheme();
  const room = useSize().width - 40;
  // Four in a row, or two when the letters are large or the phone is small.
  const across = scale > 1.3 || room < 300 ? 2 : 4;
  const phone = Math.min(room > 560 ? 84 : 64, (room - (across - 1) * 8) / across - 22);
  const look = useApp((s) => s.look);
  const haptics = useApp((s) => s.haptics);
  return (
    <Page title={t('Theme and text size')}>
      <View style={{ marginTop: 14 }}><Phones /></View>
      <Section title={t('Color')}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('Color')} style={styles.colors}>
          {THEME_COLORS.map((o) => {
            const on = look.color === o.id && !look.byPrayer;
            return (
              <Press key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => patch('look', { color: o.id, byPrayer: false })} style={[styles.color, { width: room > 560 ? '12.5%' : '25%', borderColor: on ? c.primary : 'transparent', backgroundColor: on ? c.tint : 'transparent' }]}>
                <Swatch id={o.id} on={on} />
                <Txt kind="tiny" center most={1.3} color={on ? c.text : c.soft}>{t(o.label)}</Txt>
              </Press>
            );
          })}
          <Press accessibilityRole="radio" accessibilityState={{ checked: look.byPrayer }} aria-checked={look.byPrayer} onPress={() => patch('look', { byPrayer: true })} style={[styles.day, across === 2 && styles.stacked, { borderColor: look.byPrayer ? c.primary : c.line, backgroundColor: look.byPrayer ? c.tint : c.raised }]}>
            <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
              <Txt kind="small" color={c.text} style={{ fontFamily: F.strong }}>{t('With the prayers')}</Txt>
              <Txt kind="tiny">{t('Changes at each prayer')}</Txt>
            </View>
            <DayWindows />
          </Press>
        </View>
      </Section>
      <Section title={t('Light and dark')}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t('Light and dark')} style={styles.modes}>
          {THEMES.map((o) => {
            const on = look.theme === o.id;
            return (
              <Press key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${t(o.label)}. ${t(o.hint)}`} onPress={() => patch('look', { theme: o.id })} style={[styles.mode, { width: across === 2 ? '47%' : undefined, flexGrow: 1, flexBasis: across === 2 ? undefined : 0, borderColor: on ? c.primary : 'transparent', backgroundColor: on ? c.tint : 'transparent' }]}>
                <ModePhone id={o.id} color={color} black={look.black} width={phone} />
                <Txt kind="tiny" center most={1.3} color={on ? c.text : c.soft}>{t(o.label)}</Txt>
              </Press>
            );
          })}
        </View>
        <Txt kind="small" center style={{ marginTop: 8 }}>{t(THEMES.find((o) => o.id === look.theme)!.hint)}</Txt>
        {look.theme !== 'light' && <Box style={{ marginTop: 14 }}><Row first title={t('Pure black')} hint={t('Black pages when it is dark. Saves battery on many phones')} right={<Toggle label={t('Pure black')} on={look.black} onChange={(black) => patch('look', { black })} />} /></Box>}
      </Section>
      <Section title={t('Text size')}>
        <Choice label={t('Text size')} options={[{ id: 0.9, label: t('Small') }, { id: 1, label: t('Normal') }, { id: 1.15, label: t('Large') }, { id: 1.3, label: t('Largest') }]} value={look.text} onChange={(text) => patch('look', { text })} />
        <Card style={{ marginTop: 12, gap: 4 }}>
          <Txt>{t('The deeds Allah loves most are the steady ones, even if they are small.')}</Txt>
          <Txt kind="small">{t('The Quran, duas and hadith have their own text size on their pages.')}</Txt>
        </Card>
      </Section>
      <Section title={t('Clock')}>
        <Choice label={t('Clock')} options={[{ id: 'auto', label: t('Like my phone') }, { id: '12', label: `6:15 ${t('PM')}` }, { id: '24', label: '18:15' }]} value={look.clock} onChange={(clock) => patch('look', { clock })} />
      </Section>
      <Section title={t('Vibration')}>
        <Choice label={t('Vibration')} options={[{ id: 'all', label: t('All') }, { id: 'rounds', label: t('Only rounds') }, { id: 'off', label: t('Off') }]} value={haptics} onChange={(id) => set({ haptics: id })} />
        <Txt kind="small" style={{ marginTop: 8 }}>{haptics === 'all' ? t('A light touch for every count and switch, and a stronger one when a round is complete.') : haptics === 'rounds' ? t('Only when a round of the tasbih is complete.') : t('The app never vibrates while you use it. Reminders have their own setting.')}</Txt>
      </Section>
      <Section box>
        <Row first title={t('Moving screens')} hint={t('Pages slide when they open')} right={<Toggle label={t('Moving screens')} on={look.motion} onChange={(motion) => patch('look', { motion })} />} />
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  colors: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  color: { alignItems: 'center', gap: 5, paddingVertical: 9, paddingHorizontal: 2, borderWidth: 1.5, borderRadius: 18 },
  day: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mode: { alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 18, paddingTop: 10, paddingBottom: 9, paddingHorizontal: 4 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
});
