#!/usr/bin/env node
/**
 * Lightweight guardrails before refactors (TS, new adapters, store publish).
 */
import {readFile,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';

const root = resolve(import.meta.dirname, '..');
const errors = [];

const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
for (const script of ['build:extension', 'build:dmg', 'build:mas', 'test:local']) {
  if (!pkg.scripts[script]) errors.push(`package.json missing script: ${script}`);
}

async function walk(dir, acc = []) {
  for (const name of await readdir(dir, {withFileTypes: true})) {
    if (name.name === 'node_modules' || name.name === 'dist' || name.name === '.git') continue;
    const path = join(dir, name.name);
    if (name.isDirectory()) await walk(path, acc);
    else if (/\.(js|mjs|cjs|html|json)$/.test(name.name)) acc.push(path);
  }
  return acc;
}

const portScanRoots = ['src', 'extension', 'public', 'apps'];
const allScanRoots = [...portScanRoots, 'scripts'];
const forbid3792 = [];
for (const rel of portScanRoots) {
  for (const file of await walk(join(root, rel))) {
    const text = await readFile(file, 'utf8');
    if (text.includes('3792')) forbid3792.push(file.slice(root.length + 1));
  }
}
for (const rel of allScanRoots) {
  for (const file of await walk(join(root, rel))) {
    const text = await readFile(file, 'utf8');
    if (/\bdist\/memocat-extension\b/.test(text)) {
      errors.push(`${file.slice(root.length + 1)}: obsolete extension dist folder name memocat-extension`);
    }
  }
}
if (forbid3792.length) {
  errors.push(`legacy port 3792 in product paths: ${forbid3792.join(', ')}`);
}

const extManifest = JSON.parse(await readFile(join(root, 'extension/manifest.json'), 'utf8'));
if (!extManifest.name.includes('logone')) errors.push('extension/manifest.json name missing logone');

if (errors.length) {
  console.error('Tech debt audit failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log('Tech debt audit passed');