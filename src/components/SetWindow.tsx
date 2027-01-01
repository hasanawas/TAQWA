import { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { SetId } from '../lib/duas.ts';
import { archPath } from './Arch';
import { useTheme } from '../theme';

// Drawn on a field of 100 by 128. The skies are the ones of the main window at these hours.
const SKY: Record<SetId, [string, string, string]> = {
  morning: ['#7FAE92', '#C9DCCB', '#F0DDB0'],
  evening: ['#0A5C45', '#5C977B', '#DDBF7E'],
  prayer: ['#0B6B50', '#0A6149', '#085A44'],
  sleep: ['#02241B', '#043629', '#0B5A45'],
};
const STARS = [[30, 44, 1.5], [46, 26, 1.1], [71, 49, 1.3], [24, 66, 1], [57, 60, 1], [79, 70, 1.4], [40, 74, 0.9]];

/** A set of duas as a window: sunrise, sunset, the lamp in its niche, or the night. */
export const SetWindow = memo(function SetWindow({ set, width }: { set: SetId; width: number }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const [top, middle, low] = SKY[set].map(c.tone);
  const outline = archPath(97, 125.5, 1.5, 1.5, 6);
  return (
    <Svg width={width} height={width * 1.28} viewBox="0 0 100 128" aria-hidden>
      <Defs>
        <ClipPath id={`${id}a`}><Path d={outline} /></ClipPath>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2={set === 'prayer' ? 128 : 92} gradientUnits="userSpaceOnUse">
          <Stop offset="0.05" stopColor={top} />
          <Stop offset="0.62" stopColor={middle} />
          <Stop offset="1" stopColor={low} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${id}a)`}>
        <Rect width={100} height={128} fill={`url(#${id}s)`} />
        {set === 'morning' && (
          <>
            <Circle cx={50} cy={78} r={31} fill="#D6B56D" opacity={0.2} />
            <Circle cx={50} cy={78} r={17} fill="#D6B56D" />
          </>
        )}
        {set === 'evening' && (
          <>
            <Circle cx={68} cy={92} r={30} fill="#D6B56D" opacity={0.24} />
            <Circle cx={68} cy={92} r={15} fill="#E3C27A" />
            <Circle cx={37} cy={40} r={1.5} fill="#FAF8F0" opacity={0.85} />
          </>
        )}
        {set === 'sleep' && (
          <>
            {STARS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#FAF8F0" opacity={0.75} />)}
            <Path d="M52 38a13 13 0 1 0 12.4 17A10.5 10.5 0 0 1 52 38Z" fill="#F2E6C4" />
          </>
        )}
        {set === 'prayer' ? (
          <>
            <Path d={archPath(66, 96, 17, 32)} fill={c.tone('#0C7458')} stroke={c.tone('#A7C4AE')} strokeOpacity={0.55} strokeWidth={1.4} />
            <Path d={archPath(42, 74, 29, 54)} fill={c.tone('#064E3B')} />
            <Line x1={50} y1={54} x2={50} y2={76} stroke="#D6B56D" strokeWidth={1.3} />
            <Circle cx={50} cy={84} r={15} fill="#D6B56D" opacity={0.22} />
            <Circle cx={50} cy={84} r={7.5} fill="#D6B56D" />
          </>
        ) : (
          <>
            <Path d="M0 93C20 83 36 85 55 91S86 84 100 88V128H0Z" fill={c.tone('#2B7F64')} opacity={set === 'sleep' ? 0.45 : 0.8} />
            <Path d="M0 103C22 95 45 92 66 97S90 102 100 100V128H0Z" fill={c.tone('#0B6B50')} />
          </>
        )}
      </G>
      <Path d={outline} fill="none" stroke="#FAF8F0" strokeOpacity={0.5} strokeWidth={1.6} />
    </Svg>
  );
});
