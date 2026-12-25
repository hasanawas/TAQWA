// The seven rounds as a map. What has been walked is gold.
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { t } from '../i18n';
import { SEVEN, type Rounds } from '../lib/rounds.ts';
import { F, useTheme } from '../theme';

const ALL = Array.from({ length: SEVEN }, (_, i) => i);
type Look = { stroke: string; strokeOpacity?: number; strokeWidth: number; strokeDasharray?: string };

export function RoundsPlan({ of, done, width }: { of: Rounds; done: number; width: number }) {
  const { c } = useTheme();
  const look = (i: number): Look => (i < done ? { stroke: c.gold, strokeWidth: 6 } : i === done ? { stroke: c.onWall, strokeWidth: 3, strokeDasharray: '1 8' } : { stroke: c.onWallSoft, strokeOpacity: 0.3, strokeWidth: 2 });
  return of === 'tawaf' ? <Tawaf look={look} done={done} width={width} /> : <Sai look={look} done={done} width={width} />;
}

type Props = { look: (i: number) => Look; done: number; width: number };
const M = 160;

/** Seen from above, with north at the top: the Black Stone is in the eastern corner, and people walk against the clock. */
function Tawaf({ look, done, width }: Props) {
  const { c } = useTheme();
  const ring = (i: number) => 66 + i * 13;
  const r = ring(Math.min(done, SEVEN - 1));
  return (
    <Svg width={width} height={width} viewBox="0 0 320 320" aria-hidden>
      {ALL.map((i) => <Circle key={i} cx={M} cy={M} r={ring(i)} fill="none" strokeLinecap="round" {...look(i)} />)}
      <Line x1={M + 54} y1={M} x2={M + 152} y2={M} stroke={c.onWall} strokeWidth={2.4} strokeLinecap="round" />
      {done < SEVEN && (
        <G stroke={c.onWall} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d={`M${M + 5} ${M - r - 8}L${M - 4} ${M - r}L${M + 5} ${M - r + 8}`} />
          <Path d={`M${M - r - 8} ${M - 5}L${M - r} ${M + 4}L${M - r + 8} ${M - 5}`} />
          <Path d={`M${M - 5} ${M + r - 8}L${M + 4} ${M + r}L${M - 5} ${M + r + 8}`} />
        </G>
      )}
      <Path d="M155 121A24 24 0 0 0 121 155" fill="none" stroke={c.onWallSoft} strokeWidth={4.5} strokeLinecap="round" />
      <Rect x={M - 31} y={M - 31} width={62} height={62} rx={2} transform={`rotate(45 ${M} ${M})`} fill="#0A211A" stroke={c.gold} strokeWidth={2.4} />
      <Circle cx={M + 44} cy={M} r={6} fill={c.onWall} />
    </Svg>
  );
}

/** Seven ways, one below the other. The first begins on Safa and the last ends on Marwah. */
function Sai({ look, done, width }: Props) {
  const { c } = useTheme();
  const y = (i: number) => 34 + i * 27;
  const [left, right] = [78, 242];
  return (
    <Svg width={width} height={(width * 236) / 320} viewBox="0 0 320 236" aria-hidden>
      <Path d="M0 236V74C10 48 32 40 46 56C60 74 62 120 66 236Z" fill={c.onWallSoft} fillOpacity={0.32} />
      <Path d="M320 236V74C310 48 288 40 274 56C260 74 258 120 254 236Z" fill={c.onWallSoft} fillOpacity={0.32} />
      {[110, 133].map((x) => <Line key={x} x1={x} y1={18} x2={x} y2={214} stroke="#9BE0B4" strokeWidth={2} strokeDasharray="1 6" strokeLinecap="round" />)}
      {ALL.map((i) => {
        const [from, to] = i % 2 ? [right, left] : [left, right];
        const back = i % 2 ? 9 : -9;
        const { strokeDasharray, ...head } = look(i);
        return (
          <G key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <Line x1={from} y1={y(i)} x2={to} y2={y(i)} strokeDasharray={strokeDasharray} {...head} />
            <Path d={`M${to + back} ${y(i) - 8}L${to} ${y(i)}L${to + back} ${y(i) + 8}`} {...head} strokeWidth={i === done ? 3.4 : head.strokeWidth} />
          </G>
        );
      })}
      <SvgText x={33} y={222} textAnchor="middle" fontFamily={F.strong} fontSize={14} fill={c.onWall}>{t('Safa')}</SvgText>
      <SvgText x={287} y={222} textAnchor="middle" fontFamily={F.strong} fontSize={14} fill={c.onWall}>{t('Marwah')}</SvgText>
    </Svg>
  );
}
