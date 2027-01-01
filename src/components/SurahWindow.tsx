import { memo, useId, type ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Line, Path, Rect, Stop } from 'react-native-svg';
import { surahs } from '../state/quran';
import { useTheme } from '../theme';
import { archPath } from './Arch';
import { Cloud, Hills, SCENES, starPath, Stars, Sun, type Ink, type Sky } from './Scene';

// A window for each surah: something that is named in it, such as the cave, the palm tree or the two seas.
// Only nature and things, never a living being. The other surahs look out on Makkah's mountains or Madinah's palms.
const IVORY = '#FAF8F0';
const MOON = '#F2E6C4';
const WOOD = '#7D4A2A';
const DAY: Sky = ['#5E9B7E', '#F0DDB0'];
const DAWN: Sky = ['#2B7F64', '#F0DDB0'];
const DUSK: Sky = ['#0A5C45', '#DDBF7E'];
const NIGHT: Sky = ['#02241B', '#0B5A45'];
const DEEP: Sky = ['#064E3B', '#02241B'];

const SPARKS: [number, number, number][] = [[50, 14, 1.2], [36, 30, 1], [64, 26, 1.4], [26, 48, 1.1], [75, 46, 1.2], [44, 44, 0.9], [60, 56, 1], [84, 64, 1], [15, 66, 1]];
const Crescent = ({ x, y, r }: { x: number; y: number; r: number }) => <Path d={`M${x} ${y - r}A${r} ${r} 0 1 0 ${x + r * 0.95} ${y + r * 0.32}A${r * 0.8} ${r * 0.8} 0 0 1 ${x} ${y - r}Z`} fill={MOON} />;
const Rays = ({ x, y, from, to, n = 9, gold, spread = 180, width = 1.6 }: { x: number; y: number; from: number; to: number; n?: number; gold: string; spread?: number; width?: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const a = ((-90 - spread / 2 + (spread * i) / (n - 1)) * Math.PI) / 180;
      return <Line key={i} x1={x + from * Math.cos(a)} y1={y + from * Math.sin(a)} x2={x + to * Math.cos(a)} y2={y + to * Math.sin(a)} stroke={gold} strokeWidth={width} strokeLinecap="round" opacity={0.75} />;
    })}
  </>
);
/** A date palm. The crown stands at x, y. */
const Palm = ({ x, y, h, s = 1, leaf, lean = 4 }: { x: number; y: number; h: number; s?: number; leaf: string; lean?: number }) => (
  <G>
    <Path d={`M${x} ${y}C${x - lean * 0.2} ${y + h * 0.4} ${x - lean} ${y + h * 0.7} ${x - lean} ${y + h}`} fill="none" stroke={WOOD} strokeWidth={3.4 * s} strokeLinecap="round" />
    <G transform={`translate(${x} ${y}) scale(${s})`} fill={leaf}>
      <Path d="M0 0C-6-9-16-11-23-5C-15-6-8-3 0 1Z" />
      <Path d="M0 0C-9-3-18 2-20 11C-14 5-7 3 0 2Z" />
      <Path d="M0 0C6-9 16-11 23-5C15-6 8-3 0 1Z" />
      <Path d="M0 0C9-3 18 2 20 11C14 5 7 3 0 2Z" />
      <Path d="M0 0C-5-9-4-17 3-21C1-14 3-7 1 0Z" />
      <Path d="M-1 1C-6 5-8 11-6 17C-4 11-1 7 1 2ZM1 1C6 5 8 11 6 17C4 11 1 7-1 2Z" />
    </G>
  </G>
);
const Wave = ({ x, y, w, color }: { x: number; y: number; w: number; color: string }) => <Path d={`M${x} ${y}q${w / 8} -3 ${w / 4} 0t${w / 4} 0 ${w / 4} 0 ${w / 4} 0`} fill="none" stroke={color} strokeOpacity={0.6} strokeWidth={1.4} strokeLinecap="round" />;
/** A star with eight equal rays. */
const burst = (x: number, y: number, r: number, inner: number) =>
  Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 - Math.PI / 2; const d = i % 2 ? inner : r; return `${i ? 'L' : 'M'}${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z';
/** One cell of a honeycomb. */
const cell = (x: number, y: number, r: number) => `M${x} ${y - r}l${r * 0.866} ${r / 2}v${r}l${-r * 0.866} ${r / 2} ${-r * 0.866} ${-r / 2}v${-r}Z`;
const Tree = ({ x, y, s = 1, g, light = '#2B7F64', dark = '#0B6B50' }: { x: number; y: number; s?: number; g: Ink['g']; light?: string; dark?: string }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Path d="M-1.6 0V-14H1.6V0Z" fill={WOOD} />
    <Circle cx={0} cy={-22} r={11} fill={g(dark)} />
    <Circle cx={-7} cy={-17} r={7} fill={g(dark)} />
    <Circle cx={7} cy={-17} r={7} fill={g(dark)} />
    <Circle cx={-3} cy={-25} r={5.5} fill={g(light)} />
  </G>
);

type Picture = { sky: Sky; draw: (ink: Ink) => ReactNode };
const PICTURES: Record<string, Picture> = {
  // The straight path, 1:6
  path: { sky: DAWN, draw: ({ gold, g }) => (
    <>
      <Sun x={50} y={66} r={13} gold={gold} />
      <Path d="M0 84C18 74 32 72 48 78S84 72 100 76V116H0Z" fill={g('#2B7F64')} />
      <Path d="M0 92C24 84 40 80 52 81S84 86 100 86V116H0Z" fill={g('#0B6B50')} />
      <Path d="M32 116 49.3 81.5H51.3L68 116Z" fill={IVORY} />
    </>
  ) },
  // The heavens and the earth, 2:255
  heavens: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Stars at={SPARKS} />
      <Circle cx={50} cy={168} r={92} fill={g('#4F8C74')} opacity={0.35} />
      <Circle cx={50} cy={168} r={86} fill={g('#0B6B50')} />
      <Path d="M14 96C22 90 32 88 38 91 36 97 42 99 40 105S28 108 22 116H4C4 108 8 100 14 96ZM56 86C66 85 78 90 88 96 92 102 84 104 78 102S70 108 64 104 60 96 54 94 50 88 56 86ZM50 110C58 107 64 110 66 116H46Z" fill={g('#2B7F64')} />
      <Path d="M-4 95.5A92 92 0 0 1 104 95.5" fill="none" stroke={gold} strokeWidth={1.4} />
    </>
  ) },
  // The table, 5:114
  table: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Cloud x={30} y={46} s={0.75} color={g('#DCE8DC')} />
      <Cloud x={70} y={40} s={0.6} />
      <Path d="M8 84H92L100 116H0Z" fill={IVORY} />
      <Path d="M5.5 94H94.5L96 100H4Z" fill={gold} />
      <Ellipse cx={30} cy={78} rx={15} ry={5.5} fill="#AE8B45" />
      <Ellipse cx={30} cy={75} rx={15} ry={5.5} fill="#D9A862" />
      <Path d="M22 75h16M26 72l8 6" stroke="#AE8B45" strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M54 68H88A17 14 0 0 1 54 68Z" fill={g('#0B6B50')} />
      <Ellipse cx={71} cy={68} rx={17} ry={4} fill={WOOD} />
      <Circle cx={65} cy={65} r={4} fill="#8C5632" /><Circle cx={73} cy={64} r={4.4} fill="#6B3E22" /><Circle cx={79} cy={66} r={3.6} fill="#8C5632" />
    </>
  ) },
  // The ark on the waters, 11:42
  ark: { sky: ['#064E3B', '#6BA387'], draw: ({ gold, g }) => (
    <>
      <Cloud x={28} y={44} s={0.9} color={g('#4F8C74')} />
      <Cloud x={72} y={36} s={0.7} color={g('#4F8C74')} />
      {[[30, 58], [42, 50], [62, 52], [74, 50], [84, 62], [20, 66]].map(([x, y]) => <Path key={x} d={`M${x} ${y}l-3 9`} stroke={g('#DCE8DC')} strokeOpacity={0.6} strokeWidth={1.2} strokeLinecap="round" />)}
      <Path d="M34 66H66V78H34Z" fill={gold} />
      <Path d="M30 66 50 56 70 66Z" fill={WOOD} />
      <Path d="M14 74C22 78 78 78 86 74C84 88 76 98 66 98H34C24 98 16 88 14 74Z" fill={WOOD} />
      <Path d="M17 82C30 85 70 85 83 82M22 90C34 92 66 92 78 90" fill="none" stroke="#5B331A" strokeWidth={1.3} />
      <Path d="M0 92C14 84 24 96 38 92S62 86 74 92 92 88 100 90V116H0Z" fill={g('#0B6B50')} />
      <Path d="M0 103C16 97 28 106 44 102S76 98 100 104V116H0Z" fill={g('#085A44')} />
    </>
  ) },
  // Eleven stars, the sun and the moon, 12:4
  eleven: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Sun x={35} y={60} r={8} gold={gold} />
      <Crescent x={64} y={61} r={8.5} />
      {Array.from({ length: 11 }, (_, i) => { const a = (Math.PI * (i + 0.5)) / 11; return <Path key={i} d={starPath(50 - 34 * Math.cos(a), 74 - 49 * Math.sin(a), 3)} fill={IVORY} />; })}
      <Hills g={g} back="#1B5A46" front="#0B6B50" />
    </>
  ) },
  // Thunder, lightning and rain, 13:12
  thunder: { sky: ['#02241B', '#4F8C74'], draw: ({ gold, g }) => (
    <>
      <Path d="M54 52 42 76H52L45 98 66 70H55L63 52Z" fill={gold} />
      {[[22, 66], [32, 74], [72, 72], [82, 64], [26, 86], [76, 88]].map(([x, y]) => <Path key={`${x}${y}`} d={`M${x} ${y}l-3.4 9`} stroke={g('#DCE8DC')} strokeOpacity={0.7} strokeWidth={1.5} strokeLinecap="round" />)}
      <Cloud x={38} y={44} s={1.35} color={g('#DCE8DC')} />
      <Cloud x={66} y={48} s={1.15} />
      <Path d="M0 106C24 98 60 98 100 104V116H0Z" fill={g('#0B6B50')} />
    </>
  ) },
  // A good tree with a firm root, 14:24
  tree: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={68} y={36} r={7} gold={gold} />
      <Path d="M0 90H100V116H0Z" fill={g('#0B6B50')} />
      <Path d="M46 92C48 78 47 70 46 60H54C53 70 52 78 54 92Z" fill={WOOD} />
      <Path d="M49 90C46 98 36 98 30 106M50 90V110M51 90C54 98 64 98 70 106" fill="none" stroke="#C99A63" strokeWidth={2} strokeLinecap="round" />
      <Circle cx={50} cy={46} r={19} fill={g('#0B6B50')} />
      <Circle cx={33} cy={56} r={13} fill={g('#0B6B50')} />
      <Circle cx={67} cy={56} r={13} fill={g('#0B6B50')} />
      <Circle cx={42} cy={42} r={10} fill={g('#2B7F64')} />
      <Circle cx={60} cy={52} r={7} fill={g('#2B7F64')} />
      {[[38, 58], [50, 50], [62, 62], [56, 38], [30, 52], [70, 54]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.2} fill={gold} />)}
    </>
  ) },
  // The night journey, 17:1
  aqsa: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Stars at={SPARKS} />
      <Crescent x={76} y={44} r={6.5} />
      <Path d="M14 84C14 70 22 66 28 60C34 66 42 70 42 84Z" fill={gold} />
      <Path d="M28 54V61" stroke={gold} strokeWidth={1.4} />
      <Path d="M12 84H44V90H12Z" fill={IVORY} />
      <Path d="M8 90H48V116H8Z" fill={g('#5E9B7E')} />
      <Path d="M44 82C44 66 55 60 62 52C69 60 80 66 80 82Z" fill={IVORY} />
      <Path d="M62 52C56 60 50 66 50 82H44C44 66 55 60 62 52Z" fill={g('#A7C4AE')} />
      <Path d="M62 44V53" stroke={gold} strokeWidth={1.6} />
      <Path d="M34 84H92V116H34Z" fill={g('#A7C4AE')} />
      <Path d="M34 82H92V86.5H34Z" fill={gold} />
      {[38.5, 48, 72, 81.5].map((x) => <Path key={x} d={archPath(6.5, 17, x, 95, 0)} fill={g('#064E3B')} />)}
      <Path d={archPath(10, 24, 58, 92, 0)} fill={g('#02241B')} />
    </>
  ) },
  // The cave, and the sun that passes it by, 18:17
  cave: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={28} y={52} r={8.5} gold={gold} />
      <Path d="M36 116 58 44 70 62 82 54 104 92V116Z" fill={g('#4F8C74')} />
      <Path d="M-6 116 20 78 34 88 56 58 76 84 88 76 106 104V116Z" fill={g('#0B6B50')} />
      <Path d="M56 58 48 84 60 78 56 96 76 84Z" fill={g('#2B7F64')} />
      <Path d="M36 116C34 100 41 88 51 88S68 101 66 116Z" fill={g('#02241B')} />
      <Path d="M36 116C34 100 41 88 51 88C45 93 42 103 43 116Z" fill={gold} opacity={0.55} />
    </>
  ) },
  // The palm tree and the stream, 19:24
  palm: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Sun x={26} y={66} r={8} gold={gold} />
      <Hills g={g} />
      <Palm x={56} y={42} h={58} s={1.25} leaf={g('#064E3B')} lean={6} />
      {[[50, 50], [54, 52], [60, 52], [63, 49], [57, 55]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2} fill="#AE6B2E" />)}
      <Path d="M100 98C84 96 80 102 66 103S44 110 40 116H64C66 110 84 108 100 107Z" fill={g('#DCE8DC')} />
    </>
  ) },
  // A niche with a lamp, 24:35
  lamp: { sky: DEEP, draw: ({ gold, g }) => (
    <>
      <Path d={archPath(66, 86, 17, 30)} fill={g('#0B6B50')} />
      <Path d={archPath(46, 66, 27, 50)} fill={g('#064E3B')} />
      <Circle cx={50} cy={80} r={30} fill={gold} opacity={0.14} />
      <Circle cx={50} cy={80} r={20} fill={gold} opacity={0.2} />
      <Path d="M50 30V58M42 70 50 58 58 70" fill="none" stroke={gold} strokeWidth={1.4} />
      <Path d="M42 68H58L55 76C64 80 64 92 56 97H44C36 92 36 80 45 76Z" fill={gold} />
      <Path d="M46.5 72H53.5L52 78C57 82 57 90 53 93H47C43 90 43 82 48 78Z" fill={MOON} />
      <Path d="M44 97H56L58 101H42Z" fill="#AE8B45" />
    </>
  ) },
  // The two seas that meet, 55:19
  seas: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={50} y={50} r={11} gold={gold} />
      <Path d="M0 66H100V116H0Z" fill={g('#5E9B7E')} />
      <Path d="M52 66C46 76 58 84 51 94S56 108 50 116H100V66Z" fill={g('#064E3B')} />
      <Path d="M52 66C46 76 58 84 51 94S56 108 50 116" fill="none" stroke={IVORY} strokeWidth={1.8} />
      {[[8, 76, 26], [20, 84, 22], [6, 92, 30], [16, 101, 22], [5, 109, 18]].map(([x, y, w]) => <Wave key={y} x={x} y={y} w={w} color={IVORY} />)}
      {[[64, 74, 24], [70, 82, 24], [62, 90, 20], [68, 98, 26], [66, 107, 20]].map(([x, y, w]) => <Wave key={y} x={x} y={y} w={w} color={g('#A7C4AE')} />)}
      <Circle cx={50} cy={103} r={6.4} fill={IVORY} />
      <Circle cx={47.8} cy={100.8} r={1.9} fill="#FFFFFF" />
      <Path d="M50 109.4A6.4 6.4 0 0 0 56.4 103" fill="none" stroke={gold} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ) },
  // The sun and the moon, each in an orbit, 36:40
  orbits: { sky: NIGHT, draw: ({ gold }) => (
    <>
      <Stars at={[[50, 14, 1.2], [34, 32, 1], [80, 52, 1], [18, 62, 1], [24, 104, 1.2], [86, 102, 1], [68, 30, 1]]} />
      <G transform="rotate(-18 50 68)">
        <Ellipse cx={50} cy={68} rx={38} ry={15} fill="none" stroke={MOON} strokeOpacity={0.6} strokeWidth={1.2} strokeDasharray="1 4" strokeLinecap="round" />
      </G>
      <G transform="rotate(24 50 68)">
        <Ellipse cx={50} cy={68} rx={31} ry={24} fill="none" stroke={gold} strokeOpacity={0.7} strokeWidth={1.2} strokeDasharray="1 4" strokeLinecap="round" />
      </G>
      <Sun x={28} y={80} r={9} gold={gold} />
      <Crescent x={76} y={58} r={8} />
    </>
  ) },
  // The dunes, 46:21
  dunes: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Sun x={64} y={54} r={10} gold={gold} />
      <Path d="M0 82C22 64 40 66 58 76S86 72 100 66V116H0Z" fill={g('#4F8C74')} />
      <Path d="M0 82C22 64 40 66 58 76C44 76 30 84 20 96 12 92 6 88 0 90Z" fill={g('#5E9B7E')} />
      <Path d="M0 100C18 86 46 82 64 90S90 92 100 86V116H0Z" fill={g('#2B7F64')} />
      <Path d="M0 112C26 96 58 100 74 104S92 104 100 102V116H0Z" fill={g('#0B6B50')} />
      <Path d="M30 104C42 98 56 100 68 106M40 110C48 106 58 107 64 111" fill="none" stroke={g('#5E9B7E')} strokeWidth={1.2} strokeLinecap="round" />
    </>
  ) },
  // The mountain, 52:1
  mountain: { sky: DAWN, draw: ({ gold, g }) => (
    <>
      <Sun x={71} y={56} r={7.5} gold={gold} />
      <Path d="M-4 96 24 66 40 80 62 70 104 98V116H-4Z" fill={g('#5E9B7E')} />
      <Path d="M8 108 48 38 62 58 68 54 98 108Z" fill={g('#0B6B50')} />
      <Path d="M48 38 42 66 52 60 48 86 62 72 68 88 98 108H60L36 108 30 84Z" fill={g('#2B7F64')} />
      <Path d="M48 38 41 50 45.5 54 49 49 54 53 57 50.5Z" fill={IVORY} />
      <Path d="M0 104C24 96 70 100 100 104V116H0Z" fill={g('#064E3B')} />
    </>
  ) },
  // The star, 53:1
  star: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      <Stars at={[[50, 12, 1.1], [22, 58, 1], [82, 74, 1], [16, 76, 0.9], [74, 34, 1], [86, 56, 0.9]]} />
      <Path d="M74 26 40 68 32 60Z" fill={gold} opacity={0.28} />
      <Path d="M68 33 41 66 35 60Z" fill={MOON} opacity={0.5} />
      <Circle cx={37} cy={63} r={17} fill={gold} opacity={0.16} />
      <Path d={burst(37, 63, 15, 6.5)} fill={gold} />
      <Circle cx={37} cy={63} r={3.6} fill={IVORY} />
      <Hills g={g} back="#1B5A46" />
    </>
  ) },
  // The moon, 54:1
  moon: { sky: NIGHT, draw: ({ g }) => (
    <>
      <Stars at={[[50, 12, 1.1], [18, 62, 1], [84, 58, 1.2], [26, 84, 1], [78, 84, 1]]} />
      <Circle cx={50} cy={54} r={29} fill={IVORY} opacity={0.1} />
      <Circle cx={50} cy={54} r={21} fill={MOON} />
      <Circle cx={43} cy={47} r={3.8} fill="#DCCB9C" /><Circle cx={57} cy={58} r={5} fill="#DCCB9C" /><Circle cx={46} cy={64} r={2.6} fill="#DCCB9C" /><Circle cx={60} cy={44} r={2} fill="#DCCB9C" />
      <Hills g={g} back="#1B5A46" />
    </>
  ) },
  // Gardens and flowing water, 56:28
  garden: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={50} y={44} r={9} gold={gold} />
      <Hills g={g} back="#5E9B7E" front="#2B7F64" />
      <Tree x={22} y={96} s={1.1} g={g} light="#4F8C74" />
      <Tree x={80} y={94} s={1} g={g} light="#4F8C74" />
      <Path d="M48 86C44 92 56 96 52 102S38 110 34 116H72C72 108 66 104 64 99S56 92 53 86Z" fill={IVORY} />
      <Path d="M50 92C52 96 58 99 56 104S50 110 52 116" fill="none" stroke={g('#A7C4AE')} strokeWidth={1.8} strokeLinecap="round" />
      {[[14, 108], [24, 112], [84, 106], [92, 112]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.2} fill={gold} />)}
    </>
  ) },
  // The Friday prayer, 62:9
  mosque: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={60} y={38} r={7.5} gold={gold} />
      <Path d="M22 56H32V104H22ZM20 54H34V58H20Z" fill={IVORY} />
      <Path d="M23 54V46C23 42 27 39 27 35C27 39 31 42 31 46V54Z" fill={g('#0B6B50')} />
      <Path d="M44 80C44 66 56 62 62 54C68 62 80 66 80 80Z" fill={g('#0B6B50')} />
      <Path d="M62 46V55" stroke={gold} strokeWidth={1.8} />
      <Path d="M38 80H88V108H38Z" fill={IVORY} />
      <Path d={archPath(14, 24, 56, 84)} fill={g('#064E3B')} />
      <Path d={`${archPath(7, 13, 44, 88)}${archPath(7, 13, 75, 88)}`} fill={g('#A7C4AE')} />
      <Path d="M0 104C30 100 70 101 100 104V116H0Z" fill={g('#2B7F64')} />
    </>
  ) },
  // Seven heavens in layers, and lamps, 67:3
  seven: { sky: NIGHT, draw: ({ gold, g }) => (
    <>
      {Array.from({ length: 7 }, (_, i) => <Circle key={i} cx={50} cy={120} r={102 - i * 12} fill={g('#4F8C74')} opacity={0.17} />)}
      {[[50, 30, 2.6], [33, 42, 2], [68, 44, 2.2], [44, 56, 1.7], [60, 64, 1.9], [24, 62, 1.8], [79, 66, 1.8], [36, 74, 1.6], [52, 82, 1.5], [70, 84, 1.5]].map(([x, y, r]) => <Path key={x} d={starPath(x, y, r * 1.7)} fill={gold} />)}
      <Path d="M0 106C26 99 70 99 100 106V116H0Z" fill={g('#064E3B')} />
    </>
  ) },
  // The pen and what they write, 68:1
  pen: { sky: ['#0B6B50', '#043629'], draw: ({ gold, g }) => (
    <>
      <Path d="M12 74H88V116H12Z" fill={IVORY} />
      <Path d="M12 74H88V77H12Z" fill={gold} />
      <Path d="M78 86C70 84 66 92 60 88S50 86 46 92" fill="none" stroke={g('#064E3B')} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M76 100C64 97 52 104 38 99" fill="none" stroke={g('#A7C4AE')} strokeWidth={2} strokeLinecap="round" />
      <Path d="M46 92 52 78 82 34 88 38 59 82Z" fill={gold} transform="translate(-6 0)" />
      <Path d="M40 92 46 78 53 82Z" fill={g('#02241B')} />
      <Path d="M18 62H36L38 78C38 82 16 82 16 78Z" fill={g('#02241B')} /><Path d="M20 58H34V63H20Z" fill={gold} />
    </>
  ) },
  // By the sun and its brightness, 91:1
  sun: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Rays x={50} y={56} from={25} to={33} n={16} spread={337.5} gold={gold} width={2.2} />
      <Circle cx={50} cy={56} r={19} fill={gold} />
      <Circle cx={50} cy={56} r={13.5} fill={MOON} opacity={0.55} />
      <Hills g={g} />
    </>
  ) },
  // The morning light, 93:1, and the daybreak, 113:1
  daybreak: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Rays x={50} y={82} from={24} to={40} n={9} spread={150} gold={MOON} width={1.8} />
      <Circle cx={50} cy={82} r={26} fill={gold} opacity={0.25} />
      <Circle cx={50} cy={82} r={17} fill={gold} />
      <Path d="M0 84C22 76 40 82 54 84S84 78 100 82V116H0Z" fill={g('#2B7F64')} />
      <Path d="M0 98C22 90 45 87 66 92S90 97 100 95V116H0Z" fill={g('#0B6B50')} />
    </>
  ) },
  // By the night when it covers, 92:1
  night: { sky: NIGHT, draw: ({ g }) => (
    <>
      <Stars at={[...SPARKS, [30, 66, 0.9], [68, 70, 0.9], [50, 76, 1.1]]} />
      <Crescent x={56} y={44} r={12} />
      <Hills g={g} back="#1B5A46" front="#064E3B" />
    </>
  ) },
  // The fig and the olive, 95:1
  olive: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={72} y={42} r={7} gold={gold} />
      <Path d="M8 100C30 92 46 76 56 44" fill="none" stroke={WOOD} strokeWidth={2.4} strokeLinecap="round" />
      {[[22, 94, -62], [32, 88, 18], [34, 84, -70], [44, 75, 30], [44, 70, -58], [51, 60, 42], [51, 56, -46], [56, 44, 4]].map(([x, y, a]) => <Path key={`${x}${a}`} d="M0 0C-6-6-5-16 0-22C5-16 6-6 0 0Z" transform={`translate(${x} ${y}) rotate(${a})`} fill={g(a > 0 ? '#0B6B50' : '#2B7F64')} />)}
      <Ellipse cx={38} cy={92} rx={4.8} ry={6.2} fill={g('#064E3B')} /><Ellipse cx={51} cy={78} rx={4.8} ry={6.2} fill={g('#064E3B')} />
      <Path d="M78 78C70 86 64 94 70 102S88 104 90 96 84 84 78 78Z" fill="#6E3B52" /><Path d="M78 82C76 90 75 96 77 103M78 82C82 90 84 96 84 102" fill="none" stroke="#8E5A70" strokeWidth={1.2} strokeLinecap="round" />
    </>
  ) },
  // The night that is better than a thousand months, 97:3
  qadr: { sky: ['#02241B', '#2B7F64'], draw: ({ gold, g }) => (
    <>
      <Stars at={[...SPARKS, [34, 60, 1], [70, 68, 0.9], [54, 72, 0.9], [22, 76, 0.9]]} />
      <Crescent x={66} y={40} r={7.5} />
      <Path d="M0 90C22 82 44 85 62 88S90 88 100 84V116H0Z" fill={g('#0B6B50')} />
      <Path d="M36 102V92H64V102ZM40 92C40 84 50 82 50 77C50 82 60 84 60 92Z" fill={g('#02241B')} />
      <Path d="M68 102V82H72V102ZM67 82H73L70 76Z" fill={g('#02241B')} />
      <Path d={archPath(7, 9, 46.5, 93)} fill={gold} />
      <Path d={`${archPath(3.6, 5, 39.5, 95)}${archPath(3.6, 5, 57, 95)}`} fill={gold} opacity={0.8} />
      <Path d="M0 102C26 97 70 98 100 101V116H0Z" fill={g('#064E3B')} />
    </>
  ) },
  // The time of Asr, when shadows are long, 103:1
  shadow: { sky: DUSK, draw: ({ gold, g }) => (
    <>
      <Sun x={27} y={58} r={9.5} gold={gold} />
      <Path d="M0 86H100V116H0Z" fill={g('#2B7F64')} />
      <Path d="M48 98 100 112V116H92L46 100Z" fill={g('#064E3B')} opacity={0.75} />
      <Path d="M45 56H55V99H45Z" fill={IVORY} />
      <Path d="M50 56H55V99H50Z" fill={g('#DCE8DC')} />
      <Path d="M43 54H57V58H43ZM43 76H57V79H43Z" fill={gold} />
      <Path d="M46 54V46C46 41 50 38 50 33C50 38 54 41 54 46V54Z" fill={g('#0B6B50')} />
      <Path d={archPath(4, 9, 48, 63)} fill={g('#064E3B')} />
      <Path d="M42 99H58V102H42Z" fill={g('#064E3B')} />
    </>
  ) },
  // The river of al-Kawthar, 108:1
  river: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={62} y={44} r={8} gold={gold} />
      <Hills g={g} back="#5E9B7E" front="#0B6B50" />
      <Path d="M54 84C46 90 70 94 58 100S22 106 16 116H84C86 106 74 104 72 98S64 90 60 84Z" fill={IVORY} />
      <Path d="M62 98C56 103 40 106 36 114M68 100C66 106 58 108 56 114" fill="none" stroke={g('#A7C4AE')} strokeWidth={1.8} strokeLinecap="round" />
      {[[24, 102], [34, 98], [46, 95], [80, 100], [86, 106], [14, 108]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.4} fill={gold} />)}
    </>
  ) },
  // A gate that is opened, 110:1
  gate: { sky: ['#064E3B', '#085A44'], draw: ({ gold, g }) => (
    <>
      <Path d={archPath(64, 84, 18, 32)} fill={gold} />
      <Path d={archPath(56, 78, 22, 38)} fill={MOON} />
      <Path d="M22 80C34 74 50 76 78 78V116H22Z" fill={g('#5E9B7E')} />
      <Path d="M44 116 49 82H51L56 116Z" fill={IVORY} />
      <Path d="M22 78C22 68 26 60 32 53V110L22 116Z" fill={g('#0B6B50')} />
      <Path d="M78 78C78 68 74 60 68 53V110L78 116Z" fill={g('#0B6B50')} />
      <Circle cx={29} cy={86} r={1.8} fill={gold} /><Circle cx={71} cy={86} r={1.8} fill={gold} />
    </>
  ) },
  // Refuge, 114:1
  refuge: { sky: DEEP, draw: ({ gold, g }) => (
    <>
      <Path d={archPath(74, 92, 13, 24)} fill={g('#085A44')} />
      <Path d={archPath(54, 70, 23, 46)} fill={g('#0B6B50')} />
      <Path d={archPath(34, 48, 33, 68)} fill={g('#02241B')} />
      <Path d="M50 24V74" stroke={gold} strokeWidth={1.3} />
      <Circle cx={50} cy={82} r={15} fill={gold} opacity={0.22} />
      <Circle cx={50} cy={82} r={7.5} fill={gold} />
    </>
  ) },
  // What the bees make, 16:69
  honey: { sky: DAWN, draw: ({ gold, g }) => (
    <>
      <Path d="M-4 104 20 78 40 92 62 74 104 100V116H-4Z" fill={g('#5E9B7E')} opacity={0.7} />
      {[[50, 34], [37, 41.5], [63, 41.5], [50, 49], [37, 56.5], [63, 56.5], [50, 64], [24, 49], [76, 49], [37, 71.5]].map(([x, y], i) => (
        <G key={`${x}${y}`}>
          <Path d={cell(x, y, 8.4)} fill={i % 3 === 1 ? '#C99238' : gold} />
          <Path d={cell(x, y, 5.6)} fill={i % 3 === 1 ? gold : '#E9CF8F'} />
        </G>
      ))}
      <Path d="M50 72V84" stroke={gold} strokeWidth={3} strokeLinecap="round" />
      <Path d="M50 84C47 89 46 91 46 93A4 4 0 0 0 54 93C54 91 53 89 50 84Z" fill={gold} />
      <Path d="M0 108C24 100 72 101 100 106V116H0Z" fill={g('#0B6B50')} />
    </>
  ) },
  // The winds that are sent, and the clouds, 77:1, 30:48
  wind: { sky: DAY, draw: ({ gold, g }) => (
    <>
      <Sun x={64} y={38} r={8} gold={gold} />
      <Cloud x={36} y={48} s={1} />
      <Cloud x={74} y={56} s={0.75} color={g('#DCE8DC')} />
      <Path d="M6 71H56C63 71 63 62 57 62S52 68 55 69M24 78H70C77 78 77 69 71 69S66 75 69 76M4 84H40" fill="none" stroke={IVORY} strokeWidth={1.9} strokeLinecap="round" />
      <Path d="M0 94C22 84 42 88 60 92S88 92 100 88V116H0Z" fill={g('#2B7F64')} />
      <Path d="M0 104C26 96 52 99 74 102S94 102 100 100V116H0Z" fill={g('#0B6B50')} />
    </>
  ) },
  kaaba: SCENES.qibla,
  ornament: SCENES.names,
};
const OF: Record<number, keyof typeof PICTURES> = {
  1: 'path', 2: 'heavens', 3: 'kaaba', 5: 'table', 11: 'ark', 12: 'eleven', 13: 'thunder', 14: 'tree', 16: 'honey', 17: 'aqsa', 18: 'cave', 19: 'palm', 22: 'kaaba', 24: 'lamp', 25: 'seas',
  30: 'wind', 34: 'garden', 36: 'orbits', 46: 'dunes', 48: 'gate', 51: 'wind', 52: 'mountain', 53: 'star', 54: 'moon', 55: 'seas', 56: 'garden', 59: 'ornament', 62: 'mosque', 65: 'heavens',
  67: 'seven', 68: 'pen', 71: 'ark', 73: 'night', 76: 'garden', 77: 'wind', 78: 'mountain', 79: 'mountain', 80: 'olive', 84: 'moon', 85: 'seven', 86: 'star', 89: 'daybreak', 90: 'kaaba', 91: 'sun',
  92: 'night', 93: 'daybreak', 95: 'olive', 96: 'pen', 97: 'qadr', 103: 'shadow', 105: 'kaaba', 106: 'kaaba', 108: 'river', 110: 'gate', 112: 'ornament', 113: 'daybreak', 114: 'refuge',
};
const SKIES = [DAY, DUSK, NIGHT, DAWN];

/** Makkah's mountains or Madinah's palms, at another time of the day from surah to surah. */
function plain(s: number): Picture {
  const sky = SKIES[(s * 7) % 4];
  const x = 30 + ((s * 13) % 41);
  const meccan = surahs[s - 1].type === 'meccan';
  return { sky, draw: ({ gold, g }) => (
    <>
      {sky === NIGHT ? <><Stars at={SPARKS} /><Crescent x={x} y={44} r={9} /></> : <Sun x={x} y={sky === DAY ? 42 : 60} r={9} gold={gold} />}
      {meccan ? (
        <>
          <Path d={`M-4 98 ${16 + (s % 3) * 6} 68 34 82 ${54 + (s % 4) * 4} 62 78 84 90 74 104 92V116H-4Z`} fill={g(sky === NIGHT ? '#1B5A46' : '#4F8C74')} />
          <Path d="M0 104C20 92 44 90 62 96S88 100 100 96V116H0Z" fill={g('#0B6B50')} />
        </>
      ) : (
        <>
          <Hills g={g} back={sky === NIGHT ? '#1B5A46' : '#4F8C74'} />
          <Palm x={s % 2 ? 30 : 70} y={60} h={40} s={0.9} leaf={g(sky === NIGHT ? '#2B7F64' : '#064E3B')} lean={s % 2 ? -4 : 4} />
          <Palm x={s % 2 ? 52 : 48} y={70} h={32} s={0.7} leaf={g(sky === NIGHT ? '#4F8C74' : '#0B6B50')} lean={3} />
        </>
      )}
    </>
  ) };
}

const W = 100;
const H = 116;
const WINDOW = archPath(W, H, 0, 0, 9);
/** The window of a surah. */
export const SurahWindow = memo(function SurahWindow({ s, width, edge }: { s: number; width: number; /** A line around it, on a green wall. */ edge?: boolean }) {
  const { c } = useTheme();
  const id = useId().replace(/:/g, '');
  const { sky: [top, bottom], draw } = (OF[s] ? PICTURES[OF[s]] : plain(s)) as Picture;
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
