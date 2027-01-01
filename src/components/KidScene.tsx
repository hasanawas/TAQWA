import { memo, useId } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { SCENES, type Draw, type Ink, type Scene } from '../lib/kid-scenes.ts';
import { useTheme } from '../theme';
import { archPath } from './Arch';

const W = 200;
const H = 232;
const WINDOW = archPath(W, H, 0, 0, 14);
/** A window is always night outside, in light and in dark mode. The greens follow the theme. */
const INKS: Record<Ink, string> = { night: '#064E3B', deep: '#0B6B50', mid: '#3F8E72', pale: '#A7C4AE', light: '#FAF8F0', gold: '#D6B56D', wood: '#9A7B45' };

/** A picture of a story in its window. */
export const KidScene = memo(function KidScene({ scene, width }: { scene: Scene; width: number }) {
  const id = useId().replace(/:/g, '');
  const { c } = useTheme();
  const ink = (name: Ink) => c.tone(INKS[name]);
  const shapes: Draw[] = SCENES[scene]();
  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <Defs>
        <ClipPath id={id}><Path d={WINDOW} /></ClipPath>
      </Defs>
      <Path d={WINDOW} fill={ink('night')} />
      <G clipPath={`url(#${id})`}>
        {shapes.map((s, i) => (s.w
          ? <Path key={i} d={s.d} fill="none" stroke={ink(s.ink)} strokeWidth={s.w} strokeLinecap="round" strokeLinejoin="round" />
          : <Path key={i} d={s.d} fill={ink(s.ink)} />))}
      </G>
    </Svg>
  );
});
