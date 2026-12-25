// The drawings of the guide, as plain shapes. A window is 200 wide and 232 high, the floor is at 196.
// People have no faces. The prayer is seen from the side that shows each position best.

/** robe: clothes. skin: head, hands, feet. cap and scarf: on the head. mark: what a step is about. gap: the wall behind. */
export type Tone = 'robe' | 'skin' | 'cap' | 'scarf' | 'hair' | 'mark' | 'gap' | 'water';
export type Shape = {
  d: string;
  tone: Tone;
  /** Filled, unless it is a line of this width. */
  w?: number;
  /** A line that ends flat, not round. */
  flat?: boolean;
  /** Turned by this many degrees around a point. */
  turn?: [degrees: number, x: number, y: number];
};

const n = (v: number) => +v.toFixed(1);
const oval = (x: number, y: number, rx: number, ry = rx): string => `M${n(x - rx)} ${n(y)}a${rx} ${ry} 0 1 0 ${n(rx * 2)} 0a${rx} ${ry} 0 1 0 ${n(-rx * 2)} 0Z`;
const fill = (d: string, tone: Tone, turn?: Shape['turn']): Shape => ({ d, tone, turn });
const line = (d: string, w: number, tone: Tone): Shape => ({ d, w, tone });
/** A sleeve in front of the body. `edge` is the part that is set off by a thin line in the color of the wall. */
const sleeve = (d: string, edge: string, w = 14): Shape[] => [{ d: edge, w: w + 5, tone: 'gap', flat: true }, line(d, w, 'robe')];

export const MAT: Shape = line('M34 200H166', 4.5, 'mark');

// ------------------------------------------------------------ Standing, seen from the front
const ROBE = 'M91 84C80 86 72 91 70 102L64 187Q64 192 69 192H131Q136 192 136 187L130 102C128 91 120 86 109 84Q100 91 91 84Z';
/** A headscarf lies over the shoulders, so the arms come out from under it. */
const front = (woman: boolean | undefined, arms: Shape[]): Shape[] => [
  fill(oval(86, 193.5, 10, 4.5), 'skin'),
  fill(oval(114, 193.5, 10, 4.5), 'skin'),
  ...(woman ? [] : [fill('M93 74H107V90Q100 95 93 90Z', 'skin')]),
  fill(ROBE, 'robe'),
  ...arms,
  ...(woman
    ? [
        { d: 'M69 111C82 121 118 121 131 111', w: 5, tone: 'gap' as const },
        fill('M100 44C82 44 78 58 78 72C78 86 71 92 67 106C66 113 84 118.5 100 118.5C116 118.5 134 113 133 106C129 92 122 86 122 72C122 58 118 44 100 44Z', 'scarf'),
        fill(oval(100, 67, 11.5, 13.5), 'skin'),
      ]
    : [fill(oval(100, 65, 15, 16.5), 'skin'), fill('M83.5 62C83.5 41 116.5 41 116.5 62Q100 57 83.5 62Z', 'cap')]),
];
const palm = (x: number, y: number, side: number): Shape[] => [fill(oval(x, y, 6, 9.5), 'skin'), line(`M${x + side * 4} ${y + 5}L${x + side * 8.5} ${y}`, 4, 'skin')];

const stand = (woman?: boolean) =>
  front(woman, [
    fill(oval(63, 155, 5.5, 8), 'skin'), ...sleeve('M77 99C70 116 65 132 64 146', 'M74 112C69 124 65 136 64 150', 14),
    fill(oval(137, 155, 5.5, 8), 'skin'), ...sleeve('M123 99C130 116 135 132 136 146', 'M126 112C131 124 135 136 136 150', 14),
  ]);
const takbir = (woman?: boolean) =>
  front(woman, [...palm(61, 72, 1), ...palm(139, 72, -1), line('M79 101L56 116L60 88', 14, 'robe'), line('M121 101L144 116L140 88', 14, 'robe')]);
const folded = (woman?: boolean) =>
  front(woman, [
    ...sleeve('M123 100L134 131L104 133', 'M130 131L100 133', 13), fill(oval(92, 133, 8, 5.5), 'skin'),
    ...sleeve('M77 100L66 131L96 126', 'M70 130L101 125', 13), fill(oval(107, 124, 9, 6), 'skin'),
  ]);

const asking = (woman?: boolean) =>
  front(woman, [
    ...sleeve('M77 100L64 134L84 122', 'M67 132L88 120', 13), ...sleeve('M123 100L136 134L116 122', 'M133 132L112 120', 13),
    fill(oval(91, 117, 5.5, 9.5), 'skin', [38, 91, 117]), fill(oval(109, 117, 5.5, 9.5), 'skin', [-38, 109, 117]),
  ]);

// ------------------------------------------------------------ From the side, facing right
/** `lean` is how far the head is turned: 0 is upright, 90 looks at the floor. */
const head = (x: number, y: number, lean: number, woman?: boolean): Shape[] =>
  woman
    ? [fill(oval(x, y, 16.5), 'scarf'), fill(`M${x + 4} ${y - 11}C${x + 15} ${y - 10} ${x + 17} ${y + 7} ${x + 6} ${y + 12}C${x + 1} ${y + 6} ${x} ${y - 5} ${x + 4} ${y - 11}Z`, 'skin', [lean, x, y])]
    : [fill(oval(x, y, 15.5), 'skin'), fill(`M${x - 16.5} ${y + 1}C${x - 17} ${y - 21} ${x + 13} ${y - 22} ${x + 15.5} ${y - 5}Z`, 'cap', [lean, x, y])];

const ruku = (woman?: boolean): Shape[] => [
  fill(oval(76, 193.5, 15, 4.5), 'skin'),
  ...(woman ? [] : [line('M124 108L146 110', 14, 'skin')]),
  fill('M44 187L45 126C45 104 57 94 74 94H120C131 94 136 101 134 110C132 119 124 123 112 123H92C84 124 81 130 81 139L85 187Q85 192 80 192H49Q44 192 44 187Z', 'robe'),
  ...sleeve('M112 109L83 148', 'M102 122L80 152', 13),
  fill(oval(78, 154, 7.5, 6), 'skin'),
  ...(woman ? [fill('M103 93H132C146 93 152 99 152 110C152 122 140 129 122 128C108 126 100 112 103 93Z', 'scarf')] : []),
  ...head(151, 110, 98, woman),
];
const sujud = (woman?: boolean): Shape[] => [
  line('M40 190L36 179', 9, 'skin'),
  ...(woman ? [] : [line('M126 164L144 174', 14, 'skin')]),
  fill('M43 187C38 168 46 140 59 127C70 116 86 117 97 127L128 152C137 160 135 173 124 176C115 178 107 171 100 169C95 174 95 182 94 187Q93 192 88 192H49Q44 192 43 187Z', 'robe'),
  fill(oval(134, 192.5, 10, 3.8), 'skin'),
  ...sleeve('M120 163L108 179L124 188.5', 'M113 171L107 179L128 191', 12),
  ...(woman ? [fill('M106 133L136 157C146 165 148 178 138 184C128 184 118 180 110 172C102 162 100 146 106 133Z', 'scarf')] : []),
  ...head(149, 177, 118, woman),
];
const sitting = (woman?: boolean): Shape[] => [
  line('M54 190L51 177', 9, 'skin'),
  ...(woman ? [] : [line('M95 92V104', 14, 'skin')]),
  fill('M86 103C72 106 66 126 66 150C59 162 56 176 56 187Q56 192 61 192H142C154 192 155 177 143 173L112 163C109 148 112 122 107 109C103 101 94 101 86 103Z', 'robe'),
  ...sleeve('M90 116C87 138 98 152 122 162', 'M88 128C89 142 102 154 126 164', 13),
  fill(oval(131, 166, 8, 6), 'skin'),
  ...(woman ? [fill('M96 65C80 65 77 80 76 92C75 103 68 109 67 121C78 129 101 128 111 119C113 108 112.5 98 112.5 84C112.5 72 106 65 96 65Z', 'scarf')] : []),
  ...head(96, 82, 0, woman),
];
const pointing = (woman?: boolean): Shape[] => [...sitting(woman), line('M135 163L149 153', 4.5, 'skin')];

// ------------------------------------------------------------ Sitting, seen from behind
const salam = (side: 1 | -1, woman?: boolean): Shape[] => {
  const x = (v: number) => n(100 + side * (v - 100));
  return [
    fill('M92 98H108V116H92Z', woman ? 'scarf' : 'skin'),
    fill('M80 110C69 114 65 128 64 148C51 160 42 174 42 186Q42 192 48 192H152Q158 192 158 186C158 174 149 160 136 148C135 128 131 114 120 110Q100 103 80 110Z', 'robe'),
    ...(woman
      ? [
          fill('M100 67C83 67 80 80 79 92C78 104 69 108 67 121C76 135 124 135 133 121C131 108 122 104 121 92C120 80 117 67 100 67Z', 'scarf'),
          fill(`M${x(115)} 76C${x(123)} 80 ${x(124)} 96 ${x(116)} 101C${x(112)} 95 ${x(112)} 82 ${x(115)} 76Z`, 'skin'),
        ]
      : [fill(oval(x(116.5), 89, 4.5, 4), 'skin'), fill(oval(100, 86, 16), 'skin'), fill('M83 87C82 63 118 63 117 87Q100 82 83 87Z', 'cap')]),
    line(`M${x(103)} 54C${x(122)} 54 ${x(138)} 63 ${x(143)} 80`, 4.5, 'mark'),
    line(`M${x(134)} 74L${x(143.5)} 82L${x(150)} 71`, 4.5, 'mark'),
  ];
};

export const POSES = {
  stand, takbir, folded, asking, ruku, sujud, sitting, pointing,
  'salam-right': (woman?: boolean) => salam(1, woman),
  'salam-left': (woman?: boolean) => salam(-1, woman),
} as const;
export type Pose = keyof typeof POSES;

// ------------------------------------------------------------ Washing: what a step is about is gold
const drop = (x: number, y: number, s = 1): Shape => fill(`M${n(x)} ${n(y - 9 * s)}C${n(x + 1.5 * s)} ${n(y - 5 * s)} ${n(x + 5.5 * s)} ${n(y - 1 * s)} ${n(x + 5.5 * s)} ${n(y + 2.5 * s)}A${n(5.5 * s)} ${n(5.5 * s)} 0 1 1 ${n(x - 5.5 * s)} ${n(y + 2.5 * s)}C${n(x - 5.5 * s)} ${n(y - 1 * s)} ${n(x - 1.5 * s)} ${n(y - 5 * s)} ${n(x)} ${n(y - 9 * s)}Z`, 'water');
const COLLAR = fill('M26 240C28 204 56 190 82 184Q100 200 118 184C144 190 172 204 174 240Z', 'robe');

const FACE = 'M61 100C60 74 74 66 100 66C126 66 140 74 139 100C138 136 122 162 100 162C78 162 62 136 61 100Z';
const HAIR = 'M59 106C50 62 74 44 100 44C126 44 150 62 141 106C138 86 126 80 100 80C74 80 62 86 59 106Z';
const faceOn = (part: 'mouth' | 'nose' | 'face' | 'hair'): Shape[] => [
  fill('M84 146H116V188Q100 202 84 188Z', 'skin'),
  COLLAR,
  fill(oval(58, 112, 8, 13), 'skin'),
  fill(oval(142, 112, 8, 13), 'skin'),
  fill(FACE, part === 'face' ? 'mark' : 'skin'),
  fill(HAIR, part === 'hair' ? 'mark' : 'hair'),
  ...(part === 'mouth' ? [fill(oval(100, 138, 15, 7), 'mark')] : []),
  ...(part === 'nose' ? [fill('M96.5 98Q100 95 103.5 98C104 110 112 115 112 122C112 128 106 129.5 100 129.5C94 129.5 88 128 88 122C88 115 96 110 96.5 98Z', 'mark')] : []),
];
const fromSide = (part: 'hair' | 'ear'): Shape[] => [
  fill('M64 138C76 158 76 176 70 192L118 196C112 180 110 166 114 140Z', 'skin'),
  fill('M22 240C24 208 48 194 68 188Q92 204 116 190C140 196 160 208 164 240Z', 'robe'),
  fill('M64 146C48 128 46 104 56 84C66 62 88 52 108 54C130 56 142 70 143 90C143 97 146 101 150 108C152.5 112.5 150 115.5 144.5 116C145.5 120 145.5 123 143.5 126C144.5 129 144 132 141.5 134C142.5 144 137 152 125 152C115 152 104 148 98 142Z', 'skin'),
  fill('M66 150C46 130 44 104 54 82C64 60 88 50 110 52C128 54 140 64 143 82C130 82 118 86 115 96C113 103 108 104 102 101C92 98 87 106 89 116C91 130 82 144 66 150Z', part === 'hair' ? 'mark' : 'hair'),
  fill(oval(99, 115, 7.5, 12), part === 'ear' ? 'mark' : 'skin'),
];

/** An open hand: the wrist is at 0,0 and the fingers point up. */
const hand = (x: number, y: number, turn: number, thumb: 1 | -1, tone: Tone, s = 1): Shape[] => {
  const p = (a: number, b: number): string => {
    const r = (turn * Math.PI) / 180;
    return `${n(x + (a * Math.cos(r) - b * Math.sin(r)) * s)} ${n(y + (a * Math.sin(r) + b * Math.cos(r)) * s)}`;
  };
  const stroke = (a: [number, number], b: [number, number], w: number) => line(`M${p(...a)}L${p(...b)}`, n(w * s), tone);
  const t = thumb;
  return [
    stroke([-5, -14], [-5, -26], 21), stroke([5, -14], [5, -26], 21),
    stroke([-11.5, -30], [-13, -52], 7.6), stroke([-3.8, -30], [-4.4, -58], 7.6), stroke([3.8, -30], [4.4, -58], 7.6), stroke([11.5, -30], [13, -52], 7.6),
    stroke([t * 9, -12], [t * 21, -31], 8.5),
  ];
};
const hands = (tone: Tone): Shape[] => [
  line('M62 192V166', 24, 'skin'), line('M138 192V166', 24, 'skin'),
  ...hand(62, 162, 0, 1, tone, 1.22), ...hand(138, 162, 0, -1, tone, 1.22),
  { d: 'M62 240V186', w: 46, tone: 'robe', flat: true }, { d: 'M138 240V186', w: 46, tone: 'robe', flat: true },
];

export const PARTS = {
  intention: () => [fill('M100 172C66 146 52 125 52 104C52 87 64 77 78 77C88 77 96 83 100 91C104 83 112 77 122 77C136 77 148 87 148 104C148 125 134 146 100 172Z', 'mark')],
  hands: () => [...hands('mark'), drop(100, 74, 1.3), drop(28, 112), drop(172, 112), drop(100, 116)],
  mouth: () => [...faceOn('mouth'), drop(76, 170), drop(126, 172, 1.2), drop(152, 150)],
  nose: () => [...faceOn('nose'), drop(76, 170), drop(126, 172, 1.2), drop(152, 150)],
  face: () => [...faceOn('face'), drop(36, 122), drop(164, 122), drop(44, 158, 1.2), drop(156, 158, 1.2)],
  arms: () => [
    line('M24 78L52 124', 40, 'robe'), line('M58 132L74 156', 25, 'skin'), line('M74 158L128 118', 25, 'mark'), ...hand(124, 121, 53, -1, 'mark', 1.05),
    drop(98, 180, 1.2), drop(126, 160), drop(72, 194), drop(152, 134, 1.1),
  ],
  head: () => [...fromSide('hair'), line('M146 60C124 30 62 26 38 78', 4.5, 'mark'), line('M27.5 70L37 81L48 71', 4.5, 'mark'), line('M147 46L147 61L132 59', 4.5, 'mark')],
  ears: () => [...fromSide('ear'), line('M84 132C74 116 80 94 98 92C114 91 121 104 118 118', 4, 'mark')],
  feet: () => [
    fill('M62 60H100V138C102 148 112 153 128 159C146 165 156 171 156 182Q156 191 147 191H72C59 191 53 182 55 169C57 157 62 151 62 139Z', 'skin'),
    fill('M61.5 143Q82 152 101 143C104 150 114 154 128 159C146 165 156 171 156 182Q156 191 147 191H72C59 191 53 182 55 169C57 157 61 152 61.5 143Z', 'mark'),
    { d: 'M81 0V104', w: 50, tone: 'robe', flat: true },
    line('M146 176V182M136 172V180', 2.5, 'gap'),
    drop(130, 128, 1.2), drop(154, 142), drop(38, 150), drop(118, 104),
  ],
  dust: () => [
    line('M66 90V128', 22, 'skin'), line('M134 90V128', 22, 'skin'),
    ...hand(66, 128, 180, 1, 'skin', 1.12), ...hand(134, 128, 180, -1, 'skin', 1.12),
    { d: 'M66 0V106', w: 42, tone: 'robe', flat: true }, { d: 'M134 0V106', w: 42, tone: 'robe', flat: true },
    fill('M-4 240V206C40 190 160 190 204 206V240Z', 'mark'),
    fill(oval(30, 180, 3), 'mark'), fill(oval(100, 172, 3), 'mark'), fill(oval(170, 180, 3), 'mark'), fill(oval(20, 160, 2), 'mark'), fill(oval(100, 152, 2), 'mark'), fill(oval(180, 160, 2), 'mark'),
  ],
  'dry-face': () => faceOn('face'),
  'dry-hands': () => hands('mark'),
  pour: () => [...faceOn('hair'), drop(100, 26, 1.2), drop(70, 34), drop(130, 34), drop(40, 86), drop(160, 86), drop(38, 128, 1.2), drop(162, 128, 1.2), drop(48, 166), drop(152, 166)],
  body: () => [
    fill(oval(100, 62, 17, 18), 'skin'),
    fill('M100 86H118C132 86 138 96 138 110V146C138 155 126 155 126 146V116H124V190C124 200 103 200 103 190V150H100Z', 'mark'),
    fill('M100 86H82C68 86 62 96 62 110V146C62 155 74 155 74 146V116H76V190C76 200 97 200 97 190V150H100Z', 'skin'),
    drop(160, 86), drop(168, 122, 1.2), drop(156, 164), drop(100, 28, 1.2), drop(40, 86), drop(32, 122, 1.2), drop(44, 164),
  ],
} satisfies Record<string, () => Shape[]>;
export type Picture = Pose | keyof typeof PARTS;
