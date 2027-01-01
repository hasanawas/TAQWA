import { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { archPath } from './Arch';
import { useTheme } from '../theme';

/** The lit part of the moon as a shape. Phase runs from 0 (new) through 0.5 (full) to 1. */
export function moonShape(x: number, y: number, r: number, phase: number, southern: boolean) {
  const lit = Math.cos(phase * 2 * Math.PI); // 1 new, -1 full
  const waxing = phase < 0.5 !== southern;
  const rx = Math.abs(lit) * r;
  const sweepEdge = waxing ? 1 : 0;
  const bulge = lit > 0 === waxing ? 0 : 1;
  return `M${x} ${y - r}A${r} ${r} 0 0 ${sweepEdge} ${x} ${y + r}A${rx.toFixed(2)} ${r} 0 0 ${bulge} ${x} ${y - r}Z`;
}

const STARS = [[28, 46, 1.4], [44, 22, 1.1], [73, 44, 1.3], [22, 72, 1], [80, 74, 1.4], [63, 28, 0.9], [36, 92, 1], [70, 96, 1]];

/** The moon of one night in a window, as it stands in the sky on that date. */
export const MoonWindow = memo(function MoonWindow({ phase, southern, width }: { phase: number; southern?: boolean; width: number }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const outline = archPath(97, 125.5, 1.5, 1.5, 6);
  return (
    <Svg width={width} height={width * 1.28} viewBox="0 0 100 128" aria-hidden>
      <Defs>
        <ClipPath id={`${id}a`}><Path d={outline} /></ClipPath>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="128" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.tone('#02241B')} />
          <Stop offset="0.7" stopColor={c.tone('#043629')} />
          <Stop offset="1" stopColor={c.tone('#0B5A45')} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${id}a)`}>
        <Rect width={100} height={128} fill={`url(#${id}s)`} />
        {STARS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#FAF8F0" opacity={0.7} />)}
        <Circle cx={50} cy={62} r={23} fill="#FAF8F0" opacity={0.09} />
        <Path d={moonShape(50, 62, 23, phase, !!southern)} fill="#F2E6C4" />
      </G>
      <Path d={outline} fill="none" stroke="#FAF8F0" strokeOpacity={0.5} strokeWidth={1.6} />
    </Svg>
  );
});
