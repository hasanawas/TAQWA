// The colors of the app. The brand is emerald, sage, ivory and champagne gold. Every other theme is the same
// palette with its greens turned to another hue and as light as before, so that all of them read equally well.
const light = {
  dark: false,
  bg: '#FAF8F0',
  raised: '#FFFFFF',
  sunken: '#F0EEE2',
  line: '#E1DECF',
  text: '#202B26',
  soft: '#55635B',
  faint: '#9AA69D',
  primary: '#0B6B50',
  onPrimary: '#FAF8F0',
  tint: '#E2ECE1',
  onTint: '#064E3B',
  wall: '#064E3B',
  wallRaised: '#0B6B50',
  onWall: '#FAF8F0',
  onWallSoft: '#B4CFBB',
  gold: '#D6B56D',
  danger: '#9A3B2F',
  /** What is written on gold. */
  onGold: '#06271E',
  scrim: 'rgba(3, 30, 23, 0.55)',
  /** The soft shadow under a card, and the deeper one under something that floats above the page. */
  shade: '0 1px 2px rgba(6, 39, 30, 0.05), 0 6px 20px rgba(6, 39, 30, 0.05)',
  float: '0 2px 6px rgba(6, 39, 30, 0.08), 0 24px 64px rgba(6, 39, 30, 0.24)',
  /** Lies over a line under the mouse, and over one that is touched. */
  hover: 'rgba(6, 78, 59, 0.04)',
  touch: 'rgba(6, 78, 59, 0.08)',
  /** Turns one of the greens of a drawing to the theme. */
  tone: (hex: string): string => hex,
};
export type Colors = typeof light;
const dark: Colors = {
  dark: true,
  bg: '#081A15',
  raised: '#10291F',
  sunken: '#0C2119',
  line: '#1F3C32',
  text: '#F1EEE2',
  soft: '#A9BDB0',
  faint: '#5F776B',
  primary: '#A7C4AE',
  onPrimary: '#06271E',
  tint: '#15362A',
  onTint: '#D5E4D7',
  wall: '#0A2A21',
  wallRaised: '#11402F',
  onWall: '#FAF8F0',
  onWallSoft: '#A7C4AE',
  gold: '#D6B56D',
  danger: '#E8A192',
  onGold: '#06271E',
  scrim: 'rgba(0, 0, 0, 0.6)',
  // On dark pages a card stands out by being lighter.
  shade: '0 0 0 rgba(0, 0, 0, 0)',
  float: '0 24px 64px rgba(0, 0, 0, 0.5)',
  hover: 'rgba(255, 255, 255, 0.04)',
  touch: 'rgba(255, 255, 255, 0.08)',
  tone: (hex) => hex,
};

export type ThemeColor = 'emerald' | 'ocean' | 'night' | 'plum' | 'rose' | 'clay' | 'sand' | 'ink';
/** `hue` is the angle on the color wheel (OKLCH), `chroma` how strong the color is next to the emerald, `paper` the same for the pages. */
export const THEME_COLORS: { id: ThemeColor; label: string; hue: number; chroma: number; paper: number }[] = [
  { id: 'emerald', label: 'Emerald', hue: 0, chroma: 1, paper: 1 },
  { id: 'ocean', label: 'Ocean', hue: 220, chroma: 0.95, paper: 0.8 },
  { id: 'night', label: 'Night blue', hue: 264, chroma: 1.25, paper: 0.8 },
  { id: 'plum', label: 'Plum', hue: 322, chroma: 1.05, paper: 0.8 },
  { id: 'rose', label: 'Rose pink', hue: 8, chroma: 1.15, paper: 1 },
  { id: 'clay', label: 'Clay', hue: 42, chroma: 1.05, paper: 1.3 },
  { id: 'sand', label: 'Sand', hue: 78, chroma: 0.6, paper: 1.6 },
  { id: 'ink', label: 'Ink', hue: 95, chroma: 0.04, paper: 0.2 },
];

/** The colors of a day, for those who want a new one with each prayer. */
export const DAY_COLORS = [
  { from: 'fajr', color: 'night' }, { from: 'sunrise', color: 'ocean' }, { from: 'dhuhr', color: 'emerald' },
  { from: 'asr', color: 'sand' }, { from: 'maghrib', color: 'rose' }, { from: 'isha', color: 'plum' },
] as const;
/** The color of this moment. The night lasts until Fajr. */
export function colorAt(ms: number, day: Record<(typeof DAY_COLORS)[number]['from'], number>): ThemeColor {
  return DAY_COLORS.findLast((x) => ms >= day[x.from])?.color ?? 'plum';
}

type Lch = [light: number, chroma: number, hue: number];
const curve = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const back = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** OKLCH, in which equal steps look equal. */
export function toLch(hex: string): Lch {
  const [r, g, b] = [1, 3, 5].map((i) => curve(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360];
}
function fromLch([light, chroma, hue]: Lch): string {
  const at = (hue * Math.PI) / 180;
  for (let k = chroma; ; k -= 0.004) {
    const [x, y] = [Math.max(0, k) * Math.cos(at), Math.max(0, k) * Math.sin(at)];
    const l = (light + 0.3963377774 * x + 0.2158037573 * y) ** 3;
    const m = (light - 0.1055613458 * x - 0.0638541728 * y) ** 3;
    const s = (light - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    // A screen cannot show every color. Then it is made paler, not darker.
    if (k <= 0 || rgb.every((v) => v > -0.0005 && v < 1.0005)) return `#${rgb.map((v) => Math.round(back(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }
}

/** Turns a green of the brand to the hue of a theme. Gold, ivory and red stay. What follows the six digits, for how clear it is, is kept. */
export function toneOf(id: ThemeColor): (hex: string) => string {
  const theme = THEME_COLORS.find((x) => x.id === id) ?? THEME_COLORS[0];
  if (theme.id === 'emerald') return (hex) => hex;
  const known = new Map<string, string>();
  return (hex) => {
    const had = known.get(hex);
    if (had) return had;
    const [l, k, h] = toLch(hex);
    const out = h > 125 && h < 200 ? fromLch([l, k * theme.chroma, theme.hue]) + hex.slice(7) : hex;
    known.set(hex, out);
    return out;
  };
}

const PAPER = ['bg', 'raised', 'sunken', 'line'] as const;
function paint(id: ThemeColor, isDark: boolean, black: boolean): Colors {
  const theme = THEME_COLORS.find((x) => x.id === id) ?? THEME_COLORS[0];
  const tone = toneOf(theme.id);
  const base = isDark ? dark : light;
  const out = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, typeof v === 'string' && v[0] === '#' ? tone(v) : v])) as Colors;
  out.tone = tone;
  if (!isDark && theme.id !== 'emerald') {
    for (const k of PAPER) {
      const [l, chroma] = toLch(base[k]);
      out[k] = fromLch([l, chroma * theme.paper, theme.hue]);
    }
  }
  if (isDark && black) Object.assign(out, { bg: '#000000', sunken: mixed(out.sunken, 0.6), raised: mixed(out.raised, 0.75), wall: mixed(out.wall, 0.75) });
  return out;
}
/** Nearer to black. */
const mixed = (hex: string, k: number) => { const [l, c, h] = toLch(hex); return fromLch([l * k, c * k, h]); };

const made = new Map<string, Colors>();
/** The colors of a theme, always the same object for the same theme. */
export function colorsOf(id: ThemeColor, isDark: boolean, black = false): Colors {
  const key = `${id}${isDark}${isDark && black}`;
  const c = made.get(key) ?? paint(id, isDark, black);
  made.set(key, c);
  return c;
}

/** What the pages of the Quran stand on, whatever color the rest of the app has. */
export type Paper = 'app' | 'white' | 'cream' | 'sage' | 'night' | 'black';
export const PAPERS: { id: Paper; label: string }[] = [
  { id: 'app', label: 'Like the app' }, { id: 'white', label: 'White' }, { id: 'cream', label: 'Cream' },
  { id: 'sage', label: 'Soft green' }, { id: 'night', label: 'Night' }, { id: 'black', label: 'Black' },
];
const LIGHT_PAPERS: Partial<Record<Paper, Partial<Colors>>> = {
  white: { bg: '#FFFFFF', raised: '#FFFFFF', sunken: '#F3F4F1', line: '#E3E5E0', text: '#1B2320', soft: '#55615B', tint: '#E6EFE6' },
  cream: { bg: '#F4E9CF', raised: '#FBF3E0', sunken: '#EADDBE', line: '#DFD0AC', text: '#2E2417', soft: '#635339', tint: '#E6DDB9' },
  sage: { bg: '#DFEADC', raised: '#EEF5EB', sunken: '#D1DFCE', line: '#C2D2BF', text: '#1B2A22', soft: '#465A4E', tint: '#CBDDC9' },
};
const papers = new Map<string, Colors>();
/** The colors of such a page. What is not paper or ink keeps the color of the theme. */
export function paperOf(id: ThemeColor, paper: Exclude<Paper, 'app'>): Colors {
  const own = LIGHT_PAPERS[paper];
  if (!own) return colorsOf(id, true, paper === 'black');
  const key = `${id}${paper}`;
  const c = papers.get(key) ?? { ...colorsOf(id, false), ...own };
  papers.set(key, c);
  return c;
}
