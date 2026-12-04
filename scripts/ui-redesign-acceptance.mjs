#!/usr/bin/env node
/** Validates logone UI redesign assets (Phase A–C). */
import {readFile} from 'node:fs/promises';
import {start} from '../src/server.js';

const root = new URL('..', import.meta.url);
const read = (rel) => readFile(new URL(rel, root), 'utf8');

const app = await start({port: 0});
const base = app.url;

try {
  const html = await fetch(base + '/').then((r) => r.text());
  const shell = await read('public/kb-shell.css');
  const appJs = await read('public/app.js');
  const bridge = await read('public/browser-bridge.js');

  const checks = [
    [html.includes('logone-tokens.css'), 'logone-tokens.css linked'],
    [html.includes('Plus+Jakarta+Sans'), 'brand webfont'],
    [html.includes('settings-inset-list'), 'settings inset list'],
    [html.includes('选一卷开始读'), 'empty state copy'],
    [shell.includes('.source-mark'), 'source mark styles'],
    [shell.includes('.evidence-card'), 'evidence card accent border'],
    [shell.includes('prefers-reduced-motion'), 'minimap reduced motion'],
    [shell.includes('--font-brand'), 'brand font token in shell'],
    [appJs.includes('function sourceMark'), 'sourceMark() in app.js'],
    [appJs.includes('evidence-card'), 'evidence-card class'],
    [bridge.includes('browser-bridge-steps'), 'extension 3-step list'],
  ];

  const tokens = await fetch(base + '/logone-tokens.css').then((r) => r.ok);
  if (!tokens) throw new Error('logone-tokens.css not served');
  console.log('ok logone-tokens.css served');

  for (const [ok, label] of checks) {
    if (!ok) throw new Error(`check failed: ${label}`);
    console.log('ok', label);
  }

  console.log('\nUI redesign acceptance passed at', base);
} finally {
  await app.close();
}