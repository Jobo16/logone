#!/usr/bin/env node
/** Validates the monochrome React workbench (docs/DESIGN.md). */
import {readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {start} from '../src/server.js';
import {ensureWorkbench} from './ensure-ui.mjs';

const root = new URL('..', import.meta.url);
const read = (rel) => readFile(new URL(rel, root), 'utf8');
ensureWorkbench(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

const app = await start({port: 0});
const base = app.url;

try {
  const html = await fetch(base + '/').then((r) => r.text());
  const css = await read('apps/workbench/src/index.css');
  const pipeline = await read('apps/workbench/src/pages/pipeline.tsx');
  const workspace = await read('apps/workbench/src/pages/workspace.tsx');
  const design = await read('docs/DESIGN.md');

  const checks = [
    [html.includes('logone'), 'served title'],
    [html.includes('/static/'), 'built asset'],
    [css.includes('--primary: oklch(0.205 0 0)'), 'light primary near-black'],
    [css.includes('--primary: oklch(0.922 0 0)'), 'dark primary near-white'],
    [css.includes('--sidebar-primary: oklch(0.922 0 0)'), 'dark sidebar primary stays gray'],
    [!css.includes('#157a68'), 'no legacy brand green'],
    [!css.includes('#0D9488') && !css.includes('#EA580C'), 'no MASTER teal or orange'],
    [css.includes('flex-direction: column'), 'reader stacks vertically'],
    [pipeline.includes('browser-bridge-steps'), 'extension steps'],
    [workspace.includes('id="library-shelf"'), 'shelf'],
    [workspace.includes('id="conversation-detail"'), 'reader'],
    [workspace.includes('question-outline'), 'question outline'],
    [design.includes('oklch(0.205 0 0)'), 'design doc tokens'],
  ];

  for (const [ok, label] of checks) {
    if (!ok) throw new Error(`check failed: ${label}`);
    console.log('ok', label);
  }

  console.log('\nUI redesign acceptance passed at', base);
} finally {
  await app.close();
}
