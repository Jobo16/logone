#!/usr/bin/env node
/**
 * Mirror release binaries + latest.json to logone.win (Seoul).
 * Requires deploy/logone_deploy_ed25519 (or LOGONE_DEPLOY_KEY_FILE) and gh for remote download.
 */
import {mkdir, rm, copyFile, access, readFile} from 'node:fs/promises';
import {resolve, join, basename} from 'node:path';
import {execFileSync} from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const tag = process.argv.find(a => /^v\d/.test(a)) || process.env.LOGONE_TAG;
const localOnly = process.argv.includes('--local');

if (!localOnly && !tag) {
  console.error('Usage: node scripts/mirror-release-assets.mjs v0.5.0');
  console.error('   or: npm run mirror:releases -- --local');
  process.exit(1);
}

const stage = join(root, 'dist', 'mirror-stage');
if (!localOnly) {
  await rm(stage, {recursive: true, force: true});
  await mkdir(stage, {recursive: true});
  execFileSync(
    'gh',
    ['release', 'download', tag, '--repo', 'Jobo16/logone', '--dir', stage],
    {stdio: 'inherit'},
  );
  const {readdir} = await import('node:fs/promises');
  for (const f of await readdir(stage)) {
    await copyFile(join(stage, f), join(root, 'dist', f));
  }
  process.env.LOGONE_TAG = tag;
}

execFileSync(process.execPath, [join(root, 'scripts/publish-releases-manifest.mjs')], {
  stdio: 'inherit',
  cwd: root,
});

const manifestPath = join(root, 'docs/site/releases/latest.json');
const latest = JSON.parse(await readFile(manifestPath, 'utf8'));
const upload = [
  manifestPath,
  join(root, 'dist', latest.assets.macos_arm64_dmg.file),
  join(root, 'dist', latest.assets.browser_extension_zip.file),
  join(root, 'dist', 'SHA256SUMS.txt'),
];

for (const f of upload) {
  try {
    await access(f);
  } catch {
    console.error(`Missing upload file: ${f}`);
    process.exit(1);
  }
}

const key = process.env.LOGONE_DEPLOY_KEY_FILE || join(root, 'deploy/logone_deploy_ed25519');
const remote = 'logone-deploy@119.28.238.248:/srv/sites/logone/releases/';
execFileSync(
  'rsync',
  [
    '-az',
    '--chmod=D755,F644',
    '-e',
    `ssh -i ${key} -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes`,
    ...upload,
    remote,
  ],
  {stdio: 'inherit'},
);

console.log(`Mirrored logone ${latest.version} -> ${remote}`);
console.log('DMG:', latest.assets.macos_arm64_dmg.url);
console.log('Feed:', latest.updateFeed);