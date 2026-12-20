import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

// Production Pages serves only the holding page and the separate patch-note reader.
const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'build');
const read = path => readFileSync(join(root, path));
const holding = read('holding/index.html');
const files = new Map([
  ['index.html', holding],
  ['404.html', holding],
  ['_headers', '/\n  Cache-Control: no-store\n  X-Robots-Tag: noindex, nofollow\n'],
  ['_redirects', read('static/_redirects').toString().trimEnd() + '\n/docs / 302\n/docs/* / 302\n'],
]);
for (const asset of ['_routes.json', 'docs-theme.css', 'site-theme.js', 'patch-notes.css', 'img/logo.svg', 'img/patch-landscape.svg']) {
  files.set(asset, read('static/' + asset));
}

// Refuse a mixed output tree without deleting an existing local site.
mkdirSync(output, {recursive: true});
for (const entry of readdirSync(output, {recursive: true, withFileTypes: true})) {
  const file = relative(output, join(entry.parentPath ?? entry.path, entry.name)).split(sep).join('/');
  if (entry.isDirectory() ? file === 'img' : entry.isFile() && files.has(file)) continue;
  throw new Error('Unexpected build contents. Use a clean build directory for public output.');
}
for (const [name, data] of files) {
  const path = join(output, name);
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, data);
}
