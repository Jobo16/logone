#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const root = join(import.meta.dirname, '../docs/site');
const pages = [
  'index.html',
  'download.html',
  'support.html',
  'privacy.html',
  'guides/deepseek-backup.html',
  'guides/chatgpt-export-local.html',
  'en/index.html',
  'en/download.html',
  'en/support.html',
  'en/privacy.html',
  'en/guides/deepseek-backup.html',
  'en/guides/chatgpt-export-local.html',
];
const staticSeo = ['robots.txt', 'sitemap.xml', 'llms.txt'];

for (const page of pages) {
  const html = await readFile(join(root, page), 'utf8');
  if (!html.includes('logone')) throw new Error(`${page}: missing logone brand`);
  if (html.includes('MemoCat')) throw new Error(`${page}: MemoCat残留`);
  if (html.includes('3792')) throw new Error(`${page}: 旧端口 3792`);
  if (html.includes('memocat.qiwihui')) throw new Error(`${page}: 旧域名`);
  console.log('ok', page);
}

const css = await readFile(join(root, 'assets/site.css'), 'utf8');
if (!css.includes('#1a1a1a')) throw new Error('site.css: monochrome accent missing');
if (css.includes('#157a68')) throw new Error('site.css: old green accent');
console.log('ok site.css monochrome');

const svg = await readFile(join(root, 'assets/logone.svg'), 'utf8');
if (!svg.includes('157a68')) throw new Error('logone.svg missing brand color');
console.log('ok assets/logone.svg');

for (const f of staticSeo) {
  const text = await readFile(join(root, f), 'utf8');
  if (!text.includes('logone.win')) throw new Error(`${f}: missing logone.win`);
  console.log('ok', f);
}

const index = await readFile(join(root, 'index.html'), 'utf8');
if (!index.includes('application/ld+json')) throw new Error('index: missing JSON-LD');
if (!index.includes('hreflang="x-default"')) throw new Error('index: missing x-default hreflang');
if (!index.includes('id="guides"')) throw new Error('index: missing guides section');
if (!index.includes('github.com/Jobo16/logone')) throw new Error('index: missing public repo URL');
console.log('ok index JSON-LD + guides + repo');

const llms = await readFile(join(root, 'llms.txt'), 'utf8');
if (!llms.includes('https://logone.win/guides/')) throw new Error('llms.txt: missing guide URLs');
if (!llms.includes('releases/latest.json')) throw new Error('llms.txt: missing release manifest');
console.log('ok llms.txt');

const manifest = JSON.parse(await readFile(join(root, 'releases/latest.json'), 'utf8'));
if (manifest.schema !== 1 || !manifest.assets?.macos_arm64_dmg?.url?.includes('logone.win/releases')) {
  throw new Error('releases/latest.json: invalid mirror manifest');
}
const download = await readFile(join(root, 'download.html'), 'utf8');
if (!download.includes('logone.win/releases')) throw new Error('download.html: missing primary mirror');
console.log('ok releases/latest.json + download mirror');

console.log('\nSite acceptance passed');