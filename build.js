const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

const EXCLUDED_FILES = new Set([
  'build.js',
  'server.js',
  'package.json',
  'package-lock.json',
  'metadata.json',
  'vercel.json',
  'bun.lock'
]);

const ALLOWED_EXTENSIONS = new Set([
  '.html',
  '.css',
  '.js',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.ico',
  '.mp3',
  '.json'
]);

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

let copiedCount = 0;
for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const name = entry.name;
  if (name.startsWith('.') || EXCLUDED_FILES.has(name)) continue;

  const ext = path.extname(name).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) continue;

  fs.copyFileSync(path.join(ROOT, name), path.join(DIST, name));
  copiedCount++;
}

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  throw new Error('Build failed: index.html missing in dist/');
}

console.log(`ORXcoin static build ready (${copiedCount} files copied to dist/)`);
