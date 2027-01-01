import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { archPath } from './Arch';
import { moonShape } from './Moon';
import { Cloud, Coins, Hills, Picture, Stars, Sun, type Vista } from './Scene';

// The weather of the heart: a small view from a window for each feeling, drawn on the field of Scene.tsx.
const IVORY = '#FAF8F0';
const SAGE = '#A7C4AE';
const MOON = '#F2E6C4';
const SAND = '#E4CF9E';
const Bird = ({ x, y, s = 1, color = IVORY }: { x: number; y: number; s?: number; color?: string }) => (
  <Path d="M-8 -2Q-4 -7 0 0Q4 -7 8 -2" transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
);

const MOODS: Record<string, Vista> = {
  // The sun is still there, behind the clouds.
  worried: { sky: ['#4F8C74', '#DDE8DA'], draw: ({ gold, g }) => (
    <>
      <Sun x={61} y={46} r={14} gold={gold} />
      <Cloud x={74} y={72} s={0.8} color={g('#A7C4AE')} />
      <Cloud x={43} y={62} s={1.35} />
      <Hills g={g} />
    </>
  ) },
  sad: { sky: ['#0A5C45', '#8DB79E'], draw: ({ gold, g }) => (
    <>
      <Sun x={82} y={88} r={7} gold={gold} />
      <Cloud x={50} y={48} s={1.5} />
      <Path d="M34 64L30 72M46 64L42 72M58 64L54 72M70 64L66 72M40 77L36 85M52 77L48 85M64 77L60 85" stroke={IVORY} strokeOpacity={0.85} strokeWidth={2.2} strokeLinecap="round" />
      <Hills g={g} />
    </>
  ) },
  // The day ends, and its light stays for a while.
  grieving: { sky: ['#0A5C45', '#DDBF7E'], draw: ({ gold, g }) => (
    <>
      <Sun x={50} y={84} r={13} gold={gold} />
      <Bird x={34} y={54} />
      <Bird x={52} y={42} s={0.9} />
      <Bird x={66} y={58} s={0.75} />
      <Hills g={g} />
    </>
  ) },
  // A tree full of fruit.
  grateful: { sky: ['#5E9B7E', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Hills g={g} back={SAGE} front="#0B6B50" />
      <Path d="M46 103C48 92 47 84 45 74H55C53 84 52 92 54 103Z" fill="#7A6136" />
      <Path d="M50 22C62 22 69 30 69 38C77 41 80 49 77 57C74 67 62 71 50 71S26 67 23 57C20 49 23 41 31 38C31 30 38 22 50 22Z" fill={g('#0B6B50')} />
      {[[40, 38], [57, 34], [68, 50], [50, 50], [32, 53], [43, 62], [61, 62]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={3.6} fill={gold} />)}
    </>
  ) },
  happy: { sky: ['#5E9B7E', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Circle cx={50} cy={52} r={13} fill={gold} />
      <Path d={Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const at = (r: number) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(52 + r * Math.sin(a)).toFixed(1)}`; return `M${at(18)}L${at(i % 2 ? 22 : 25)}`; }).join('')} stroke={gold} strokeWidth={2.6} strokeLinecap="round" />
      <Hills g={g} back={SAGE} front="#0B6B50" />
      {[[20, 104], [38, 99], [57, 104], [76, 101], [88, 107]].map(([x, y], i) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={3.2} fill={i % 2 ? MOON : IVORY} />
          <Circle cx={x} cy={y} r={1.3} fill={gold} />
        </G>
      ))}
    </>
  ) },
  angry: { sky: ['#02241B', '#2B6A55'], draw: ({ gold, g }) => (
    <>
      <Cloud x={50} y={48} s={1.55} color={g('#8FB3A0')} />
      <Cloud x={30} y={60} s={0.9} color={g('#6E9783')} />
      <Path d="M54 56L41 78H50L45 98L63 72H53L60 56Z" fill={gold} />
      <Hills g={g} back="#0A4A38" front="#053D2E" />
    </>
  ) },
  // The door is open, and light falls on the way to it.
  guilty: { sky: ['#02241B', '#0B5A45'], draw: ({ gold, g }) => (
    <>
      <Stars at={[[30, 40, 1.3], [68, 34, 1.4], [78, 58, 1.1], [22, 62, 1.1], [50, 24, 1.2]]} />
      <Rect y={88} width={100} height={28} fill={g('#053D2E')} />
      <Path d="M37 88H63L82 116H18Z" fill={gold} opacity={0.4} />
      <Path d={archPath(36, 50, 32, 38)} fill={g('#0B6B50')} />
      <Path d={archPath(26, 42, 37, 46)} fill={gold} />
      <Path d={archPath(14, 30, 43, 58)} fill={IVORY} opacity={0.75} />
    </>
  ) },
  // Two of them were in the cave, and Allah was with them (Quran 9:40).
  afraid: { sky: ['#02241B', '#0B5A45'], draw: ({ gold, g }) => (
    <>
      <Stars at={[[28, 46, 1.3], [44, 24, 1.3], [78, 54, 1.2], [14, 66, 1.1], [88, 70, 1.2]]} />
      <Path d={moonShape(66, 36, 7, 0.14, false)} fill={MOON} />
      <Path d="M-2 116L18 84L30 70L40 52L50 44L60 56L70 62L84 86L102 106V116Z" fill={g('#0B6B50')} />
      <Path d="M50 44L60 56L70 62L84 86L102 106V116H62L58 84Z" fill={g('#085A44')} />
      <Circle cx={48} cy={101} r={22} fill={gold} opacity={0.18} />
      <Path d="M36 116C35 100 39 88 48 86C57 88 61 100 60 116Z" fill={gold} />
    </>
  ) },
  lonely: { sky: ['#02241B', '#0B5A45'], draw: ({ gold, g }) => (
    <>
      <Stars at={[[26, 50, 1.2], [44, 22, 1.2], [16, 68, 1.1], [80, 62, 1.2]]} />
      <Circle cx={64} cy={42} r={9} fill={MOON} />
      <Rect y={80} width={100} height={36} fill={g('#0A4A38')} />
      <Path d="M54 88H74M58 95H70M52 102H76M60 109H68" stroke={MOON} strokeOpacity={0.55} strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M36 78V50C46 58 50 68 50 78Z" fill={IVORY} />
      <Path d="M33 78V58C26 64 23 72 23 78Z" fill={gold} />
      <Path d="M18 81H54C52 88 47 92 42 92H29C24 92 20 88 18 81Z" fill="#9A7B45" />
    </>
  ) },
  // After the rain.
  hopeless: { sky: ['#2B7F64', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      {([[40, gold], [33.5, IVORY], [27, g('#A7C4AE')]] as const).map(([r, color]) => <Path key={r} d={`M${50 - r} 92A${r} ${r} 0 0 1 ${50 + r} 92`} fill="none" stroke={color} strokeWidth={6.5} />)}
      <Cloud x={17} y={86} s={0.85} />
      <Cloud x={85} y={86} s={0.85} />
      <Hills g={g} />
    </>
  ) },
  // Stone on stone. One can be put down.
  tired: { sky: ['#5E9B7E', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Hills g={g} back={SAGE} front="#0B6B50" />
      <Ellipse cx={50} cy={97} rx={29} ry={9.5} fill={g('#064E3B')} />
      <Ellipse cx={47} cy={80} rx={23} ry={8.5} fill={g('#2B7F64')} />
      <Ellipse cx={53} cy={65} rx={18} ry={7.5} fill={IVORY} />
      <Ellipse cx={48} cy={52} rx={13.5} ry={6.5} fill={g('#7FAE92')} />
      <Ellipse cx={51} cy={41} rx={9} ry={5.2} fill={gold} />
    </>
  ) },
  unsure: { sky: ['#5E9B7E', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Hills g={g} back={SAGE} front="#0B6B50" />
      <Path d="M40 116C42 106 30 98 8 94L12 90C34 92 46 97 50 104C54 97 66 92 88 90L92 94C70 98 58 106 60 116Z" fill={SAND} />
      <Path d="M50 42V94" stroke="#7A6136" strokeWidth={3.6} strokeLinecap="round" />
      <Path d="M50 46H74L81 52.5L74 59H50Z" fill={IVORY} />
      <Path d="M50 62H28L21 68.5L28 75H50Z" fill={gold} />
    </>
  ) },
  // The way up, and the light that waits at the top.
  nervous: { sky: ['#0A5C45', '#DDBF7E'], draw: ({ gold, g }) => (
    <>
      <Sun x={50} y={42} r={11} gold={gold} />
      <Path d="M-4 116L50 44L104 116Z" fill={g('#0B6B50')} />
      <Path d="M50 44L104 116H64L56 92L60 74Z" fill={g('#085A44')} />
      <Path d="M34 114C52 109 66 107 64 101S36 96 38 90S58 86 57 81S44 76 46 71S52 66 50 60" fill="none" stroke={SAND} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ) },
  // What was broken, mended with gold.
  hurt: { sky: ['#0B6B50', '#064E3B'], draw: ({ gold, g }) => (
    <>
      <Circle cx={50} cy={66} r={38} fill={gold} opacity={0.14} />
      <Rect y={102} width={100} height={14} fill={g('#053D2E')} />
      <Path d="M41 34H59C60 42 58 46 58 48C72 54 76 66 73 78C70 92 62 99 60 103H40C38 99 30 92 27 78C24 66 28 54 42 48C42 46 40 42 41 34Z" fill={IVORY} />
      <Path d="M39 30H61V36H39Z" fill={SAGE} />
      <Path d="M58 50L50 60L55 68L44 78L49 88L42 102M50 60L34 58M55 68L73 72M44 78L28 80" fill="none" stroke={gold} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ) },
  // Both sides are weighed by the One who knows.
  jealous: { sky: ['#0A5C45', '#4F8C74'], draw: ({ gold, g }) => (
    <>
      <Path d="M50 30V98M36 100H64" stroke={gold} strokeWidth={4} strokeLinecap="round" />
      <Path d="M22 48L78 40" stroke={gold} strokeWidth={3.6} strokeLinecap="round" />
      <Circle cx={50} cy={30} r={4.5} fill={gold} />
      <Path d="M22 48L12 74M22 48L32 74M78 40L68 66M78 40L88 66" stroke={MOON} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M9 74H35C34 82 29 85 22 85S10 82 9 74Z" fill={IVORY} />
      <Path d="M65 66H91C90 74 85 77 78 77S66 74 65 66Z" fill={IVORY} />
      <Rect y={102} width={100} height={14} fill={g('#064E3B')} />
    </>
  ) },
  // It is a long way, and it has begun.
  far: { sky: ['#0A5C45', '#DDBF7E'], draw: ({ gold, g }) => (
    <>
      <Stars at={[[34, 34, 1.3], [68, 30, 1.2], [22, 56, 1.1]]} />
      <Path d="M0 78C26 72 72 72 100 78V116H0Z" fill={g('#0B6B50')} />
      <Path d="M20 116C30 104 74 104 72 96S40 92 42 86S56 82 55 76" fill="none" stroke={SAND} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M44 76V64C44 57 50 54 54 49C58 54 64 57 64 64V76Z" fill={IVORY} />
      <Path d="M70 76V48L73 42L76 48V76Z" fill={IVORY} />
      <Path d={archPath(7, 11, 50.5, 65, 0)} fill={gold} />
      <Path d="M54 49V44M73 42V38" stroke={gold} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ) },
  ill: { sky: ['#4F8C74', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Path d="M40 58C34 52 45 47 39 39M52 58C46 52 57 47 51 39M64 58C58 52 69 47 63 39" fill="none" stroke={IVORY} strokeWidth={3} strokeLinecap="round" />
      <Path d="M71 70C86 68 87 86 68 87" fill="none" stroke={IVORY} strokeWidth={5} strokeLinecap="round" />
      <Path d="M28 64H74C75 84 67 97 51 97S27 84 28 64Z" fill={IVORY} />
      <Path d="M28 64H74L73.4 72H28.6Z" fill={gold} />
      <Rect y={97} width={100} height={19} fill={g('#0B6B50')} />
      <Ellipse cx={51} cy={98} rx={31} ry={3.6} fill={g('#085A44')} />
    </>
  ) },
  // Birds leave their nests hungry in the morning, and come back full (Jami at-Tirmidhi 2344).
  money: { sky: ['#5E9B7E', '#F0DDB0'], draw: ({ gold, g }) => (
    <>
      <Path d="M78 30C66 34 58 43 56 53C46 48 34 48 25 55C35 56 42 60 47 67C44 69 41 70 37 70C43 77 57 78 64 69C70 62 69 54 72 47C76 46 80 47 84 48C83 43 80 41 76 41C79 38 80 34 78 30Z" fill={IVORY} />
      <Circle cx={77} cy={45} r={1.3} fill={g('#0B6B50')} />
      <Hills g={g} back={SAGE} front="#0B6B50" />
      <Coins x={32} y={100} n={2} gold={gold} />
      <Coins x={62} y={103} n={1} gold={gold} />
    </>
  ) },
  waiting: { sky: ['#02241B', '#0B5A45'], draw: ({ gold, g }) => (
    <>
      <Stars at={[[20, 62, 1.2], [82, 58, 1.3], [16, 86, 1.1], [86, 84, 1.2], [50, 18, 1.2]]} />
      <Rect y={104} width={100} height={12} fill={g('#053D2E')} />
      <Path d="M32 38H68V46C68 58 56 62 54 68C56 74 68 78 68 90V98H32V90C32 78 44 74 46 68C44 62 32 58 32 46Z" fill={IVORY} opacity={0.9} />
      <Path d="M36.5 49H63.5C62 57 53 61 50.6 66H49.4C47 61 38 57 36.5 49Z" fill={gold} />
      <Path d="M50 66V90" stroke={gold} strokeWidth={1.6} />
      <Path d="M35 98C37 90 44 86 50 84C56 86 63 90 65 98Z" fill={gold} />
      <Path d="M28 34H72V40H28ZM28 98H72V104H28Z" fill="#9A7B45" />
    </>
  ) },
};

/** The window of a feeling. */
export const Mood = ({ feeling, width, edge }: { feeling: string; width: number; edge?: boolean }) => <Picture view={MOODS[feeling]} width={width} edge={edge} />;
