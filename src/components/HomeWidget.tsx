import { Platform, StyleSheet, Text, useColorScheme, View, type StyleProp, type TextStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { rtl } from '../i18n';
import { textWidth } from '../lib/fit.ts';
import { countdown } from '../lib/time.ts';
import { WIDGET_COLORS, type WidgetColors, type WidgetPlan } from '../lib/widget.ts';
import { side } from '../native/side';
import { F } from '../theme';
import { archPath } from './Arch';

// Phones draw a widget with their own font.
const TEXT = Platform.select({ android: 'sans-serif', default: F.text });
const BIG = Platform.select({ android: 'sans-serif-medium', default: F.number });
/** The largest text size, up to `most`, at which a text fits the width. */
const fit = (text: string, width: number, most: number) => Math.min(most, width / textWidth(text));

function Line({ text, size, color, big, style }: { text: string; size: number; color: string; big?: boolean; style?: StyleProp<TextStyle> }) {
  return (
    <Text allowFontScaling={false} numberOfLines={1} style={[{ fontFamily: big ? BIG : TEXT, fontSize: size, lineHeight: size * 1.18, color, textAlign: 'center' }, big && { fontVariant: ['tabular-nums'] }, style]}>
      {text}
    </Text>
  );
}

type Props = { plan: WidgetPlan; ms: number; width: number; height: number };

/** The widget as it looks on the home screen. The phone draws the real one with modules/widget, in the same sizes and shares. */
export function HomeWidget({ plan, ms, width, height }: Props) {
  const dark = useColorScheme() === 'dark';
  const c = WIDGET_COLORS[plan.look === 'phone' ? (dark ? 'dark' : 'light') : plan.look];
  const next = plan.times.find(([at]) => at > ms);
  if (!next) return null;
  const [at, day, prayer, title, clock] = next;
  const { date, prayers } = plan.days[day];
  const name = plan.countdown ? plan.words.left.replace('{}', title) : title;
  const big = plan.countdown ? countdown(at - ms) : clock;
  // As wide as the countdown can get, so that its size stays the same.
  const widest = !plan.countdown ? clock : at - ms >= 36_000_000 ? '00:00:00' : '0:00:00';

  if (width < 220) {
    const small = plan.countdown ? plan.words.at.replace('{}', clock) : date;
    return (
      <View style={{ width, height }}>
        <View style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height} viewBox="0 0 160 172" preserveAspectRatio="none" aria-hidden>
            <Path d={archPath(154, 166, 3, 3, 14)} fill={c.paper} stroke={c.edge} strokeWidth={1.8} />
            <Path d="M80 5V30" stroke={c.lamp} strokeOpacity={0.7} strokeWidth={1.2} />
            <Circle cx={80} cy={35.5} r={5.5} fill={c.lamp} />
          </Svg>
        </View>
        <View style={{ flex: 30 }} />
        <View style={[styles.share, { flex: 16 }]}><Line text={name} size={fit(name, width * 0.68, height * 0.105)} color={c.soft} /></View>
        <View style={[styles.share, { flex: 26 }]}><Line big text={big} size={fit(widest, width * 0.78, height * 0.2)} color={c.text} /></View>
        <View style={[styles.share, { flex: 15 }]}><Line text={small} size={fit(small, width * 0.8, height * 0.095)} color={c.soft} /></View>
        <View style={{ flex: 13 }} />
      </View>
    );
  }

  const room = (width - 16) / 5 - 6;
  const nameSize = Math.min(...prayers.map(([x]) => fit(x, room, 13)));
  const clockSize = Math.min(...prayers.map(([, x]) => fit(x, room, 16)));
  return (
    <View style={[styles.panel, { width, height, backgroundColor: c.paper, borderColor: c.edge }]}>
      <View style={styles.head}>
        <Line text={name} size={15} color={c.soft} />
        <Line big text={big} size={21} color={c.text} style={{ marginStart: 7 }} />
        <Line text={date} size={14} color={c.soft} style={{ flex: 1, marginStart: 10, textAlign: side(rtl() ? 'left' : 'right') }} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {prayers.map(([x, time, prayed], i) => (
          <View key={x} style={[styles.prayer, i === prayer && { backgroundColor: c.here }]}>
            <WidgetDoor c={c} state={prayed ? 'lit' : i === prayer ? 'next' : 'waiting'} />
            <Line text={x} size={nameSize} color={c.soft} style={{ marginTop: 5 }} />
            <Line big text={time} size={clockSize} color={c.text} style={{ marginTop: 3 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

function WidgetDoor({ c, state }: { c: WidgetColors; state: 'waiting' | 'next' | 'lit' }) {
  return (
    <Svg width={21} height={26} viewBox="0 0 24 30" aria-hidden>
      <Path d={archPath(20, 26, 2, 2, 2)} fill={state === 'lit' ? '#0B6B50' : 'none'} stroke={state === 'next' ? c.lamp : state === 'lit' ? c.edge : c.soft} strokeWidth={state === 'next' ? 2.2 : state === 'lit' ? 1.2 : 1.5} />
      {state !== 'waiting' && <Circle cx={12} cy={17.7} r={state === 'lit' ? 4.2 : 2.7} fill={state === 'lit' ? '#D6B56D' : c.lamp} />}
    </Svg>
  );
}

const styles = StyleSheet.create({
  share: { justifyContent: 'center', alignItems: 'center' },
  panel: { borderRadius: 24, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, marginBottom: 5 },
  prayer: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 12 },
});
