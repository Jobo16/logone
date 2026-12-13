#!/usr/bin/env node
/**
 * Local-first smoke: extension build + browser sync tests + UI acceptance.
 */
import {execFileSync} from 'node:child_process';
import {access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {ensureWorkbench} from './ensure-ui.mjs';

const root = resolve(import.meta.dirname, '..');
const run = (label, args) => {
  console.log('\n▶', label);
  execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
};

const major = Number(process.versions.node.split('.')[0]);
if (major < 24) {
  console.error('Node.js 24+ required (node:sqlite). Current:', process.version);
  process.exit(1);
}

ensureWorkbench(root);
run('build:extension', [joinScript('build-extension.mjs')]);
run('test:extension', ['--test', 'test/browser-extension.test.js']);
run('test:ui', [joinScript('ui-acceptance.mjs')]);

await access(resolve(root, 'dist/logone-extension/manifest.json'));

console.log(`
本地场景自动化验收通过。

下一步（手工）：
  1. npm run desktop   或   npm start
  2. chrome://extensions → 加载 dist/logone-extension
  3. 打开 AI 网页保存对话 → 扩展里「一键连接 logone 并同步」
  4. 浏览器打开 http://127.0.0.1:47821 → 网页 AI 馆检索

详见 docs/LOCAL.md
`);

function joinScript(name) {
  return resolve(root, 'scripts', name);
}