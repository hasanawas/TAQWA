import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { archPath } from './Arch';
import { useTheme } from '../theme';

/** A string of prayer beads. Each count lights one bead, and the arch at the bottom lights when the round is full. */
export const Beads = memo(function Beads({ size, beads, lit, full }: { size: number; beads: number; lit: number; full: boolean }) {
  const { c } = useTheme();
  const r = 132;
  // The string opens at the bottom, where the long bead hangs.
  const gap = 34;
  const at = (i: number) => ((90 + gap / 2 + (i * (360 - gap)) / (beads - 1)) * Math.PI) / 180;
  const bead = Math.min(11.4, ((2 * Math.PI * r * (360 - gap)) / 360 / beads) * 0.46);
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" aria-hidden>
      <Circle cx={150} cy={146} r={r} fill="none" stroke={c.tone('#A7C4AE')} strokeOpacity={0.3} strokeWidth={1.4} />
      {Array.from({ length: beads }, (_, i) => (
        <Circle key={i} cx={150 + r * Math.cos(at(i))} cy={146 + r * Math.sin(at(i))} r={i === lit - 1 ? bead + 1.6 : bead} fill={i < lit ? '#D6B56D' : c.tone('#0B6B50')} stroke={i < lit ? '#D6B56D' : c.tone('#A7C4AE')} strokeOpacity={0.55} strokeWidth={1.2} />
      ))}
      <Path d={archPath(24, 30, 138, 264, 4)} fill={full ? '#D6B56D' : c.tone('#0B6B50')} stroke={full ? '#D6B56D' : c.tone('#A7C4AE')} strokeOpacity={0.7} strokeWidth={1.2} />
    </Svg>
  );
});
