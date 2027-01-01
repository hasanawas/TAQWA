import { memo, useId, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { starPath, type Design } from '../lib/design.ts';
import { useArea } from '../native/size';
import { useApp } from '../state/store';
import { useTheme } from '../theme';
import { Press } from './ui';

const H = 540;
type Pattern = Exclude<Design['pattern'], 'none'>;

const grid = (w: number, dx: number, dy: number, draw: (x: number, y: number, row: number) => string) => {
  let d = '';
  for (let row = 0; row * dy <= H; row++) for (let x = 0; x <= w; x += dx) d += draw(x, row * dy, row);
  return d;
};
const n = (v: number) => v.toFixed(1);
/** The patterns of tiled walls and window screens, each drawn once as one line. */
const DRAW: Record<Pattern, (w: number) => string> = {
  // Eight-pointed stars that touch at their points, with crosses between them.
  stars: (w) => grid(w, 60, 60, (x, y) => starPath(x + 30, y, 30)),
  // A honeycomb with a smaller one inside each cell.
  hexagons: (w) => {
    const hex = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${n(x + r * Math.sin((i * Math.PI) / 3))} ${n(y + r * Math.cos((i * Math.PI) / 3))}`).join('') + 'Z';
    return grid(w, 52, 45, (x, y, row) => hex(x + (row % 2) * 26, y, 30) + hex(x + (row % 2) * 26, y, 15));
  },
  // Rows of pointed arches, each standing between two of the row below.
  arches: (w) => grid(w, 56, 42, (x, y, row) => {
    const at = x + (row % 2) * 28;
    return `M${at - 28} ${y + 42}A56 56 0 0 1 ${at} ${y}A56 56 0 0 1 ${at + 28} ${y + 42}`;
  }),
};
const drawn: Record<string, string> = {};
const patternOf = (p: Pattern, w: number) => (drawn[p + w] ??= DRAW[p](w));

type Props = { /** Where it has faded away. */ height?: number; strength?: number; /** Shows this pattern and not the chosen one. */ pattern?: Design['pattern'] };
/** A faint pattern on a green wall. It fades downwards, so words stay easy to read. Put it first, in a view that hides what flows over. */
export const Lattice = memo(function Lattice({ height = 260, strength = 0.13, pattern }: Props) {
  const { c } = useTheme();
  const chosen = useApp((s) => s.design.pattern);
  const id = useId().replace(/:/g, '');
  const which = pattern ?? chosen;
  // Enough for the widest wall of this screen.
  const W = useArea() > 960 ? 2520 : 960;
  if (which === 'none') return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} aria-hidden>
      <Svg width={W} height={H} style={{ position: 'absolute', top: 0, left: '50%', marginLeft: -W / 2 }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2={height} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.onWallSoft} stopOpacity={strength} />
            <Stop offset="1" stopColor={c.onWallSoft} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={patternOf(which, W)} fill="none" stroke={`url(#${id})`} strokeWidth={1.2} />
        {/* Gives the drawing a box as large as the wall on every platform. */}
        <Rect width={W} height={H} fill="none" />
      </Svg>
    </View>
  );
});

type WallProps = { /** Where the pattern has faded away. */ height?: number; onPress?: () => void; label?: string; style?: StyleProp<ViewStyle>; children: ReactNode };
/** The one dark card of a page, for what matters most on it. */
export function Wall({ height = 180, onPress, label, style, children }: WallProps) {
  const { c } = useTheme();
  const look = [styles.wall, { backgroundColor: c.wall }, style];
  const inside = <><Lattice height={height} />{children}</>;
  return onPress ? <Press feel="push" accessibilityLabel={label} onPress={onPress} style={look}>{inside}</Press> : <View style={look}>{inside}</View>;
}

const styles = StyleSheet.create({ wall: { borderRadius: 24, padding: 20, overflow: 'hidden' } });
