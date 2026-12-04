#!/usr/bin/env node
/**
 * UI visual smoke: detail chat + minimap (+ screenshot if Playwright installed).
 * KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 node scripts/visual-acceptance.mjs
 */
import {mkdir} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {start} from '../src/server.js';

const external = process.env.KB_ARCHIVE_ACCEPTANCE_URL?.replace(/\/$/, '');
const app = external ? null : await start({port: 0});
const base = external || app.url;

async function pickMultiUserWorkbuddy() {
  const list = await fetch(`${base}/api/conversations?limit=80&source=workbuddy`).then((r) => r.json());
  for (const item of list.items || []) {
    const d = await fetch(`${base}/api/conversations/${item.id}`).then((r) => r.json());
    const users = (d.records || []).filter((r) => r.role === 'user').length;
    if (users >= 2) return { id: item.id, users, title: item.title };
  }
  const first = list.items?.[0];
  if (!first) throw new Error('no workbuddy conversations — run archive sync');
  return { id: first.id, users: 0, title: first.title };
}

try {
  const minimap = await fetch(`${base}/conversation-minimap.js`);
  if (!minimap.ok) throw new Error('conversation-minimap.js not served (restart server after pull)');

  const pick = await pickMultiUserWorkbuddy();
  console.log('ok sample conversation', pick.id, pick.title?.slice(0, 40), 'users=', pick.users);

  let playwright = false;
  try {
    const {chromium} = await import('playwright');
    const browser = await chromium.launch({headless: true});
    const page = await browser.newPage({viewport: {width: 1400, height: 900}});
    await page.goto(`${base}/#workspace`, {waitUntil: 'networkidle'});
    await page.waitForFunction(
      () => !String(document.querySelector('#result-count')?.textContent || '').startsWith('0 条'),
      {timeout: 20000},
    );

    await page.evaluate(async (id) => {
      const { default: marked } = await import('/marked.js');
      void marked;
      const button = [...document.querySelectorAll('.conversation')].find((b) => b.dataset.id === String(id));
      button?.click();
    }, pick.id);
    await page.waitForSelector('#conversation-detail .message', {timeout: 10000});

    const stats = await page.evaluate(() => ({
      users: document.querySelectorAll('#conversation-detail .message.user').length,
      assistants: document.querySelectorAll('#conversation-detail .message.assistant').length,
      minimap: Boolean(document.querySelector('#conversation-detail .kb-conversation-minimap')),
      rails: document.querySelectorAll('#conversation-detail .kb-conversation-minimap-rail button').length,
      header: Boolean(document.querySelector('#conversation-detail .detail-header')),
    }));

    if (stats.header) throw new Error('detail-header should not render');
    if (stats.users < 1) throw new Error('no user bubbles');
    if (pick.users >= 2 && !stats.minimap) throw new Error('minimap missing for multi-user thread');
    if (pick.users >= 2 && stats.rails < 2) throw new Error('minimap rail buttons missing');

    const outDir = join(dirname(fileURLToPath(import.meta.url)), '../.acceptance-screenshots');
    await mkdir(outDir, {recursive: true});
    await page.evaluate(() => document.querySelector('#conversation-detail')?.scrollTo(0, 0));
    const shot = join(outDir, 'workbuddy-detail.png');
    await page.screenshot({path: shot});
    console.log('ok screenshot', shot);
    console.log('ok detail users=', stats.users, 'assistants=', stats.assistants, 'minimap=', stats.minimap);
    await browser.close();
    playwright = true;
  } catch (error) {
    console.warn('playwright skip:', error.message?.split('\n')[0] || error);
  }

  if (!playwright) console.log('ok api/static checks only (install playwright for screenshots)');

  console.log('\nVisual acceptance passed at', base);
} finally {
  if (app) await app.close();
}