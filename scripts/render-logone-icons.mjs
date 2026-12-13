#!/usr/bin/env node
/**
 * Rasterize public/assets/logone.svg → app icon, macOS .icns, extension PNGs, favicon.
 * macOS only (qlmanage + sips + iconutil).
 */
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, rmSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = join(root, 'public/assets/logone.svg');
const cache = join(root, '.cache');
const master = join(cache, 'logone-master.png');
const iconset = join(cache, 'logone.iconset');

mkdirSync(cache, {recursive: true});
execFileSync('qlmanage', ['-t', '-s', '1024', '-o', cache, svg], {stdio: 'inherit'});
copyFileSync(join(cache, 'logone.svg.png'), master);
rmSync(join(cache, 'logone.svg.png'), {force: true});

const png = (out, size) => {
  mkdirSync(dirname(out), {recursive: true});
  execFileSync('sips', ['-z', String(size), String(size), master, '--out', out], {stdio: 'ignore'});
};

const targets = [
  ['public/assets/app-icon.png', 512],
  ['public/assets/app-icon-256.png', 256],
  ['public/assets/app-icon-64.png', 64],
  ...[16, 32, 48, 64, 128, 256].map((n) => [`extension/icons/icon${n}.png`, n]),
];
for (const [rel, size] of targets) png(join(root, rel), size);

// Favicons come from the simplified 16px geometry, not the three-line app icon.
const faviconSvg = join(root, 'public/assets/logone-favicon.svg');
execFileSync('qlmanage', ['-t', '-s', '512', '-o', cache, faviconSvg], {stdio: 'inherit'});
const faviconMaster = join(cache, 'logone-favicon-master.png');
copyFileSync(join(cache, 'logone-favicon.svg.png'), faviconMaster);
rmSync(join(cache, 'logone-favicon.svg.png'), {force: true});
for (const [rel, size] of [['public/assets/favicon.png', 32], ['public/assets/favicon-16.png', 16]]) {
  execFileSync('sips', ['-z', String(size), String(size), faviconMaster, '--out', join(root, rel)], {stdio: 'ignore'});
}

// macOS .app icon: build/scripts/mac-bundle.mjs copies this into Contents/Resources/App.icns
rmSync(iconset, {recursive: true, force: true});
mkdirSync(iconset, {recursive: true});
for (const [name, size] of [
  ['icon_16x16.png', 16],
  ['icon_16x16@2x.png', 32],
  ['icon_32x32.png', 32],
  ['icon_32x32@2x.png', 64],
  ['icon_128x128.png', 128],
  ['icon_128x128@2x.png', 256],
  ['icon_256x256.png', 256],
  ['icon_256x256@2x.png', 512],
  ['icon_512x512.png', 512],
  ['icon_512x512@2x.png', 1024],
]) {
  execFileSync('sips', ['-z', String(size), String(size), master, '--out', join(iconset, name)], {stdio: 'ignore'});
}
execFileSync('iconutil', ['-c', 'icns', iconset, '-o', join(root, 'public/assets/logone.icns')], {stdio: 'inherit'});

// macOS menu bar: template image (alpha only, system tints it). 18pt + @2x.
const traySvg = join(root, 'public/assets/logone-tray.svg');
execFileSync('qlmanage', ['-t', '-s', '36', '-o', cache, traySvg], {stdio: 'inherit'});
const trayAt2x = join(root, 'public/assets/trayTemplate@2x.png');
copyFileSync(join(cache, 'logone-tray.svg.png'), trayAt2x);
rmSync(join(cache, 'logone-tray.svg.png'), {force: true});
execFileSync('sips', ['-z', '18', '18', trayAt2x, '--out', join(root, 'public/assets/trayTemplate.png')], {stdio: 'ignore'});

console.log('logone icons written:', targets.length, 'png + logone.icns + tray');
