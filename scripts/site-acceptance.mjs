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
const readPage = (page) => readFile(join(root, page), 'utf8');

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

// ---------------------------------------------------------------------------
// Content and SEO guards. The checks above only prove a page exists and mentions
// the brand, which is how a 122-word homepage sailed through review once. These
// pin the shape that makes the page indexable, so the next "simplify the site"
// PR fails CI instead of shipping.
// ---------------------------------------------------------------------------

const strip = (html) =>
  html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** Body only: the nav and footer are identical everywhere and pad every count. */
const bodyText = (html) => {
  const start = html.indexOf('<main>');
  const end = html.lastIndexOf('</main>');
  return strip(start >= 0 && end > start ? html.slice(start + 6, end) : html);
};

const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);

// 1 · title and description: long enough to say something, short enough not to be cut.
//    Lower bound is 40 characters, not 80: CJK packs roughly two Latin characters
//    of meaning per glyph, so a 45-character Chinese description fills the same
//    snippet a 90-character English one does.
const titles = new Map();
const descriptions = new Map();
for (const page of pages) {
  const html = await readPage(page);
  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1].trim();
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1].trim();
  // Brand in every title, and a length window wide enough for a 10-character
  // Chinese title but not for a keyword dump that Google truncates at ~60.
  if (!title.includes('logone')) throw new Error(`${page}: title lacks the brand`);
  if (title.length < 10 || title.length > 60) throw new Error(`${page}: title ${title.length} chars, want 10..60`);
  if (desc.length < 40 || desc.length > 165) throw new Error(`${page}: description ${desc.length} chars, want 40..165`);
  if (titles.has(title)) throw new Error(`${page}: duplicate title, also on ${titles.get(title)}`);
  if (descriptions.has(desc)) throw new Error(`${page}: duplicate description, also on ${descriptions.get(desc)}`);
  titles.set(title, page);
  descriptions.set(desc, page);
}
console.log(`ok titles + descriptions (${pages.length} pages, all unique)`);

// 2 · hreflang: every page names zh, en and a default, and every URL resolves to
//    a file in this repo. A typo here is invisible in the browser and expensive in
//    search: Google drops the whole cluster.
const resolve = (url) => {
  const path = url.replace('https://logone.win/', '').replace(/\/$/, '');
  return path === '' ? 'index.html' : path.endsWith('.html') ? path : `${path}/index.html`;
};
const exists = new Set(pages);
for (const page of pages) {
  const html = await readPage(page);
  const links = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
  const byLang = new Map(links.map((m) => [m[1], m[2]]));
  for (const lang of ['zh-Hans', 'en', 'x-default']) {
    if (!byLang.has(lang)) throw new Error(`${page}: hreflang missing ${lang}`);
  }
  for (const [lang, href] of byLang) {
    if (!exists.has(resolve(href))) throw new Error(`${page}: hreflang ${lang} -> ${href} has no page`);
  }
  if (byLang.get('x-default') !== byLang.get('zh-Hans')) {
    throw new Error(`${page}: x-default should match zh-Hans here (site is Chinese-primary)`);
  }
}
console.log(`ok hreflang symmetry (${pages.length} pages, zh/en/x-default, all resolvable)`);

// 3 · the homepage has to stay a homepage: real prose, a table, a FAQ block.
for (const page of ['index.html', 'en/index.html']) {
  const html = await readPage(page);
  const text = bodyText(html);
  if (text.length < 2500) throw new Error(`${page}: body only ${text.length} chars, want >=2500`);
  if (!/<table[\s>]/.test(html)) throw new Error(`${page}: missing comparison table`);
  const faqCount = (html.match(/<details[\s>]/g) || []).length;
  if (faqCount < 8) throw new Error(`${page}: only ${faqCount} FAQ entries, want >=8`);
}
console.log('ok homepage structure (body length, table, FAQ count)');

// 4 · JSON-LD must parse, and the FAQ block must be the same text users see.
//    Structured data that does not match the page is the one thing Google treats
//    as spam rather than as a missed opportunity.
for (const page of ['index.html', 'en/index.html']) {
  const html = await readPage(page);
  const blocks = jsonLd(html);
  if (!blocks.length) throw new Error(`${page}: no JSON-LD`);
  const parsed = blocks.map((raw, i) => {
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error(`${page}: JSON-LD block ${i + 1} does not parse: ${error.message}`);
    }
  });
  const nodes = parsed.flatMap((j) => j['@graph'] || [j]);
  const types = new Set(nodes.map((n) => n['@type']));
  for (const required of ['SoftwareApplication', 'WebSite', 'Organization', 'FAQPage']) {
    if (!types.has(required)) throw new Error(`${page}: JSON-LD missing ${required}`);
  }
  const faq = nodes.find((n) => n['@type'] === 'FAQPage');
  const text = bodyText(html);
  // Only collapse whitespace on the JSON side: the answers contain literal text
  // like `<uuid>`, which a tag stripper would quietly delete.
  const norm = (value) => String(value).replace(/\s+/g, ' ').trim();
  for (const entry of faq.mainEntity || []) {
    const answer = norm(entry.acceptedAnswer?.text || '');
    const question = norm(entry.name || '');
    if (!text.includes(question)) throw new Error(`${page}: FAQ question not visible: ${question}`);
    if (!text.includes(answer)) throw new Error(`${page}: FAQ answer differs from the page: ${question}`);
  }
  console.log(`ok ${page} JSON-LD (${[...types].join(', ')}) with ${faq.mainEntity.length} matching FAQ`);
}

// 5 · sitemap has to cover every page, with a lastmod on each entry.
const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
if (entries.length !== pages.length) {
  throw new Error(`sitemap.xml: ${entries.length} urls for ${pages.length} pages`);
}
for (const entry of entries) {
  const loc = (entry.match(/<loc>([^<]+)<\/loc>/) || [, ''])[1];
  if (!loc) throw new Error('sitemap.xml: entry without <loc>');
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry)) throw new Error(`sitemap.xml: ${loc} has no lastmod`);
  if (!exists.has(resolve(loc))) throw new Error(`sitemap.xml: ${loc} has no page`);
}
console.log(`ok sitemap.xml (${entries.length} urls, all with lastmod)`);

console.log('\nSite acceptance passed');