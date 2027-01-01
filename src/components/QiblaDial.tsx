import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { t } from '../i18n';
import type { Design } from '../lib/design.ts';
import { scriptFont, scriptOf } from '../native/scripts';
import { F, useTheme } from '../theme';

const LETTERS = ['N', 'E', 'S', 'W'];
const M = 150;
/** The point at so many degrees from north, so far from the middle. */
const on = (deg: number, r: number) => [M + r * Math.sin((deg * Math.PI) / 180), M - r * Math.cos((deg * Math.PI) / 180)] as const;
const path = (...points: (readonly [number, number])[]) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

type Props = { design: Design['qibla']; size: number; /** Where the Kaaba is, from north. */ bearing: number; /** The phone faces it. */ there?: boolean; /** Too small for letters. */ small?: boolean };
/** A dial with north at the top. The Kaaba sits on the rim where the Qibla is. */
export function QiblaDial({ design, size, bearing, there, small }: Props) {
  const { c } = useTheme();
  const sage = c.tone('#A7C4AE');
  const gold = '#D6B56D';
  const letters = (r: number, px = 17) => !small && LETTERS.map((l, i) => {
    if (apart(i * 90, bearing) < 14) return null;
    const [x, y] = on(i * 90, r);
    return <SvgText key={l} x={x} y={y + px / 3} textAnchor="middle" fontFamily={scriptFont(scriptOf(t(l)) ?? '', true) ?? F.title} fontSize={px} fill={l === 'N' ? '#FAF8F0' : sage}>{t(l)}</SvgText>;
  });
  const marks = (r: number, long: number, short: number, step: number) => Array.from({ length: 360 / step }, (_, i) => {
    const deg = i * step;
    const main = deg % 30 === 0;
    const [[x1, y1], [x2, y2]] = [on(deg, r), on(deg, r - (main ? long : short))];
    return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={sage} strokeOpacity={main ? 0.9 : 0.4} strokeWidth={main ? 2 : 1.2} />;
  });
  const kaaba = (r: number, k = 14) => {
    const [x, y] = on(bearing, r);
    return (
      <G transform={`rotate(${bearing} ${x} ${y})`}>
        {there && <Circle cx={x} cy={y} r={k * 1.8} fill={gold} fillOpacity={0.22} />}
        <Rect x={x - k} y={y - k} width={k * 2} height={k * 2} rx={3} fill="#202B26" stroke={gold} strokeWidth={1.6} />
        <Rect x={x - k} y={y - k / 2} width={k * 2} height={k / 3} fill={gold} />
      </G>
    );
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" aria-hidden>
      {design === 'dial' && (
        <>
          <Circle cx={M} cy={M} r={138} fill={c.tone('#0B6B50')} fillOpacity={0.35} stroke={sage} strokeOpacity={0.45} strokeWidth={1.5} />
          {marks(134, 10, 5, 5)}
          {letters(108)}
          <Line x1={M} y1={M} x2={on(bearing, 78)[0]} y2={on(bearing, 78)[1]} stroke={gold} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={M} cy={M} r={6} fill={gold} />
          {kaaba(100)}
        </>
      )}
      {design === 'rose' && (
        <>
          <Circle cx={M} cy={M} r={138} fill="none" stroke={gold} strokeOpacity={0.7} strokeWidth={1.5} />
          <Circle cx={M} cy={M} r={130} fill="none" stroke={gold} strokeOpacity={0.35} strokeWidth={1} />
          {marks(130, 9, 0, 30)}
          {/* Eight points, each with a light and a dark side. */}
          {[45, 135, 225, 315, 0, 90, 180, 270].map((deg) => {
            const tip = on(deg, deg % 90 ? 60 : 92);
            const [a, b] = [on(deg - 45, 22), on(deg + 45, 22)];
            return (
              <G key={deg}>
                <Path d={path([M, M], a, tip)} fill={deg % 90 ? c.tone('#2B7F64') : sage} />
                <Path d={path([M, M], b, tip)} fill={deg % 90 ? c.tone('#0B6B50') : c.tone('#4F8C74')} />
              </G>
            );
          })}
          {letters(106)}
          <Line x1={M} y1={M} x2={on(bearing, 88)[0]} y2={on(bearing, 88)[1]} stroke={gold} strokeWidth={4} strokeLinecap="round" />
          <Circle cx={M} cy={M} r={8} fill={gold} />
          {kaaba(106)}
        </>
      )}
      {design === 'arrow' && (
        <>
          <Circle cx={M} cy={M} r={138} fill="none" stroke={c.wallRaised} strokeWidth={10} />
          {letters(104, 16)}
          <G transform={`rotate(${bearing} ${M} ${M})`}>
            {there && <Path d="M150 38L212 214L150 184L88 214Z" fill="none" stroke={gold} strokeOpacity={0.3} strokeWidth={16} strokeLinejoin="round" />}
            <Path d="M150 50L150 178L96 206Z" fill={gold} stroke={gold} strokeWidth={6} strokeLinejoin="round" />
            <Path d="M150 50L150 178L204 206Z" fill="#B8934A" stroke="#B8934A" strokeWidth={6} strokeLinejoin="round" />
          </G>
          {kaaba(138, 12)}
        </>
      )}
    </Svg>
  );
}
