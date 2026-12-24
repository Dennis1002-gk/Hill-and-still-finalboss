const { cpSync, mkdirSync } = require('node:fs');
const { dirname, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const output = resolve(root, 'dist');
const publicPaths = [
  'index.html',
  'research-study.html',
  'style.css',
  'app.js',
  'playback.js',
  'assets',
  'ai/discovery-ui.js',
  'ai/discovery-v24.js',
  'ai/recommender.js',
  'data/listening-catalog.js',
  'data/playback-links.js',
  'data/product-feedback-config.js',
  'data/sounds.js',
  'research/pilot-intake-core.js',
  'research/pilot-live-ui.js'
];

for (const path of publicPaths) {
  const destination = resolve(output, path);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(resolve(root, path), destination, { recursive: true });
}
