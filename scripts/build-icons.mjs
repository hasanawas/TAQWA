// Copies the icons the app uses out of Phosphor Icons (MIT, github.com/phosphor-icons/core)
// into src/components/icon-paths.ts. Add a name to the list and run: node scripts/build-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, '.data-src/node_modules/@phosphor-icons/core/assets');
const regular = `arrow-counter-clockwise arrow-down arrow-left arrow-right arrow-up bed bell bell-ringing bell-slash balloon book-open book-open-text bookmark-simple bowl-food
brain broom calendar-blank calendar-dots caret-down caret-left caret-right caret-up chat-text check chart-bar clock cloud-moon cloud-rain coins compass copy device-mobile
dots-three dots-three-circle download-simple drop eraser export eye eye-slash fast-forward first-aid airplane-tilt flag fork-knife gear-six globe hand-coins hand-heart
hand-waving hash headphones heart hourglass-medium house-line image infinity info lightbulb link-simple list-checks lock-simple magnifying-glass map-pin minus moon
moon-stars mosque navigation-arrow note-pencil paint-brush palette pause pencil-simple play plus question repeat rewind rows seal-check share-network shield-check
skip-back skip-forward sliders-horizontal speaker-high speaker-slash squares-four star-and-crescent steps sun sun-dim sun-horizon target text-aa timer
translate trash users-three vibrate warning-circle x`.split(/\s+/);
const fill = ['play', 'pause', 'skip-back', 'skip-forward', 'balloon', 'rewind', 'fast-forward', 'bell', 'book-open-text', 'bookmark-simple', 'compass', 'dots-three-circle', 'heart', 'check-circle', 'moon', 'sun', 'calendar-dots', 'list-checks', 'navigation-arrow', 'calendar-blank', 'moon-stars', 'steps', 'book-open', 'star-and-crescent', 'brain', 'chat-text', 'hand-coins', 'airplane-tilt'];
const read = (weight, file) => [...fs.readFileSync(path.join(src, weight, file + '.svg'), 'utf8').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('');
const lines = [
  ...regular.map((n) => `  '${n}': '${read('regular', n)}',`),
  ...fill.map((n) => `  '${n}-fill': '${read('fill', n + '-fill')}',`),
];
fs.writeFileSync(
  path.join(root, 'src/components/icon-paths.ts'),
  `// Made by scripts/build-icons.mjs. Phosphor Icons, copyright (c) 2023 Phosphor Icons, MIT License.\nexport const ICONS = {\n${lines.join('\n')}\n} as const;\n`,
);
console.log(lines.length, 'icons');
