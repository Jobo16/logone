#!/usr/bin/env node
/** M1 UI + API smoke test (starts ephemeral server). */
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {start} from '../src/server.js';
import {ensureWorkbench} from './ensure-ui.mjs';

ensureWorkbench(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

const app = await start({port: 0});
const base = app.url;

try {
  const html = await fetch(base + '/').then((r) => r.text());
  const script = html.match(/src="(\/static\/[^"]+\.js)"/);
  const style = html.match(/href="(\/static\/[^"]+\.css)"/);
  const checks = [
    [html.includes('logone'), 'index title/brand'],
    [Boolean(script), 'vite script bundle'],
    [Boolean(style), 'vite stylesheet'],
    [html.includes('<div id="root">'), 'react root'],
  ];

  const tree = await fetch(base + '/api/library-tree').then((r) => r.json());
  if (!Array.isArray(tree.halls)) throw new Error('library-tree shape');
  console.log('ok api/library-tree halls=', tree.halls.length);
  for (const [ok, label] of checks) {
    if (!ok) throw new Error(`HTML check failed: ${label}`);
    console.log('ok', label);
  }

  const css = await fetch(base + style[1]).then((r) => r.text());
  if (!css.includes('oklch(0.205 0 0)') && !css.includes('oklch(20.5% 0 0)')) throw new Error('monochrome primary token missing');
  if (!css.includes('flex-direction:column') && !css.includes('flex-direction: column')) throw new Error('reader column flex missing');
  console.log('ok workbench css tokens');

  const bundle = await fetch(base + script[1]);
  if (!bundle.ok) throw new Error('script bundle not served');
  console.log('ok script bundle');

  const state = await fetch(base + '/api/state').then((r) => r.json());
  const conv = state?.stats?.conversations ?? 0;
  console.log('ok api/state conversations=', conv);
  if (conv < 1) console.warn('warn: no conversations in store (run archive sync first)');

  const list = await fetch(base + '/api/conversations?limit=5').then((r) => r.json());
  if (!Array.isArray(list.items)) throw new Error('conversations list shape');
  console.log('ok api/conversations items=', list.items.length, 'total', list.total);

  if (list.items.length) {
    const detail = await fetch(base + '/api/conversations/' + list.items[0].id).then((r) => r.json());
    const users = (detail.records || []).filter((r) => r.role === 'user').length;
    const assistants = (detail.records || []).filter((r) => r.role === 'assistant').length;
    console.log('ok conversation detail sample users=', users, 'assistants=', assistants);
  }

  if (list.items.length) {
    const sample = list.items[0];
    const upd = sample.updated;
    if (upd && !Number.isNaN(new Date(Number(upd) || upd).valueOf())) {
      console.log('ok conversation updated field parseable', sample.updated?.toString?.().slice(0, 24));
    } else if (conv >= 1) {
      throw new Error('conversation updated field not parseable — run archive sync after WorkBuddy date fix');
    }
  }

  console.log('\nUI acceptance passed at', base);
} finally {
  await app.close();
}
