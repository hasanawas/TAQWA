import { memo, useId } from 'react';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { archPath } from './Arch';

/** A string of prayer beads. Each count lights one bead, and the arch at the bottom lights when the round is full. */
export const Beads = memo(function Beads({ size, beads, lit, full }: { size: number; beads: number; lit: number; full: boolean }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const r = 132;
  // The string opens at the bottom, where the long bead hangs.
  const gap = 34;
  const at = (i: number) => ((90 + gap / 2 + (i * (360 - gap)) / (beads - 1)) * Math.PI) / 180;
  const bead = Math.min(11.4, ((2 * Math.PI * r * (360 - gap)) / 360 / beads) * 0.46);
  const glass = (on: boolean) => `url(#${id}${on ? 'g' : 'b'})`;
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" aria-hidden>
      <Defs>
        {/* The light falls from the upper left, as on polished stone. */}
        <RadialGradient id={`${id}b`} cx="36%" cy="30%" r="75%">
          <Stop offset="0" stopColor={c.tone('#5FA98B')} />
          <Stop offset="0.45" stopColor={c.tone('#157A5D')} />
          <Stop offset="1" stopColor={c.tone('#07402F')} />
        </RadialGradient>
        <RadialGradient id={`${id}g`} cx="36%" cy="30%" r="75%">
          <Stop offset="0" stopColor={c.tone('#FBF0CF')} />
          <Stop offset="0.45" stopColor={c.tone('#D6B56D')} />
          <Stop offset="1" stopColor={c.tone('#96712F')} />
        </RadialGradient>
      </Defs>
      <Circle cx={150} cy={146} r={r} fill="none" stroke={c.gold} strokeOpacity={0.5} strokeWidth={1.4} />
      {Array.from({ length: beads }, (_, i) => (
        <Circle key={i} cx={150 + r * Math.cos(at(i))} cy={146 + r * Math.sin(at(i))} r={i === lit - 1 ? bead + 1.6 : bead} fill={glass(i < lit)} />
      ))}
      <Path d={archPath(24, 30, 138, 262, 4)} fill={glass(full)} />
      {/* The tassel */}
      <Path d="M143 294V299M147.5 294V300M152.5 294V300M157 294V299" stroke={c.gold} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
});
