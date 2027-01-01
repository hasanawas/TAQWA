// The pictures of the stories, as plain shapes in a window that is 200 wide and 232 high. There are no people in them, and no faces.
import type { Shape } from './figures.ts';

/** night: the wall. deep and mid: greens of land and sea. pale: sage. light: ivory. gold: light and fire. */
export type Ink = 'night' | 'deep' | 'mid' | 'pale' | 'light' | 'gold' | 'wood';
export type Draw = Omit<Shape, 'tone'> & { ink: Ink };

const n = (v: number) => +v.toFixed(1);
const fill = (d: string, ink: Ink): Draw => ({ d, ink });
const line = (d: string, w: number, ink: Ink): Draw => ({ d, w, ink });
const dot = (x: number, y: number, r: number, ink: Ink, ry = r): Draw => fill(`M${n(x - r)} ${n(y)}a${r} ${ry} 0 1 0 ${n(r * 2)} 0a${r} ${ry} 0 1 0 ${n(-r * 2)} 0Z`, ink);
const star = (x: number, y: number, r: number): Draw => {
  const at = Array.from({ length: 8 }, (_, i) => {
    const size = i % 2 ? r * 0.38 : r;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    return `${n(x + size * Math.cos(a))} ${n(y + size * Math.sin(a))}`;
  });
  return fill(`M${at.join('L')}Z`, 'gold');
};
const moon = (x: number, y: number, r: number): Draw => fill(`M${x} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.35}A${n(r * 0.82)} ${n(r * 0.82)} 0 0 1 ${x} ${y - r}Z`, 'gold');
const stars = [star(64, 92, 6), star(138, 84, 7), star(40, 124, 5), star(160, 120, 5), star(100, 46, 5)];
const ground = (ink: Ink = 'mid') => fill('M-4 240V182C50 168 140 170 204 184V240Z', ink);
const hills = [fill('M-4 240V160C24 128 52 126 84 156C112 122 158 118 204 160V240Z', 'deep'), ground()];
const waves = (y: number, ink: Ink) => fill(`M-4 240V${y}Q10 ${y - 14} 24 ${y}T52 ${y}T80 ${y}T108 ${y}T136 ${y}T164 ${y}T192 ${y}T220 ${y}V240Z`, ink);
const ship = (y: number): Draw[] => [
  fill(`M76 ${y - 34}H124V${y - 8}H76Z`, 'light'), fill(`M70 ${y - 34}L100 ${y - 54}L130 ${y - 34}Z`, 'gold'),
  ...[86, 100, 114].map((x) => dot(x, y - 21, 3.6, 'deep')),
  fill(`M42 ${y - 10}H158C154 ${y + 14} 142 ${y + 28} 128 ${y + 28}H72C58 ${y + 28} 46 ${y + 14} 42 ${y - 10}Z`, 'wood'), line(`M50 ${y + 4}H150`, 2, 'light'),
];
const tree = (x: number, y: number, s = 1): Draw[] => [line(`M${x} ${y}V${n(y - 56 * s)}`, 9 * s, 'wood'), dot(x, y - 74 * s, 30 * s, 'pale'), dot(x - 24 * s, y - 58 * s, 19 * s, 'pale'), dot(x + 24 * s, y - 58 * s, 19 * s, 'pale')];
const palm = (x: number, y: number): Draw[] => [
  line(`M${x} ${y}C${x - 4} ${y - 30} ${x + 2} ${y - 60} ${x + 8} ${y - 84}`, 8, 'wood'),
  ...[[-44, 6], [-32, -22], [-2, -36], [32, -24], [46, 4]].map(([dx, dy]) => line(`M${x + 8} ${y - 84}Q${n(x + 8 + dx * 0.5)} ${n(y - 84 + dy - 14)} ${x + 8 + dx} ${y - 84 + dy + 10}`, 8, 'pale')),
  ...[[-2, 9], [8, 13], [17, 8]].map(([dx, dy]) => dot(x + dx, y - 84 + dy, 5, 'gold')),
];
const sun = (y: number): Draw[] => [dot(100, y, 27, 'gold'), ...[-150, -120, -90, -60, -30].map((a) => { const r = (a * Math.PI) / 180; return line(`M${n(100 + 37 * Math.cos(r))} ${n(y + 37 * Math.sin(r))}L${n(100 + 49 * Math.cos(r))} ${n(y + 49 * Math.sin(r))}`, 4.5, 'gold'); })];
const flame = (x: number, y: number, s: number, ink: Ink) => fill(`M${x} ${y}C${n(x - 26 * s)} ${y} ${n(x - 28 * s)} ${n(y - 30 * s)} ${n(x - 10 * s)} ${n(y - 48 * s)}C${n(x - 8 * s)} ${n(y - 36 * s)} ${n(x - 2 * s)} ${n(y - 36 * s)} ${x} ${n(y - 76 * s)}C${n(x + 10 * s)} ${n(y - 54 * s)} ${n(x + 32 * s)} ${n(y - 34 * s)} ${n(x + 24 * s)} ${n(y - 12 * s)}C${n(x + 20 * s)} ${n(y - 2 * s)} ${n(x + 10 * s)} ${y} ${x} ${y}Z`, ink);
const ant = (x: number, y: number, s = 1): Draw[] => [
  ...[-5, 0, 5].flatMap((d) => [line(`M${n(x + d * s)} ${y}L${n(x + d * 1.9 * s)} ${n(y + 10 * s)}`, 1.8 * s, 'light')]),
  dot(x - 11 * s, y - 2 * s, 7.5 * s, 'light', 5.5 * s), dot(x, y, 4.5 * s, 'light'), dot(x + 9 * s, y - 3 * s, 5 * s, 'light'), line(`M${n(x + 12 * s)} ${n(y - 6 * s)}L${n(x + 18 * s)} ${n(y - 13 * s)}`, 1.6 * s, 'light'),
];
const basket = (y: number): Draw[] => [fill(`M62 ${y}H138C136 ${y + 24} 128 ${y + 32} 116 ${y + 32}H84C72 ${y + 32} 64 ${y + 24} 62 ${y}Z`, 'wood'), fill(`M68 ${y}C72 ${y - 22} 128 ${y - 22} 132 ${y}Z`, 'light'), line(`M60 ${y}H140`, 5, 'gold')];
const reeds = (x: number): Draw[] => [line(`M${x} 214C${x} 180 ${x - 2} 160 ${x - 6} 138`, 4, 'pale'), line(`M${x + 9} 214C${x + 10} 190 ${x + 12} 172 ${x + 17} 154`, 4, 'pale'), line(`M${x - 6} 142V126`, 8, 'wood')];

export const SCENES = {
  sky: () => [moon(96, 104, 27), ...stars, ...hills],
  night: () => [moon(100, 84, 20), ...stars.slice(0, 4), fill('M-4 240V150H28V132H62V158H84V140H120V160H146V128H176V150H204V240Z', 'deep'), ...[[42, 146], [102, 154], [160, 144]].map(([x, y]) => fill(`M${x - 5} ${y + 12}V${y}Q${x} ${y - 8} ${x + 5} ${y}V${y + 12}Z`, 'gold')), ground()],
  hills: () => [dot(100, 82, 19, 'gold'), ...hills, line('M100 240C94 218 118 206 106 190C100 182 92 180 92 172', 7, 'pale')],
  sunrise: () => [...sun(142), ...hills],
  tree: () => [ground(), ...tree(100, 192, 1.3), ...[[84, 104], [108, 88], [122, 116], [76, 122]].map(([x, y]) => dot(x, y, 5.5, 'gold'))],
  garden: () => [dot(100, 74, 15, 'gold'), ground(), ...tree(52, 188, 0.8), ...tree(150, 190, 0.9), ...[80, 100, 120].flatMap((x, i) => [line(`M${x} 206V${184 - (i % 2) * 8}`, 3, 'pale'), dot(x, 180 - (i % 2) * 8, 6, 'gold')])],
  desert: () => [dot(100, 80, 20, 'gold'), fill('M-4 240V166C20 130 44 124 74 166Z', 'pale'), fill('M204 240V160C182 126 156 124 126 166Z', 'pale'), fill('M-4 240V172C60 156 140 160 204 174V240Z', 'wood'), line('M52 196C78 184 122 184 148 196', 3, 'light')],
  spring: () => [fill('M-4 240V166C20 130 44 124 74 166Z', 'pale'), fill('M204 240V160C182 126 156 124 126 166Z', 'pale'), fill('M-4 240V172C60 156 140 160 204 174V240Z', 'wood'), dot(100, 204, 50, 'light', 11), dot(100, 204, 38, 'mid', 7), line('M100 200V142', 6, 'light'), line('M100 146C92 122 72 128 70 156', 5, 'light'), line('M100 146C108 122 128 128 130 156', 5, 'light')],
  kaaba: () => [fill('M-4 -4H204V240H-4Z', 'mid'), moon(100, 54, 13), star(66, 78, 5), star(134, 78, 5), ground('pale'), fill('M52 94H148V190H52Z', 'night'), fill('M52 112H148V124H52Z', 'gold'), fill('M104 144H126V190H104Z', 'gold')],
  shipyard: () => [dot(100, 66, 14, 'gold'), ground(), ...ship(156), line('M58 200L72 178M142 200L128 178M100 204V184', 6, 'pale'), line('M26 206H62M32 199H56', 5, 'wood')],
  flood: () => [...[[58, 96], [82, 66], [120, 62], [146, 98], [36, 130], [166, 132], [100, 82]].map(([x, y]) => line(`M${x} ${y}L${x - 5} ${y + 14}`, 3, 'pale')), waves(166, 'deep'), ...ship(158), waves(188, 'mid'), waves(212, 'pale')],
  landed: () => [dot(138, 66, 15, 'gold'), line('M52 98C58 88 72 88 76 96C84 92 92 96 92 104H52Z', 5, 'pale'), fill('M-4 240V214L60 168H140L204 214V240Z', 'mid'), ...ship(142), waves(222, 'pale')],
  temple: () => [dot(100, 62, 13, 'gold'), ground(), fill('M44 110L100 82L156 110Z', 'light'), fill('M48 114H152V122H48Z', 'pale'), ...[56, 82, 108, 134].map((x) => fill(`M${x} 126H${x + 12}V184H${x}Z`, 'light')), fill('M42 186H158V196H42Z', 'pale')],
  fire: () => [ground(), line('M58 198L142 182M58 182L142 198', 10, 'wood'), flame(100, 186, 1.5, 'gold'), flame(66, 188, 0.8, 'gold'), flame(136, 188, 0.85, 'gold'), flame(102, 184, 0.75, 'light')],
  well: () => [moon(100, 54, 12), ground(), line('M62 168V98M138 168V98', 7, 'wood'), fill('M48 104L100 74L152 104Z', 'pale'), line('M100 102V134', 2.5, 'light'), fill('M89 134H111L107 154H93Z', 'gold'), fill('M52 162H148V204H52Z', 'light'), dot(100, 162, 48, 'pale', 9), dot(100, 162, 38, 'night', 6), line('M52 184H148M84 172V183M116 172V183M68 186V202M100 186V202M132 186V202', 2, 'pale')],
  grain: () => [dot(100, 68, 15, 'gold'), ground(), ...[46, 154].flatMap((x) => [line(`M${x} 198V130`, 3, 'pale'), ...[0, 1, 2, 3].flatMap((i) => [dot(x - 6, 130 + i * 11, 4, 'gold', 6), dot(x + 6, 130 + i * 11, 4, 'gold', 6)]), dot(x, 120, 4, 'gold', 7)]), fill('M76 140C64 160 62 200 74 204H126C138 200 136 160 124 140Z', 'light'), line('M76 140H124', 6, 'wood'), fill('M78 136C86 118 114 118 122 136Z', 'gold')],
  river: () => [dot(100, 74, 17, 'gold'), fill('M14 166L58 106L102 166Z', 'pale'), fill('M92 166L134 118L176 166Z', 'pale'), fill('M-4 240V164H204V240Z', 'mid'), fill('M-4 194C40 180 70 206 110 194S170 184 204 196V222C170 210 140 228 104 220S40 210 -4 222Z', 'light')],
  basket: () => [moon(100, 58, 13), star(60, 92, 5), star(142, 96, 5), waves(170, 'deep'), ...basket(160), waves(190, 'mid'), ...reeds(36), ...reeds(160), waves(216, 'pale')],
  seaside: () => [...sun(132), waves(140, 'deep'), waves(160, 'mid'), fill('M-4 240V200C50 178 140 176 204 194V240Z', 'wood')],
  parted: () => [dot(100, 62, 13, 'gold'), fill('M-4 240V112C20 92 44 96 62 116C72 128 70 140 62 146C74 168 62 200 50 240Z', 'mid'), fill('M204 240V112C180 92 156 96 138 116C128 128 130 140 138 146C126 168 138 200 150 240Z', 'mid'), line('M56 120C44 106 22 108 4 122M144 120C156 106 178 108 196 122', 5, 'light'), fill('M92 146H108L138 240H62Z', 'wood')],
  fish: () => [waves(84, 'deep'), fill('M28 152C40 112 98 102 138 132C150 142 156 146 166 138C172 130 178 126 186 128C182 142 182 158 188 172C176 174 168 168 162 162C152 156 148 162 138 170C98 200 40 192 28 152Z', 'pale'), line('M30 158C50 168 66 166 78 158', 3, 'deep'), line('M96 174C104 184 116 186 122 180', 4, 'deep'), ...[[40, 108, 4], [50, 96, 3], [46, 122, 2.5]].map(([x, y, r]) => dot(x, y, r, 'light')), waves(212, 'mid')],
  vine: () => [dot(146, 104, 13, 'gold'), waves(160, 'deep'), fill('M-4 240V186C50 172 130 168 204 200V240Z', 'wood'), line('M66 194C60 150 78 120 124 124C140 126 146 140 138 152', 5, 'pale'), ...[[66, 158], [76, 134], [98, 118], [126, 122], [140, 146]].map(([x, y]) => dot(x, y, 14, 'pale', 11)), dot(104, 146, 10, 'gold', 14), line('M104 124V134', 3, 'pale')],
  ants: () => [dot(100, 66, 15, 'gold'), fill('M-4 240V178H52L84 130Q100 116 116 130L148 178H204V240Z', 'wood'), fill('M90 146Q100 132 110 146V156H90Z', 'night'), ...ant(66, 190, 1.1), ...ant(112, 198, 1.3), ...ant(156, 192, 1), ...ant(30, 206, 1)],
  palm: () => [dot(54, 104, 12, 'gold'), ground(), ...palm(98, 196), line('M34 216C64 204 84 226 114 212S154 206 176 216', 8, 'light')],
  lamp: () => [line('M100 34V78', 2.5, 'gold'), dot(100, 120, 46, 'deep'), fill('M84 84H116L110 78H90Z', 'gold'), fill('M78 102L88 86H112L122 102L112 148H88Z', 'light'), fill('M86 150H114V157H86Z', 'gold'), flame(100, 140, 0.45, 'gold'), ground('deep'), fill('M62 196C62 186 138 186 138 196Z', 'pale'), dot(84, 184, 8, 'gold'), dot(100, 180, 8, 'pale'), dot(116, 184, 8, 'gold')],
  cave: () => [moon(140, 84, 12), star(66, 88, 6), star(100, 48, 5), fill('M-4 240V192L40 138L66 152L104 92L142 150L164 136L204 188V240Z', 'mid'), fill('M76 208V176Q80 148 100 142Q122 148 126 176V208Z', 'night'), dot(101, 190, 14, 'gold'), ground('deep')],
  mosque: () => [moon(100, 46, 9), ground(), fill('M40 192V98H52V192ZM148 192V98H160V192Z', 'light'), fill('M38 98L46 78L54 98ZM146 98L154 78L162 98Z', 'gold'), fill('M62 192V140H138V192Z', 'light'), fill('M66 138C64 108 90 96 100 80C110 96 136 108 134 138Z', 'pale'), fill('M88 192V166Q91 154 100 149Q109 154 112 166V192Z', 'gold')],
} as const satisfies Record<string, () => Draw[]>;
export type Scene = keyof typeof SCENES;
