// Last touches to the web build for GitHub Pages.
import fs from 'node:fs';

// public/index.html does not know the address it will be served under. The build does.
const page = fs.readFileSync('dist/index.html', 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(page)?.[1];
if (base === undefined) throw new Error('No script found in dist/index.html');
fs.writeFileSync('dist/index.html', page.replaceAll('%BASE%', base));

// GitHub Pages has no rewrite rules. Serving the app from 404.html too lets a link
// to any screen open that screen.
fs.copyFileSync('dist/index.html', 'dist/404.html');
fs.writeFileSync('dist/.nojekyll', '');
console.log(`dist is ready for GitHub Pages under ${base || '/'}`);
