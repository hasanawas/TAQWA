import Svg, { Path } from 'react-native-svg';
import { rtl } from '../i18n';
import { ICONS } from './icon-paths';

// Icons drawn for this app, because no icon set has them. Same grid and line weight.
const OWN = {
  window: 'M56 216V136A101 101 0 0 1 128 36A101 101 0 0 1 200 136V216ZM106 146A22 22 0 1 0 150 146A22 22 0 1 0 106 146Z',
  hands: 'M108 220V64A26 26 0 0 0 56 64V122L45 105A14 14 0 0 0 21 119L56 180V220M148 220V64A26 26 0 0 1 200 64V122L211 105A14 14 0 0 1 235 119L200 180V220',
  kaaba: 'M44 60H212V208H44ZM44 104H212M144 208V148H180V208',
} as const;

// A string of prayer beads.
const beads = Array.from({ length: 9 }, (_, i) => {
  const a = ((90 + 20 + (i * 320) / 8) * Math.PI) / 180;
  const x = 128 + 74 * Math.cos(a);
  const y = 104 + 74 * Math.sin(a);
  return `M${(x + 17).toFixed(1)} ${y.toFixed(1)}A17 17 0 1 1 ${(x - 17).toFixed(1)} ${y.toFixed(1)}A17 17 0 1 1 ${(x + 17).toFixed(1)} ${y.toFixed(1)}Z`;
}).join('') + 'M128 184a11 11 0 0 1 11 11v41a7 7 0 0 1-14 0h-0v0a7 7 0 0 1-8 0v-41a11 11 0 0 1 11-11Z';

export type IconName = keyof typeof ICONS | keyof typeof OWN | 'beads';

/** Arrows point the other way where people read from right to left. */
const TURNED: Partial<Record<IconName, IconName>> = { 'arrow-left': 'arrow-right', 'arrow-right': 'arrow-left', 'caret-left': 'caret-right', 'caret-right': 'caret-left' };

/** Next to long words an icon keeps its size, also in a browser. */
const firm = { flexShrink: 0 };

type Props = { name: IconName; size?: number; color: string; filled?: boolean };

/** Decoration only. Give the button or row around it the label that screen readers need. */
export function Icon({ name: asked, size = 24, color, filled }: Props) {
  const name = (rtl() && TURNED[asked]) || asked;
  if (name in OWN) {
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" aria-hidden style={firm}>
        <Path d={OWN[name as keyof typeof OWN]} stroke={color} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} fillOpacity={filled ? 0.28 : 1} />
      </Svg>
    );
  }
  const d = name === 'beads' ? beads : (filled && (ICONS as Record<string, string>)[`${name}-fill`]) || ICONS[name as keyof typeof ICONS];
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" aria-hidden style={firm}>
      <Path d={d} fill={color} />
    </Svg>
  );
}
