// Last touches to the web build for GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { GUIDES } from '../src/lib/guide.ts';

// public/index.html does not know the address it will be served under. The build does.
const built = fs.readFileSync('dist/index.html', 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(built)?.[1];
if (base === undefined) throw new Error('No script found in dist/index.html');
const owner = (process.env.GITHUB_REPOSITORY ?? 'hasanawas/TAQWA').split('/')[0].toLowerCase();
const page = built.replaceAll('%BASE%', base).replaceAll('%SITE%', `https://${owner}.github.io${base}`);
fs.writeFileSync('dist/index.html', page);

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
