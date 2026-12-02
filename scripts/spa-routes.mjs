// GitHub Pages only serves real files. Without this, opening or refreshing
// /exhibit/... would hit GitHub's 404 (logged as a console error) before our
// 404.html fallback loads the app. Here we copy the built index.html into a
// folder for every known route, so each one returns a normal 200 page.
import { copyFileSync, mkdirSync } from 'node:fs';
import { EXHIBITS } from '../src/data/exhibits.js';

const routes = ['certificate', 'hall-of-fame', ...EXHIBITS.map((e) => `exhibit/${e.slug}`)];

for (const route of routes) {
  mkdirSync(`dist/${route}`, { recursive: true });
  copyFileSync('dist/index.html', `dist/${route}/index.html`);
}
copyFileSync('dist/index.html', 'dist/404.html'); // any other URL still loads the app
console.log(`Created ${routes.length} route pages + 404.html`);
