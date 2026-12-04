#!/usr/bin/env node
/**
 * Build docs/site/releases/latest.json from dist/ artifacts + SHA256SUMS.txt.
 * Used by Release CI and mirror:releases for logone.win (domestic-friendly CDN).
 */
import {readFile, writeFile, copyFile, access} from 'node:fs/promises';
import {resolve, join, basename} from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const outDir = resolve(root, 'docs/site/releases');

const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const version = process.env.LOGONE_VERSION || pkg.version;
const tag = process.env.LOGONE_TAG || (version.startsWith('v') ? version : `v${version}`);
const baseUrl = (process.env.LOGONE_RELEASES_BASE_URL || 'https://logone.win/releases').replace(/\/$/, '');
const publishedAt = process.env.LOGONE_PUBLISHED_AT || new Date().toISOString();

const dmgName = `logone-${version}-macOS-${process.env.LOGONE_MAC_ARCH || 'arm64'}.dmg`;
const extName = `logone-${version}-extension.zip`;
const dmgPath = join(dist, dmgName);
const extSrc = join(dist, 'logone-extension.zip');
const extPath = join(dist, extName);

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(dmgPath))) {
  console.error(`Missing DMG: ${dmgPath}`);
  process.exit(1);
}
if (!(await exists(extSrc))) {
  console.error(`Missing extension zip: ${extSrc}`);
  process.exit(1);
}
if (extSrc !== extPath) await copyFile(extSrc, extPath);

const sumsText = await readFile(join(dist, 'SHA256SUMS.txt'), 'utf8').catch(async () => {
  const {execFileSync} = await import('node:child_process');
  const out = execFileSync('shasum', ['-a', '256', dmgPath, extPath], {encoding: 'utf8'});
  await writeFile(join(dist, 'SHA256SUMS.txt'), out);
  return out;
});

const hashes = new Map();
for (const line of sumsText.split('\n')) {
  const m = line.trim().match(/^([a-f0-9]{64})\s+(.+)$/i);
  if (!m) continue;
  hashes.set(basename(m[2].trim()), m[1].toLowerCase());
}

const dmgHash = hashes.get(dmgName) || hashes.get(basename(dmgPath));
const extHash = hashes.get(extName) || hashes.get('logone-extension.zip');
if (!dmgHash || !extHash) {
  console.error('Could not parse SHA256 for dmg/extension from SHA256SUMS.txt');
  process.exit(1);
}

const manifest = {
  schema: 1,
  product: 'logone',
  version,
  tag,
  publishedAt,
  changelogUrl: `https://github.com/Jobo16/logone/releases/tag/${tag}`,
  updateFeed: `${baseUrl}/latest.json`,
  assets: {
    macos_arm64_dmg: {
      file: dmgName,
      url: `${baseUrl}/${dmgName}`,
      sha256: dmgHash,
      contentType: 'application/x-apple-diskimage',
    },
    browser_extension_zip: {
      file: extName,
      url: `${baseUrl}/${extName}`,
      sha256: extHash,
      contentType: 'application/zip',
    },
  },
  mirror: {
    primary: baseUrl,
    github_releases: `https://github.com/Jobo16/logone/releases/tag/${tag}`,
    github_latest: 'https://github.com/Jobo16/logone/releases/latest',
  },
};

await writeFile(join(outDir, 'latest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Wrote ${join(outDir, 'latest.json')} for ${version}`);