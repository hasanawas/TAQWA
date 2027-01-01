// The parts of the app that come in several designs. What was there first is always the first choice.

export type Design = {
  /** What the tasbih looks like while counting. */
  tasbih: 'beads' | 'ring' | 'window' | 'rays' | 'counter' | 'number';
  /** What the beads are made of. */
  bead: 'emerald' | 'pearl' | 'onyx' | 'wood' | 'turquoise' | 'ruby';
  /** The top of the first page. */
  sky: 'window' | 'dial' | 'plain';
  /** What is filled in when a prayer is marked. */
  mark: 'door' | 'circle' | 'star';
  /** What turns on the page of the Qibla. */
  qibla: 'dial' | 'rose' | 'arrow';
  /** The pattern on green walls. */
  pattern: 'stars' | 'hexagons' | 'arches' | 'none';
  /** How More shows the parts of the app. */
  more: 'pictures' | 'icons' | 'list';
};
export const firstDesign: Design = { tasbih: 'beads', bead: 'emerald', sky: 'window', mark: 'door', qibla: 'dial', pattern: 'stars', more: 'pictures' };

type Options<K extends keyof Design> = { id: Design[K]; label: string }[];
export const DESIGNS: { [K in keyof Design]: Options<K> } = {
  tasbih: [
    { id: 'beads', label: 'Beads' },
    { id: 'ring', label: 'Ring' },
    { id: 'window', label: 'Window' },
    { id: 'rays', label: 'Rays' },
    { id: 'counter', label: 'Hand counter' },
    { id: 'number', label: 'Only the number' },
  ],
  bead: [
    { id: 'emerald', label: 'Like the theme' },
    { id: 'pearl', label: 'Pearl' },
    { id: 'onyx', label: 'Onyx' },
    { id: 'wood', label: 'Wood' },
    { id: 'turquoise', label: 'Turquoise' },
    { id: 'ruby', label: 'Ruby' },
  ],
  sky: [
    { id: 'window', label: 'Window' },
    { id: 'dial', label: 'Day circle' },
    { id: 'plain', label: 'Only the time' },
  ],
  mark: [
    { id: 'door', label: 'Doorway' },
    { id: 'circle', label: 'Circle' },
    { id: 'star', label: 'Star shape' },
  ],
  qibla: [
    { id: 'dial', label: 'Dial' },
    { id: 'rose', label: 'Compass rose' },
    { id: 'arrow', label: 'Arrow' },
  ],
  pattern: [
    { id: 'stars', label: 'Stars' },
    { id: 'hexagons', label: 'Hexagons' },
    { id: 'arches', label: 'Arches' },
    { id: 'none', label: 'None' },
  ],
  more: [
    { id: 'pictures', label: 'Pictures' },
    { id: 'icons', label: 'Icons' },
    { id: 'list', label: 'List' },
  ],
};

/** Saved designs from an older or a newer version of the app. What this one does not know becomes the first choice. */
export function soundDesign(saved: Partial<Record<keyof Design, unknown>>): Design {
  const known = (part: keyof Design) => (DESIGNS[part] as { id: string }[]).some((o) => o.id === saved[part]);
  return Object.fromEntries((Object.keys(firstDesign) as (keyof Design)[]).map((part) => [part, known(part) ? saved[part] : firstDesign[part]])) as Design;
}

/** The light, the body and the shade of a bead. Emerald follows the theme. */
export const STONES: Record<Design['bead'], [light: string, body: string, shade: string]> = {
  emerald: ['#5FA98B', '#157A5D', '#07402F'],
  pearl: ['#FFFFFF', '#E6E0D2', '#9C9788'],
  onyx: ['#8A8F8D', '#2A2F2D', '#080A09'],
  wood: ['#C08A5E', '#7E4B2A', '#3B1F0F'],
  turquoise: ['#B5EFEA', '#3FA9A5', '#15605F'],
  ruby: ['#E58A93', '#9E2A3A', '#4B0E18'],
};

/** An eight-pointed star made of two squares. */
export const starPath = (x: number, y: number, r: number) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const q = r * (i % 2 ? Math.SQRT1_2 / Math.cos(Math.PI / 8) : 1);
    return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  }).join('') + 'Z';
