#!/usr/bin/env node
/** Rasterize public/assets/logone.svg → app + extension PNGs (macOS qlmanage + sips). */
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = join(root, 'public/assets/logone.svg');
const tmp = join(root, '.cache/logone-raster.png');

mkdirSync(dirname(tmp), {recursive: true});
execFileSync('qlmanage', ['-t', '-s', '512', '-o', dirname(tmp), svg], {stdio: 'inherit'});
const raster = join(dirname(tmp), 'logone.svg.png');
copyFileSync(raster, tmp);

const targets = [
  ['public/assets/app-icon-256.png', 256],
  ['public/assets/app-icon-64.png', 64],
  ['public/assets/app-icon.png', 512],
  ...[16, 32, 48, 64, 128, 256].map((n) => [`extension/icons/icon${n}.png`, n]),
];

for (const [rel, size] of targets) {
  const out = join(root, rel);
  mkdirSync(dirname(out), {recursive: true});
  execFileSync('sips', ['-z', String(size), String(size), tmp, '--out', out], {stdio: 'ignore'});
}
console.log('logone icons written:', targets.length, 'files');