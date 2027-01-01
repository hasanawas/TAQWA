// Small phones that show what a theme makes of the app: the first page, the Quran and the player.
import { memo, useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colorsOf, type Colors, type ThemeColor } from '../lib/colors.ts';
import { useSize } from '../native/size';
import type { State } from '../state/store';
import { useTheme } from '../theme';
import { archPath } from './Arch';

const W = 96;
const H = 200;
const Line = ({ x, y, w, fill, h = 3, o }: { x: number; y: number; w: number; fill: string; h?: number; o?: number }) => <Rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} opacity={o} />;
/** A window that looks out on hills. */
function Outlook({ p, x, y, w, sky, sun = true }: { p: Colors; x: number; y: number; w: number; sky: [string, string]; sun?: boolean }) {
  const id = useId().replace(/:/g, '');
  const h = w * 1.18;
  const foot = w * 0.07;
  const at = (v: number) => +(v * w).toFixed(2);
  return (
    <G transform={`translate(${x} ${y})`}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={p.tone(sky[0])} /><Stop offset="1" stopColor={p.tone(sky[1])} /></LinearGradient></Defs>
      <Path d={archPath(w, h, 0, 0, foot)} fill={`url(#${id})`} />
      {sun ? <Circle cx={at(0.5)} cy={at(0.66)} r={at(0.14)} fill={p.gold} /> : <Path d={`M${at(0.5)} ${at(0.34)}a${at(0.14)} ${at(0.14)} 0 1 0 ${at(0.13)} ${at(0.19)}a${at(0.11)} ${at(0.11)} 0 0 1 ${at(-0.13)} ${at(-0.19)}Z`} fill="#F2E6C4" />}
      <Path d={`M0 ${at(0.92)}C${at(0.2)} ${at(0.74)} ${at(0.36)} ${at(0.8)} ${at(0.52)} ${at(0.88)}S${at(0.86)} ${at(0.78)} ${w} ${at(0.84)}V${h - foot}a${foot} ${foot} 0 0 1 ${-foot} ${foot}H${foot}a${foot} ${foot} 0 0 1 ${-foot} ${-foot}Z`} fill={p.tone('#0B6B50')} />
    </G>
  );
}
const Tabs = ({ p, on }: { p: Colors; on: number }) => (
  <G>
    <Rect y={182} width={W} height={18} fill={p.raised} />
    <Rect y={182} width={W} height={0.8} fill={p.line} />
    {[14, 31, 48, 65, 82].map((x, i) => (i === on ? <Path key={x} d={archPath(11, 13, x - 5.5, 184.6, 2)} fill={p.primary} /> : <Circle key={x} cx={x} cy={191} r={2.4} fill={p.faint} />))}
  </G>
);

function Today({ p, moon }: { p: Colors; moon?: boolean }) {
  return (
    <G>
      <Rect width={W} height={H} fill={p.bg} />
      <Rect width={W} height={94} fill={p.wall} />
      <Outlook p={p} x={27} y={13} w={42} sky={moon ? ['#02241B', '#0B5A45'] : ['#2B7F64', '#F0DDB0']} sun={!moon} />
      <Line x={30} y={71} w={36} h={4.5} fill={p.onWall} />
      <Line x={36} y={81} w={24} fill={p.gold} />
      <Rect x={7} y={101} width={82} height={74} rx={7} fill={p.raised} stroke={p.line} strokeWidth={0.8} />
      {[22, 27, 18, 29, 20].map((w, i) => (
        <G key={w}>
          <Path d={archPath(7, 9, 13, 106.5 + i * 13.5)} fill={i < 2 ? p.primary : p.tint} />
          <Line x={26} y={109.5 + i * 13.5} w={w} fill={p.text} o={0.72} />
          <Line x={71} y={109.5 + i * 13.5} w={12} fill={i === 2 ? p.primary : p.faint} o={i === 2 ? 1 : 0.6} />
        </G>
      ))}
      <Tabs p={p} on={0} />
    </G>
  );
}
function Quran({ p }: { p: Colors }) {
  return (
    <G>
      <Rect width={W} height={H} fill={p.bg} />
      <Line x={8} y={11} w={29} h={5.5} fill={p.text} o={0.85} />
      <Rect x={8} y={24} width={80} height={11} rx={5.5} fill={p.sunken} />
      <Rect x={8} y={24} width={41} height={11} rx={5.5} fill={p.primary} />
      <Rect x={8} y={42} width={80} height={39} rx={7} fill={p.wall} />
      <Outlook p={p} x={13} y={48} w={22} sky={['#5E9B7E', '#F0DDB0']} />
      <Line x={42} y={50} w={32} h={5} fill={p.gold} />
      <Line x={42} y={60} w={24} fill={p.onWall} />
      <Line x={42} y={70.5} w={39} h={2.4} fill={p.onWallSoft} o={0.3} />
      <Line x={42} y={70.5} w={17} h={2.4} fill={p.gold} />
      <Outlook p={p} x={8} y={89} w={17} sky={['#5E9B7E', '#F0DDB0']} />
      <Outlook p={p} x={29} y={89} w={17} sky={['#02241B', '#0B5A45']} sun={false} />
      <Outlook p={p} x={50} y={89} w={17} sky={['#2B7F64', '#F0DDB0']} />
      <Outlook p={p} x={71} y={89} w={17} sky={['#0A5C45', '#DDBF7E']} />
      <Rect x={8} y={117} width={80} height={80} rx={7} fill={p.raised} stroke={p.line} strokeWidth={0.8} />
      {[20, 25, 17, 22].map((w, i) => (
        <G key={w}>
          <Path d={archPath(8.5, 10.5, 13.5, 122.5 + i * 15, 1.4)} fill={p.tint} />
          <Line x={27} y={124 + i * 15} w={w} fill={p.text} o={0.72} />
          <Line x={27} y={129.6 + i * 15} w={w * 0.7} h={2.2} fill={p.faint} o={0.6} />
          <Line x={66} y={125.6 + i * 15} w={16} h={4} fill={p.primary} />
        </G>
      ))}
      <Tabs p={p} on={1} />
    </G>
  );
}
function Listen({ p }: { p: Colors }) {
  return (
    <G>
      <Rect width={W} height={H} fill={p.wall} />
      <Path d={archPath(62, 76, 17, 19)} fill="none" stroke={p.onWallSoft} strokeOpacity={0.3} strokeWidth={1.4} strokeDasharray={[190.6, 200]} />
      <Path d="M17 95V66.4" stroke={p.gold} strokeWidth={1.4} strokeLinecap="round" />
      <Circle cx={17} cy={66} r={2.8} fill={p.gold} />
      <Outlook p={p} x={23} y={31.5} w={50} sky={['#2B7F64', '#F0DDB0']} />
      <Line x={27} y={106} w={42} h={5.5} fill={p.gold} />
      <Line x={34} y={117} w={28} fill={p.onWall} />
      <Line x={12} y={135} w={72} h={2.4} fill={p.onWallSoft} o={0.3} />
      <Line x={12} y={135} w={28} h={2.4} fill={p.gold} />
      <Circle cx={40} cy={136.2} r={3.2} fill={p.gold} />
      <Circle cx={48} cy={158} r={10.5} fill={p.gold} />
      <Path d="M45.6 153.6V162.4M50.4 153.6V162.4" stroke={p.onGold} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M29 153.5V162.5L22 158ZM67 153.5V162.5L74 158Z" fill={p.onWall} />
      {[15, 37, 59, 81].map((x) => <Circle key={x} cx={x} cy={184} r={2.6} fill={p.onWallSoft} />)}
    </G>
  );
}

/** One phone, as wide as `width`. What is below `high` is cut off. */
function Phone({ width, high = H, line, style, children }: { width: number; high?: number; line: string; style?: object; children: ReactNode }) {
  const round = width * 0.13;
  return (
    <View style={[{ width, height: (width * high) / W, borderRadius: round, flexShrink: 0 }, style]}>
      <View style={{ flex: 1, borderRadius: round, overflow: 'hidden' }}><Svg width={width} height={(width * high) / W} viewBox={`0 0 ${W} ${high}`} style={{ direction: 'ltr' }}>{children}</Svg></View>
      <View style={[StyleSheet.absoluteFill, { borderRadius: round, borderWidth: 1, borderColor: line }]} />
    </View>
  );
}

/** Three phones in the colors that are on now. They stand on the page as on a shelf. */
export const Phones = memo(function Phones() {
  const { c } = useTheme();
  const room = useSize().width - 40;
  const width = Math.min(112, (room - 64) / 3);
  const tall = width * 1.62;
  const shade = { boxShadow: c.dark ? '0 6px 18px rgba(0, 0, 0, 0.45)' : '0 6px 18px rgba(20, 40, 32, 0.16)' };
  return (
    <View style={[styles.shelf, { backgroundColor: c.sunken, height: tall, gap: 16 }]} aria-hidden>
      <Phone width={width} line={c.line} style={[shade, { marginTop: 40 }]}><Today p={c} moon={c.dark} /></Phone>
      <Phone width={width} line={c.line} style={[shade, { marginTop: 20 }]}><Quran p={c} /></Phone>
      <Phone width={width} line={c.line} style={[shade, { marginTop: 40 }]}><Listen p={c} /></Phone>
    </View>
  );
});

/** The first page in light, in dark, in both, or as the sky at sunset. */
export function ModePhone({ id, color, black, width }: { id: State['look']['theme']; color: ThemeColor; black: boolean; width: number }) {
  const { c } = useTheme();
  const clip = useId().replace(/:/g, '');
  const [day, night] = [colorsOf(color, false), colorsOf(color, true, black)];
  const high = 138;
  return (
    <Phone width={width} high={high} line={c.line}>
      {id === 'dark' ? <Today p={night} moon /> : <Today p={day} />}
      {id === 'system' && (
        <>
          <Defs><ClipPath id={clip}><Rect x={W / 2} width={W / 2} height={high} /></ClipPath></Defs>
          <G clipPath={`url(#${clip})`}><Today p={night} /></G>
        </>
      )}
      {id === 'sun' && (
        <>
          <Defs>
            <LinearGradient id={clip} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={day.tone('#A7C4AE')} /><Stop offset="1" stopColor="#F0DDB0" /></LinearGradient>
          </Defs>
          <Rect width={W} height={74} fill={`url(#${clip})`} />
          <Path d="M28 72a20 20 0 0 1 40 0Z" fill={c.gold} />
          <Rect y={72} width={W} height={high - 72} fill={night.wall} />
          <Path d="M50 88a13 13 0 1 0 11.5 18.4A10.4 10.4 0 0 1 50 88Z" fill="#F2E6C4" />
          {[[22, 92, 1.7], [30, 116, 1.3], [74, 90, 1.5], [78, 118, 1.8], [64, 126, 1.2]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#FAF8F0" opacity={0.8} />)}
        </>
      )}
    </Phone>
  );
}

const styles = StyleSheet.create({
  shelf: { flexDirection: 'row', justifyContent: 'center', borderRadius: 24, overflow: 'hidden' },
});
