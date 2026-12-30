// Copies the static web app (index.html + assets) into the Capacitor webDir
// (www/) so it gets bundled into the Android app. Keeps the root files
// intact for the GitHub Pages deployment.
import { cp, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const webDir = join(root, 'www');

const assets = [
  'index.html',
  'sheetjs.min.js',
  'manifest.webmanifest',
  'sw.js',
  'icon-192.png',
  'icon-512.png',
];

if (existsSync(webDir)) {
  await rm(webDir, { recursive: true, force: true });
}
await mkdir(webDir, { recursive: true });

for (const asset of assets) {
  const from = join(root, asset);
  if (!existsSync(from)) {
    throw new Error(`Missing web asset: ${asset}`);
  }
  await cp(from, join(webDir, asset), { recursive: true });
  console.log(`copied ${asset}`);
}

console.log('web assets synced to www/');
