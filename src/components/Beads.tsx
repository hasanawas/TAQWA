import { memo, useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { beadsFor, litBeads } from '../lib/dhikr.ts';
import { STONES, type Design } from '../lib/design.ts';
import { useTheme } from '../theme';
import { archPath } from './Arch';

type Props = { design: Design['tasbih']; bead: Design['bead']; size: number; count: number; /** 0 counts without an end. */ target: number };
const MIDDLE = 150;
const turn = (degrees: number) => ((degrees - 90) * Math.PI) / 180;
const point = (r: number, degrees: number) => [MIDDLE + r * Math.cos(turn(degrees)), MIDDLE + r * Math.sin(turn(degrees))] as const;

/** What fills while the tasbih is counted, in one of its designs. The number stands in the middle, above it. */
export const Counting = memo(function Counting({ design, bead, size, count, target }: Props) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const full = target > 0 && count >= target;
  const beads = beadsFor(target);
  const lit = litBeads(count, target, beads);
  // Without an end, every 33 make a round.
  const share = target ? Math.min(1, count / target) : lit / beads;
  const [light, body, shade] = bead === 'emerald' ? STONES.emerald.map(c.tone) : STONES[bead];
  const stone = `url(#${id}b)`;
  const gold = `url(#${id}g)`;
  const glass = (on: boolean) => (on ? gold : stone);

  const beadsDrawing = () => {
    const r = 132;
    // The string opens at the bottom, where the long bead hangs.
    const gap = 34;
    const at = (i: number) => ((90 + gap / 2 + (i * (360 - gap)) / (beads - 1)) * Math.PI) / 180;
    const big = Math.min(11.4, ((2 * Math.PI * r * (360 - gap)) / 360 / beads) * 0.46);
    return (
      <>
        <Circle cx={150} cy={146} r={r} fill="none" stroke={c.gold} strokeOpacity={0.5} strokeWidth={1.4} />
        {Array.from({ length: beads }, (_, i) => <Circle key={i} cx={150 + r * Math.cos(at(i))} cy={146 + r * Math.sin(at(i))} r={i === lit - 1 ? big + 1.6 : big} fill={glass(i < lit)} />)}
        <Path d={archPath(24, 30, 138, 262, 4)} fill={glass(full)} />
        {/* The tassel */}
        <Path d="M143 294V299M147.5 294V300M152.5 294V300M157 294V299" stroke={c.gold} strokeWidth={1.8} strokeLinecap="round" />
      </>
    );
  };
  const ringDrawing = () => {
    const [x, y] = point(128, share * 360);
    return (
      <>
        <Circle cx={MIDDLE} cy={MIDDLE} r={128} fill="none" stroke={c.wallRaised} strokeWidth={20} />
        {share >= 1 ? <Circle cx={MIDDLE} cy={MIDDLE} r={128} fill="none" stroke={c.gold} strokeWidth={20} /> : share > 0 ? <Path d={`M${MIDDLE} ${MIDDLE - 128}A128 128 0 ${share > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`} fill="none" stroke={c.gold} strokeWidth={20} strokeLinecap="round" /> : null}
        <Circle cx={x} cy={y} r={15} fill={glass(count > 0)} />
      </>
    );
  };
  const windowDrawing = () => {
    const d = archPath(230, 284, 35, 8, 18);
    const top = 8 + 284 * (1 - share);
    return (
      <>
        <ClipPath id={`${id}w`}><Path d={d} /></ClipPath>
        <Path d={d} fill={c.wallRaised} />
        <G clipPath={`url(#${id}w)`}>
          <Rect x={35} y={top} width={230} height={Math.max(0, 292 - top)} fill={`url(#${id}f)`} />
          {share > 0 && share < 1 && <Line x1={35} x2={265} y1={top} y2={top} stroke={c.gold} strokeWidth={3} />}
        </G>
        <Path d={d} fill="none" stroke={full ? c.gold : c.onWallSoft} strokeOpacity={full ? 1 : 0.6} strokeWidth={2.4} />
      </>
    );
  };
  const raysDrawing = () => Array.from({ length: beads }, (_, i) => {
    const on = i < lit;
    const [x1, y1] = point(106, (i * 360) / beads);
    const [x2, y2] = point(on ? 142 : 130, (i * 360) / beads);
    return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? c.gold : c.onWallSoft} strokeOpacity={on ? 1 : 0.35} strokeWidth={Math.min(10, 320 / beads)} strokeLinecap="round" />;
  });
  const counterDrawing = () => (
    <>
      <Path d="M150 6C222 6 262 50 262 112C262 190 226 294 150 294S38 190 38 112C38 50 78 6 150 6Z" fill={stone} />
      <Path d="M150 6C222 6 262 50 262 112C262 190 226 294 150 294S38 190 38 112C38 50 78 6 150 6Z" fill="none" stroke={c.gold} strokeOpacity={0.55} strokeWidth={2} />
      <Rect x={72} y={92} width={156} height={104} rx={20} fill="#06110D" />
      <Rect x={72} y={92} width={156} height={104} rx={20} fill="none" stroke={c.gold} strokeWidth={2.4} />
      <Rect x={88} y={202} width={124} height={5} rx={2.5} fill="#06110D" opacity={0.5} />
      <Rect x={88} y={202} width={124 * share} height={5} rx={2.5} fill={c.gold} />
      <Circle cx={150} cy={248} r={27} fill="#06110D" opacity={0.35} />
      <Circle cx={150} cy={246} r={24} fill={gold} />
    </>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" aria-hidden>
      <Defs>
        {/* The light falls from the upper left, as on polished stone. */}
        <RadialGradient id={`${id}b`} cx="36%" cy="30%" r="75%">
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.45" stopColor={body} />
          <Stop offset="1" stopColor={shade} />
        </RadialGradient>
        <RadialGradient id={`${id}g`} cx="36%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#FBF0CF" />
          <Stop offset="0.45" stopColor="#D6B56D" />
          <Stop offset="1" stopColor="#96712F" />
        </RadialGradient>
        <LinearGradient id={`${id}f`} x1="0" y1="8" x2="0" y2="292" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.gold} stopOpacity={0.36} />
          <Stop offset="1" stopColor={c.gold} stopOpacity={0.2} />
        </LinearGradient>
      </Defs>
      {design === 'beads' ? beadsDrawing() : design === 'ring' ? ringDrawing() : design === 'window' ? windowDrawing() : design === 'rays' ? raysDrawing() : design === 'counter' ? counterDrawing() : null}
    </Svg>
  );
});
