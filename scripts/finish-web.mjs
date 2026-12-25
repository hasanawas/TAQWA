// GitHub Pages has no rewrite rules. Serving the app from 404.html too lets a link
// to any screen open that screen.
import fs from 'node:fs';

fs.copyFileSync('dist/index.html', 'dist/404.html');
fs.writeFileSync('dist/.nojekyll', '');
console.log('dist is ready for GitHub Pages');
