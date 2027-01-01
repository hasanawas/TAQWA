import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { starPath, type Design } from '../lib/design.ts';
import { useApp, type Mark } from '../state/store';
import { useTheme } from '../theme';

/** The pointed arch used all over the app: straight sides, then two arcs that meet at the top. */
export function archPath(w: number, h: number, x = 0, y = 0, foot = 0): string {
  const spring = Math.min(w * 0.764, h);
  // The arcs leave the sides vertically and meet at the point.
  const r = ((w / 2) ** 2 + spring ** 2) / w;
  const n = (v: number) => +v.toFixed(2);
  const bottom = foot
    ? `V${n(y + h - foot)}A${foot} ${foot} 0 0 1 ${n(x + w - foot)} ${n(y + h)}H${n(x + foot)}A${foot} ${foot} 0 0 1 ${n(x)} ${n(y + h - foot)}Z`
    : `V${n(y + h)}H${n(x)}Z`;
  return `M${n(x)} ${n(y + h - foot)}V${n(y + spring)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w / 2)} ${n(y)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + spring)}${bottom}`;
}

type DoorProps = { size?: number; mark?: Mark; /** This prayer's time is in now. */ open?: boolean; onWall?: boolean; /** Shows this shape and not the chosen one. */ shape?: Design['mark'] };
/** A prayer shown as a small doorway. It fills with light once the prayer is prayed. */
export function Door({ size = 32, mark, open, onWall, shape }: DoorProps) {
  const { c } = useTheme();
  const chosen = useApp((s) => s.design.mark);
  const which = shape ?? chosen;
  const w = 24;
  const h = 32;
  const lit = mark === 'done' || mark === 'jamaah';
  const line = onWall ? c.onWallSoft : open || mark ? c.primary : c.faint;
  const fill = lit ? (onWall ? c.wallRaised : c.dark ? c.tone('#0B6B50') : c.primary) : open ? (onWall ? c.tone('#A7C4AE33') : c.tint) : 'transparent';
  return (
    <Svg width={(size * 28) / 36} height={size} viewBox="0 0 28 36" style={{ flexShrink: 0 }} aria-hidden>
      <Path d={which === 'door' ? archPath(w, h, 2, 2, 2) : which === 'star' ? starPath(14, 21, 13) : 'M1.5 21A12.5 12.5 0 1 1 26.5 21A12.5 12.5 0 1 1 1.5 21Z'} fill={fill} stroke={lit ? fill : line} strokeWidth={1.8} strokeDasharray={mark === 'missed' ? '3 3' : undefined} />
      {lit && <Circle cx={14} cy={21} r={5} fill={c.gold} />}
      {mark === 'jamaah' && which !== 'door' && <Circle cx={14} cy={21} r={8} fill="none" stroke={c.gold} strokeWidth={1.4} />}
      {mark === 'jamaah' && which === 'door' && (
        <G fill={c.gold}>
          <Circle cx={7.6} cy={27.6} r={2.1} />
          <Circle cx={20.4} cy={27.6} r={2.1} />
        </G>
      )}
      {mark === 'late' && <Circle cx={14} cy={21} r={4.6} fill="none" stroke={c.dark || onWall ? c.gold : c.primary} strokeWidth={2} />}
    </Svg>
  );
}

/** A day shown as one window that fills from the floor, one fifth for each prayer. */
export function DayWindow({ share, today, size = 46, rest, light }: { share: number; today?: boolean; size?: number; rest?: boolean; /** On a white card and not on a green wall. */ light?: boolean }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const w = 30;
  const h = 40;
  return (
    <Svg width={(size * 34) / 44} height={size} viewBox="0 0 34 44" aria-hidden>
      <Defs>
        <ClipPath id={id}>
          <Path d={archPath(w, h, 2, 2, 3)} />
        </ClipPath>
      </Defs>
      <Path d={archPath(w, h, 2, 2, 3)} fill={light ? c.sunken : c.dark ? '#FFFFFF10' : '#FFFFFF1F'} />
      <G clipPath={`url(#${id})`}>
        <Rect x={2} y={2 + h * (1 - share)} width={w} height={h * share} fill={light && !c.dark ? c.primary : c.gold} />
      </G>
      <Path d={archPath(w, h, 2, 2, 3)} fill="none" stroke={today ? (light && !c.dark ? c.primary : c.gold) : light ? (rest ? c.faint : c.line) : c.onWallSoft} strokeOpacity={today || light ? 1 : 0.45} strokeWidth={today ? 2 : 1.2} strokeDasharray={rest ? '3 3' : undefined} />
    </Svg>
  );
}
