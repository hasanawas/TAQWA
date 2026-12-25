// Last touches to the web build for GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';

// public/index.html does not know the address it will be served under. The build does.
const page = fs.readFileSync('dist/index.html', 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(page)?.[1];
if (base === undefined) throw new Error('No script found in dist/index.html');
fs.writeFileSync('dist/index.html', page.replaceAll('%BASE%', base));

// GitHub Pages has no rewrite rules, so each screen gets a copy of the page. Screens with
// a changing address, such as one dua, are served from 404.html and open just as well.
for (const file of fs.readdirSync('src/app', { recursive: true })) {
  const screen = file.replaceAll('\\', '/').replace(/^\(tabs\)\//, '').replace(/(^|\/)index\.tsx$/, '.tsx').replace(/\.tsx$/, '');
  if (!file.endsWith('.tsx') || !screen || /[[+_(]/.test(screen)) continue;
  fs.mkdirSync(path.dirname(`dist/${screen}`), { recursive: true });
  fs.copyFileSync('dist/index.html', `dist/${screen}.html`);
}
fs.copyFileSync('dist/index.html', 'dist/404.html');
fs.writeFileSync('dist/.nojekyll', '');
console.log(`dist is ready for GitHub Pages under ${base || '/'}`);
