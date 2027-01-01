import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { MAT, PARTS, POSES, type Picture, type Pose, type Shape, type Tone } from '../lib/figures.ts';
import { useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { archPath } from './Arch';
import { Txt } from './ui';

const W = 200;
const H = 232;
const WINDOW = archPath(W, H, 0, 0, 14);
const isPose = (p: Picture): p is Pose => p in POSES;
const shapesOf = (p: Picture, woman: boolean): Shape[] => (isPose(p) ? [MAT, ...POSES[p](woman)] : PARTS[p]());

type Props = { picture: Picture; width: number; /** A number in the free corner beside the point of the arch. */ n?: number };
/** A drawing from the guide in its window. People are shown as a man or a woman, as the user chose. */
export const Figure = memo(function Figure({ picture, width, n }: Props) {
  const { c } = useTheme();
  const woman = useApp((s) => s.look.person === 'woman');
  const id = useId().replace(/:/g, '');
  const wall = c.dark ? c.wallRaised : c.wall;
  const tones: Record<Tone, string> = { robe: '#FAF8F0', cap: '#FAF8F0', water: '#FAF8F0', skin: c.tone('#A7C4AE'), scarf: c.tone('#D3E2D4'), hair: c.tone('#4F8C74'), mark: c.gold, gap: wall, cloth: c.tone('#0A211A') };
  return (
    <View style={{ width, height: (width * H) / W }}>
      <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <Defs>
          <ClipPath id={id}>
            <Path d={WINDOW} />
          </ClipPath>
        </Defs>
        <Path d={WINDOW} fill={wall} />
        <G clipPath={`url(#${id})`}>
          {/* People stand a little larger than they are drawn, with their feet in the same place. */}
          <G transform={isPose(picture) ? 'translate(-12 -23.5) scale(1.12)' : undefined}>
            {shapesOf(picture, woman).map((s, i) =>
              s.w ? (
                <Path key={i} d={s.d} fill="none" stroke={tones[s.tone]} strokeWidth={s.w} strokeLinecap={s.flat ? 'butt' : 'round'} strokeLinejoin="round" />
              ) : (
                <Path key={i} d={s.d} fill={tones[s.tone]} transform={s.turn ? `rotate(${s.turn.join(' ')})` : undefined} />
              ),
            )}
          </G>
        </G>
      </Svg>
      {n ? (
        <View style={[styles.n, { backgroundColor: c.tint }]}>
          <Txt kind="tiny" color={c.onTint} style={{ fontFamily: F.strong }} most={1}>{n}</Txt>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  n: { position: 'absolute', start: -4, top: -2, minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
});
