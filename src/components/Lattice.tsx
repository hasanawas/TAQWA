import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';

// Eight-pointed stars that touch at their points, with crosses between them: the pattern of tiled walls and window screens.
const TILE = 60;
const ACROSS = 16;
const DOWN = 9;
const W = TILE * ACROSS;
const H = TILE * DOWN;
const star = (x: number, y: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const r = (TILE / 2) * (i % 2 ? Math.SQRT1_2 / Math.cos(Math.PI / 8) : 1);
    return `${i ? 'L' : 'M'}${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';
const PATTERN = Array.from({ length: ACROSS * DOWN }, (_, i) => star((i % ACROSS) * TILE + TILE / 2, Math.floor(i / ACROSS) * TILE)).join('');

/** A faint star lattice on a green wall. It fades downwards, so words stay easy to read. Put it first, in a view that hides what flows over. */
export const Lattice = memo(function Lattice({ height = 260, strength = 0.13 }: { /** Where it has faded away. */ height?: number; strength?: number }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} aria-hidden>
      <Svg width={W} height={H} style={{ position: 'absolute', top: 0, left: '50%', marginLeft: -W / 2 }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2={height} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.onWallSoft} stopOpacity={strength} />
            <Stop offset="1" stopColor={c.onWallSoft} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={PATTERN} fill="none" stroke={`url(#${id})`} strokeWidth={1.2} />
        {/* Gives the stroke a box as large as the wall on every platform. */}
        <Rect width={W} height={H} fill="none" />
      </Svg>
    </View>
  );
});
