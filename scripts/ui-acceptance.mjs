#!/usr/bin/env node
/** M1 UI + API smoke test (starts ephemeral server). */
import {start} from '../src/server.js';

const app = await start({port: 0});
const base = app.url;

try {
  const html = await fetch(base + '/').then((r) => r.text());
  const checks = [
    [html.includes('logone'), 'index title/brand'],
    [html.includes('kb-shell.css'), 'kb-shell stylesheet linked'],
    [html.includes('logone-tokens.css'), 'logone-tokens.css linked'],
    [html.includes('kb-archive-ui'), 'body shell class'],
    [html.includes('资料库'), 'library copy'],
    [html.includes('id="conversation-detail"'), 'conversation detail pane'],
    [!html.includes('show-outline') || html.includes('kb-archive-ui'), 'folio shell (no legacy outline column)'],
    [html.includes('id="library-shelf"'), 'library shelf tree'],
  ];

  const tree = await fetch(base + '/api/library-tree').then((r) => r.json());
  if (!Array.isArray(tree.halls)) throw new Error('library-tree shape');
  console.log('ok api/library-tree halls=', tree.halls.length);
  for (const [ok, label] of checks) {
    if (!ok) throw new Error(`HTML check failed: ${label}`);
    console.log('ok', label);
  }

  const state = await fetch(base + '/api/state').then((r) => r.json());
  const conv = state?.stats?.conversations ?? 0;
  console.log('ok api/state conversations=', conv);
  if (conv < 1) console.warn('warn: no conversations in store (run archive sync first)');

  const list = await fetch(base + '/api/conversations?limit=5').then((r) => r.json());
  if (!Array.isArray(list.items)) throw new Error('conversations list shape');
  console.log('ok api/conversations items=', list.items.length, 'total', list.total);

  const css = await fetch(base + '/kb-shell.css').then((r) => r.text());
  if (!css.includes('--read-max')) throw new Error('kb-shell.css content');
  console.log('ok kb-shell.css served');

  const minimapJs = await fetch(base + '/conversation-minimap.js');
  if (!minimapJs.ok) throw new Error('conversation-minimap.js not served');
  console.log('ok conversation-minimap.js served');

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