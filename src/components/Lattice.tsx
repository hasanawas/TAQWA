import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { starPath, type Design } from '../lib/design.ts';
import { useApp } from '../state/store';
import { useTheme } from '../theme';

const W = 960;
const H = 540;
type Pattern = Exclude<Design['pattern'], 'none'>;

const grid = (dx: number, dy: number, draw: (x: number, y: number, row: number) => string) => {
  let d = '';
  for (let row = 0; row * dy <= H; row++) for (let x = 0; x <= W; x += dx) d += draw(x, row * dy, row);
  return d;
};
const n = (v: number) => v.toFixed(1);
/** The patterns of tiled walls and window screens, each drawn once as one line. */
const DRAW: Record<Pattern, () => string> = {
  // Eight-pointed stars that touch at their points, with crosses between them.
  stars: () => grid(60, 60, (x, y) => starPath(x + 30, y, 30)),
  // A honeycomb with a smaller one inside each cell.
  hexagons: () => {
    const hex = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${n(x + r * Math.sin((i * Math.PI) / 3))} ${n(y + r * Math.cos((i * Math.PI) / 3))}`).join('') + 'Z';
    return grid(52, 45, (x, y, row) => hex(x + (row % 2) * 26, y, 30) + hex(x + (row % 2) * 26, y, 15));
  },
  // Rows of pointed arches, each standing between two of the row below.
  arches: () => grid(56, 42, (x, y, row) => {
    const at = x + (row % 2) * 28;
    return `M${at - 28} ${y + 42}A56 56 0 0 1 ${at} ${y}A56 56 0 0 1 ${at + 28} ${y + 42}`;
  }),
};
const drawn: Partial<Record<Pattern, string>> = {};
const patternOf = (p: Pattern) => (drawn[p] ??= DRAW[p]());

type Props = { /** Where it has faded away. */ height?: number; strength?: number; /** Shows this pattern and not the chosen one. */ pattern?: Design['pattern'] };
/** A faint pattern on a green wall. It fades downwards, so words stay easy to read. Put it first, in a view that hides what flows over. */
export const Lattice = memo(function Lattice({ height = 260, strength = 0.13, pattern }: Props) {
  const { c } = useTheme();
  const chosen = useApp((s) => s.design.pattern);
  const id = useId().replace(/:/g, '');
  const which = pattern ?? chosen;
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
        <Path d={patternOf(which)} fill="none" stroke={`url(#${id})`} strokeWidth={1.2} />
        {/* Gives the drawing a box as large as the wall on every platform. */}
        <Rect width={W} height={H} fill="none" />
      </Svg>
    </View>
  );
});
