import { memo, useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { starPath } from '../lib/design.ts';
import { SETS, type SetId } from '../lib/duas.ts';
import { useTheme } from '../theme';
import { archPath } from './Arch';
import { Figure } from './Figure';
import { Icon, type IconName } from './Icon';
import { moonShape } from './Moon';
import { SetWindow } from './SetWindow';

// Small pictures for the parts of the app, each in its window. Drawn on a field of 100 by 116.
const W = 100;
const H = 116;
const WINDOW = archPath(W, H, 0, 0, 9);

const IVORY = '#FAF8F0';
const SAGE = '#A7C4AE';
const MOSS = '#4F8C74';
const MOON = '#F2E6C4';
const CLOTH = '#0A211A';
export type Ink = { gold: string; /** Turns a green to the theme. */ g: (hex: string) => string };
export type Sky = [top: string, bottom: string];
/** What is seen through a window. */
export type Vista = { sky: Sky; draw: (ink: Ink) => ReactNode };
const DAY: Sky = ['#5E9B7E', '#F0DDB0'];
const DUSK: Sky = ['#0A5C45', '#DDBF7E'];
const NIGHT: Sky = ['#02241B', '#0B5A45'];

export { starPath };
export const Hills = ({ g, back = '#2B7F64', front = '#0B6B50' }: { g: Ink['g']; back?: string; front?: string }) => (
  <>
    <Path d="M0 88C20 78 36 80 55 86S86 79 100 83V116H0Z" fill={g(back)} />
    <Path d="M0 98C22 90 45 87 66 92S90 97 100 95V116H0Z" fill={g(front)} />
  </>
);
export const Stars = ({ at }: { at: [number, number, number][] }) => <>{at.map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={IVORY} opacity={0.8} />)}</>;
export const Sun = ({ x, y, r, gold }: { x: number; y: number; r: number; gold: string }) => (
  <>
    <Circle cx={x} cy={y} r={r * 1.8} fill={gold} opacity={0.25} />
    <Circle cx={x} cy={y} r={r} fill={gold} />
  </>
);
export const Cloud = ({ x, y, s = 1, color = IVORY }: { x: number; y: number; s?: number; color?: string }) => (
  <Path d="M-20 8a8 8 0 0 1 2-15.7a12 12 0 0 1 22-4a9.5 9.5 0 0 1 15 7.7a6.2 6.2 0 0 1 0 12Z" transform={`translate(${x} ${y}) scale(${s})`} fill={color} />
);
export const Coins = ({ x, y, n, gold }: { x: number; y: number; n: number; gold: string }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <G key={i}>
        <Path d={`M${x - 12} ${y - i * 6}v4a12 4 0 0 0 24 0v-4Z`} fill="#AE8B45" />
        <Ellipse cx={x} cy={y - i * 6} rx={12} ry={4} fill={gold} />
      </G>
    ))}
  </>
);

export const SCENES = {
  qibla: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Hills g={g} back={SAGE} front="#DDE8DA" />
      <Path d="M30 54 52 48V94L30 88Z" fill={g('#163A2F')} />
      <Path d="M52 48 76 53V88L52 94Z" fill={g(CLOTH)} />
      <Path d="M30 61 52 55.5V60.5L30 66Z" fill={gold} />
      <Path d="M52 55.5 76 60V65L52 60.5Z" fill={gold} />
      <Path d="M60 92.3V74L67 74.7V90.6Z" fill={gold} />
      <Path d="M6 110C22 112 34 108 42 99" fill="none" stroke={g('#0B6B50')} strokeWidth={2.4} strokeDasharray="1 5" strokeLinecap="round" />
    </>
  ) },
  ramadan: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Stars at={[[30, 34, 1.2], [72, 40, 1.4], [84, 62, 1.1], [14, 78, 1.2], [88, 84, 1.3]]} />
      <Path d={moonShape(23, 58, 8, 0.14, false)} fill={MOON} />
      <Hills g={g} back="#0A4A38" front="#053D2E" />
      <Circle cx={50} cy={66} r={31} fill={gold} opacity={0.16} />
      <Path d="M50 0V20" stroke={gold} strokeWidth={2} />
      <Circle cx={50} cy={23.5} r={3.6} fill="none" stroke={gold} strokeWidth={2} />
      <Path d="M50 27C58 31 62.5 37 63.5 45H36.5C37.5 37 42 31 50 27Z" fill={gold} />
      <Path d="M38 50H62L67 66L61 84H39L33 66Z" fill="#F7E6B8" />
      <Path d="M50 56C54.5 62 56.5 65.5 56.5 69.5A6.5 6.5 0 0 1 43.5 69.5C43.5 65.5 45.5 62 50 56Z" fill={gold} />
      <Path d="M50 50V55M50 77V84M38 50L33 66L39 84M62 50L67 66L61 84M33 66H42M58 66H67" fill="none" stroke="#AE8B45" strokeWidth={2} />
      <Path d="M34 45H66V50H34ZM36 84H64V89H36Z" fill="#AE8B45" />
      <Path d="M41 89H59L55 97H45Z" fill={gold} />
    </>
  ) },
  times: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Path d="M10 86C22 26 78 26 90 86" fill="none" stroke={g('#064E3B')} strokeOpacity={0.5} strokeWidth={1.8} strokeDasharray="1 5" strokeLinecap="round" />
      <Circle cx={22} cy={59} r={4} fill={g('#0B6B50')} />
      <Circle cx={78} cy={59} r={4} fill={IVORY} stroke={g('#0B6B50')} strokeWidth={1.6} />
      <Sun x={50} y={41} r={12} gold={gold} />
      <Hills g={g} />
    </>
  ) },
  log: { sky: ['#0A5C45', '#064E3B'], draw: ({ gold, g }) => (
    <>
      {([[50, 24, 1], [29, 50, 1], [71, 50, 1], [29, 82, 1], [71, 82, 0]] as const).map(([x, y, lit]) => (
        <G key={`${x}-${y}`}>
          <Path d={archPath(20, 26, x - 10, y, 2)} fill={lit ? gold : g('#0B6B50')} stroke={lit ? MOON : g(SAGE)} strokeOpacity={0.7} strokeWidth={1.2} />
        </G>
      ))}
    </>
  ) },
  fasting: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Path d="M52 18a16 16 0 1 0 15 21A13 13 0 0 1 52 18Z" fill={MOON} />
      <Stars at={[[76, 44, 1.4], [26, 50, 1.2], [36, 64, 1]]} />
      <Rect x={0} y={96} width={100} height={20} fill={g('#0B6B50')} />
      <Rect x={0} y={96} width={100} height={2.5} fill={gold} />
      <Ellipse cx={34} cy={78} rx={9} ry={5} fill="#6B3E22" transform="rotate(-18 34 78)" />
      <Ellipse cx={49} cy={75} rx={9} ry={5} fill="#7D4A2A" transform="rotate(12 49 75)" />
      <Ellipse cx={41} cy={71} rx={8.5} ry={4.8} fill="#8C5632" transform="rotate(-6 41 71)" />
      <Path d="M20 79H64A22 17 0 0 1 20 79Z" fill={IVORY} />
      <Path d="M71 74H87L85 96H73Z" fill={IVORY} opacity={0.45} />
      <Path d="M71.7 81H86.3L85 96H73Z" fill={IVORY} />
    </>
  ) },
  calendar: { sky: NIGHT, draw: () => (
    <>
      <Stars at={[[50, 20, 1.3], [32, 42, 1], [70, 38, 1.2], [22, 82, 1], [80, 86, 1.2]]} />
      <Circle cx={50} cy={58} r={22} fill={IVORY} opacity={0.1} />
      <Circle cx={50} cy={58} r={15} fill={MOON} />
      <Circle cx={45} cy={54} r={2.6} fill="#DCCB9C" />
      <Circle cx={55} cy={62} r={3.4} fill="#DCCB9C" />
      {([[16, 92, 0.12], [33, 99, 0.25], [67, 99, 0.75], [84, 92, 0.88]] as const).map(([x, y, p]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={7} fill={IVORY} opacity={0.14} />
          <Path d={moonShape(x, y, 7, p, false)} fill={MOON} />
        </G>
      ))}
    </>
  ) },
  hadith: { sky: ['#0B6B50', '#043629'], draw: ({ gold, g }) => (
    <>
      <Path d="M50 0V26" stroke={gold} strokeWidth={1.4} />
      <Circle cx={50} cy={40} r={26} fill={gold} opacity={0.16} />
      <Path d="M43 30H57L61 42 55 52H45L39 42Z" fill={gold} />
      <Path d="M47 34H53L55 42 52 48H48L45 42Z" fill={MOON} />
      <Path d="M50 84C40 75 24 74 12 78V104C24 100 40 101 50 109Z" fill={IVORY} />
      <Path d="M50 84C60 75 76 74 88 78V104C76 100 60 101 50 109Z" fill={g('#E4EDE3')} />
      <Path d="M19 84.5C28 83 37 84 44 88M19 91.5C28 90 37 91 44 95M81 84.5C72 83 63 84 56 88M81 91.5C72 90 63 91 56 95" fill="none" stroke={g(MOSS)} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ) },
  quran: { sky: ['#0A5C45', '#064E3B'], draw: ({ gold, g }) => (
    <>
      <Circle cx={50} cy={54} r={34} fill={gold} opacity={0.14} />
      <Path d="M30 108 62 74M70 108 38 74" stroke="#AE8B45" strokeWidth={7} strokeLinecap="round" />
      <Path d="M50 62C40 50 24 47 10 51V78C24 75 40 79 50 90Z" fill={IVORY} stroke={gold} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M50 62C60 50 76 47 90 51V78C76 75 60 79 50 90Z" fill={g('#E4EDE3')} stroke={gold} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M17 58C27 57 37 61 44 67M17 65C27 64 37 68 44 74M83 58C73 57 63 61 56 67M83 65C73 64 63 68 56 74" fill="none" stroke={g(MOSS)} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ) },
  names: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Circle cx={50} cy={64} r={40} fill={gold} opacity={0.1} />
      <Path d={starPath(50, 64, 33)} fill="none" stroke={gold} strokeWidth={1.6} />
      <Path d={starPath(50, 64, 25)} fill={gold} />
      <Path d={starPath(50, 64, 15)} fill={g('#064E3B')} />
      <Path d={starPath(50, 64, 7)} fill={MOON} />
    </>
  ) },
  zakat: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Hills g={g} />
      <Path d="M50 79C50 64 50 56 50 45" stroke={g('#0B6B50')} strokeWidth={3} strokeLinecap="round" />
      <Path d="M50 62C34 64 27 54 27 43 42 42 50 50 50 62Z" fill={g('#0B6B50')} />
      <Path d="M50 52C64 53 72 43 72 31 57 31 50 40 50 52Z" fill={g('#2B7F64')} />
      <Coins x={27} y={101} n={2} gold={gold} />
      <Coins x={73} y={101} n={3} gold={gold} />
      <Coins x={50} y={101} n={4} gold={gold} />
    </>
  ) },
  flight: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={70} y={42} r={9} gold={gold} />
      <Cloud x={24} y={58} s={0.7} />
      <Path d="M8 102C26 96 34 88 42 78" fill="none" stroke={IVORY} strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" />
      <G transform="translate(52 66) rotate(48) scale(0.92)">
        <Path d="M0 -32C4 -29 4.6 -22 4.6 -16V-7L30 9V15L4.6 7.5V20L12 26V30L0 27 -12 30V26L-4.6 20V7.5L-30 15V9L-4.6 -7V-16C-4.6 -22 -4 -29 0 -32Z" fill={IVORY} stroke={g('#064E3B')} strokeWidth={2.2} strokeLinejoin="round" />
      </G>
      <Cloud x={72} y={106} s={1.25} />
      <Cloud x={22} y={112} s={1.1} color={g('#E4EDE3')} />
    </>
  ) },
  feeling: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Hills g={g} />
      <Circle cx={50} cy={60} r={34} fill={gold} opacity={0.18} />
      <Circle cx={50} cy={60} r={25} fill={gold} opacity={0.22} />
      <Path d="M50 80C36 70 31 62 31 54.5A10 10 0 0 1 50 50A10 10 0 0 1 69 54.5C69 62 64 70 50 80Z" fill={IVORY} />
    </>
  ) },
  kids: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Cloud x={26} y={56} s={0.7} />
      <Hills g={g} />
      <Path d="M58 66C52 76 62 80 54 90S44 98 40 108" fill="none" stroke={IVORY} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M58 22 76 42 58 66 40 42Z" fill={gold} />
      <Path d="M58 22V66L40 42Z" fill={IVORY} />
      <Path d="M58 42H76L58 66Z" fill={g('#0B6B50')} />
      <Path d="M50 78 60 82 58 76ZM47 96 57 97 53 91Z" fill={gold} />
    </>
  ) },
  memorise: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      {/* The words leave the page one after the other, and stay in the heart. */}
      {([[30, 74, 14, 1], [49, 74, 20, 1], [34, 62, 20, 0.75], [59, 62, 11, 0.75], [38, 50, 9, 0.5], [51, 50, 14, 0.5], [44, 38, 14, 0.3]] as const).map(([x, y, w, clear]) => <Rect key={`${x}-${y}`} x={x} y={y} width={w} height={4.4} rx={2.2} fill={gold} opacity={clear} />)}
      <Path d={starPath(50, 26, 5)} fill={MOON} />
      <Path d="M50 92C40 83 24 82 12 86V107C24 103 40 104 50 112Z" fill={IVORY} />
      <Path d="M50 92C60 83 76 82 88 86V107C76 103 60 104 50 112Z" fill={g('#E4EDE3')} />
      <Path d="M19 92.5C28 91 37 92 44 96M81 92.5C72 91 63 92 56 96" fill="none" stroke={g(MOSS)} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ) },
  words: { sky: ['#0A5C45', '#4F8C74'], draw: ({ gold, g }) => (
    <>
      <Path d="M36 76H64L74 110H26Z" fill={g('#064E3B')} stroke={gold} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M39 104C39 92 44 86 50 82C56 86 61 92 61 104Z" fill={gold} opacity={0.85} />
      <Path d="M24 110V114M31 110V114M38 110V114M45 110V114M52 110V114M59 110V114M66 110V114M73 110V114" stroke={gold} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M35 30H65A9 9 0 0 1 74 39V53A9 9 0 0 1 65 62H55L48 70V62H35A9 9 0 0 1 26 53V39A9 9 0 0 1 35 30Z" fill={IVORY} />
      <Path d="M64 41H42M64 51H51" stroke={g('#0B6B50')} strokeWidth={4} strokeLinecap="round" />
      <Path d="M43 51H37" stroke={gold} strokeWidth={4} strokeLinecap="round" />
    </>
  ) },
} satisfies Record<string, Vista>;
export type SceneId = keyof typeof SCENES;

type Framed = { width: number; /** A light line around it, on a green wall. */ edge?: boolean };
export const Scene = ({ scene, ...rest }: Framed & { scene: SceneId }) => <Picture view={SCENES[scene]} {...rest} />;
/** A view in its window. */
export const Picture = memo(function Picture({ view: { sky: [top, bottom], draw }, width, edge }: Framed & { view: Vista }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} style={{ flexShrink: 0 }} aria-hidden>
      <Defs>
        <ClipPath id={`${id}a`}><Path d={WINDOW} /></ClipPath>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <Stop offset="0.1" stopColor={c.tone(top)} />
          <Stop offset="1" stopColor={c.tone(bottom)} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${id}a)`}>
        <Rect width={W} height={H} fill={`url(#${id}s)`} />
        {draw({ gold: c.gold, g: c.tone })}
        {edge && <Path d={WINDOW} fill="none" stroke={IVORY} strokeOpacity={0.55} strokeWidth={3} />}
      </G>
    </Svg>
  );
});

/** The picture for a page of the app, found by its address. A page without one gets its icon in the same window. */
export function PagePicture({ to, icon, width, plain }: { to: string; icon: IconName; width: number; /** Only the icon, on a light window. */ plain?: boolean }) {
  const { c } = useTheme();
  const [, first, second] = to.split(/[/?]/);
  if (!plain && first in SCENES) return <Scene scene={first as SceneId} width={width} />;
  if (!plain && first === 'guide') return <Figure picture={second === 'walk' ? 'kaaba' : 'takbir'} width={width} />;
  if (first === 'reader') return <Scene scene="quran" width={width} />;
  if (first === 'adhkar' && SETS.includes(second as SetId)) return <SetWindow set={second as SetId} width={width} />;
  const height = (width * H) / W;
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFill} aria-hidden><Path d={WINDOW} fill={plain ? c.tint : c.dark ? c.wallRaised : c.wall} /></Svg>
      <View style={{ marginTop: height * 0.16 }}><Icon name={icon} size={width * 0.42} color={plain ? c.onTint : c.gold} /></View>
    </View>
  );
}
