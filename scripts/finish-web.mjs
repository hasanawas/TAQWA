// Last touches to the web build for GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { WORD } from '../src/components/logo-paths.ts';
import { GUIDES } from '../src/lib/guide.ts';

// public/index.html does not know the address it will be served under. The build does.
const built = fs.readFileSync('dist/index.html', 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(built)?.[1];
if (base === undefined) throw new Error('No script found in dist/index.html');
const owner = (process.env.GITHUB_REPOSITORY ?? 'hasanawas/TAQWA').split('/')[0].toLowerCase();

// Every file whose name holds a mark of its content.
const files = fs.readdirSync('dist', { recursive: true }).map((f) => `${base}/${f.replaceAll('\\', '/')}`).filter((f) => /[-.][0-9a-f]{32}\.\w+$/.test(f)).sort();
const those = (pattern) => files.filter((f) => pattern.test(f));
const letters = those(/\/(Outfit|Figtree)_\w+\./);

// The browser learns at once what it will need, instead of one step after the other: the letters,
// the first pages, and the words of the visitor's language.
const words = Object.fromEntries([['en', []], ['ta', those(/\/(i18n\/ta|HindMadurai_\w+)\./)], ['si', those(/\/(i18n\/si|NotoSansSinhala_\w+)\./)]]);
const early = `${letters.map((f) => `<link rel="preload" href="${f}" as="font" type="font/ttf" crossorigin>`).join('')}
    ${those(/\/web\/(index|_layout|welcome)-/).map((f) => `<link rel="preload" href="${f}" as="script">`).join('')}
    <script>
      (function (words) {
        (navigator.languages || []).some(function (language) {
          var mine = words[language.slice(0, 2).toLowerCase()];
          (mine || []).forEach(function (file) {
            var link = document.createElement('link');
            link.rel = 'preload';
            link.as = /ttf$/.test(file) ? 'font' : 'fetch';
            link.crossOrigin = 'anonymous';
            link.href = file;
            document.head.appendChild(link);
          });
          return mine;
        });
      })(${JSON.stringify(words)});
      if (navigator.serviceWorker) addEventListener('load', function () { navigator.serviceWorker.register('${base}/sw.js').catch(function () {}); });
    </script>`;
const splash = `<div id="splash"><svg viewBox="${WORD.viewBox}" role="img" aria-label="Taqwa"><g transform="${WORD.transform}"><path fill="#faf8f0" d="${WORD.body}"/>${WORD.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${WORD.dotR}" fill="#d6b56d"/>`).join('')}</g></svg></div>`;
const page = built
  .replaceAll('%BASE%', base)
  .replaceAll('%SITE%', `https://${owner}.github.io${base}`)
  .replace('<!-- %EARLY% -->', () => early)
  .replace('<!-- %SPLASH% -->', () => splash);
fs.writeFileSync('dist/index.html', page);

// The service worker opens the website without internet.
const site = { base, page, needed: [...letters, ...those(/\.js$/)], files };
fs.writeFileSync('dist/sw.js', `const SITE = ${JSON.stringify(site)};\n${fs.readFileSync('scripts/service-worker.js', 'utf8')}`);

// GitHub Pages has no rewrite rules, so each screen gets a copy of the page. Other addresses
// are served from 404.html and open just as well, but a link to them shows no picture and title.
const copy = (screen, title) => {
  fs.mkdirSync(path.dirname(`dist/${screen}`), { recursive: true });
  const name = title?.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  fs.writeFileSync(`dist/${screen}.html`, name ? page.replace(/(property="og:title" content=")[^"]*/, (_, tag) => `${tag}${name}`) : page);
};
const screens = fs.readdirSync('src/app', { recursive: true }).filter((f) => f.endsWith('.tsx')).map((f) => f.replaceAll('\\', '/').replace(/^\(tabs\)\//, '').replace(/(^|\/)index\.tsx$/, '.tsx').replace(/\.tsx$/, ''));
for (const screen of screens.filter((s) => s && !/[[+_(]/.test(s))) copy(screen);
for (const guide of GUIDES) copy(`guide/${guide.id}`, guide.title);
for (const chapter of JSON.parse(fs.readFileSync('src/data/duas.json', 'utf8')).chapters) copy(`dua/${chapter.id}`, chapter.title);
copy('404');
fs.writeFileSync('dist/.nojekyll', '');
console.log(`dist is ready for GitHub Pages under ${base || '/'}`);
