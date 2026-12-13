import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildPlist, LABEL} from '../scripts/service.mjs';

const sample = () => buildPlist({
  node: '/opt/node/bin/node',
  script: '/Users/jobo/projects/personal/kb-archive/src/server.js',
  cwd: '/Users/jobo/projects/personal/kb-archive',
  log: '/Users/jobo/Library/Logs/logone',
});

test('plist launches node with the server script from the repo root', () => {
  const xml = sample();
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.ok(xml.includes(`<string>${LABEL}</string>`));
  assert.ok(xml.includes('<string>/opt/node/bin/node</string>'));
  assert.ok(xml.includes('<string>/Users/jobo/projects/personal/kb-archive/src/server.js</string>'));
  assert.ok(xml.includes('<key>WorkingDirectory</key>'));
  assert.ok(xml.includes('<key>RunAtLoad</key>\n  <true/>'));
  assert.ok(xml.includes('<key>StandardErrorPath</key>'));
});

test('keepalive restarts after a crash but not after a clean stop', () => {
  const xml = sample();
  assert.ok(xml.includes('<key>KeepAlive</key>'));
  assert.ok(xml.includes('<key>SuccessfulExit</key>\n    <false/>'));
  assert.ok(!xml.includes('<key>KeepAlive</key>\n  <true/>'));
});

test('port is only written when explicitly given', () => {
  assert.ok(!sample().includes('KB_ARCHIVE_PORT'));
  const withPort = buildPlist({port: 47822});
  assert.ok(withPort.includes('<key>KB_ARCHIVE_PORT</key>\n    <string>47822</string>'));
});

test('paths are XML-escaped', () => {
  const xml = buildPlist({node: '/tmp/a&b/node', cwd: '/tmp/<repo>'});
  assert.ok(xml.includes('/tmp/a&amp;b/node'));
  assert.ok(!xml.includes('/tmp/a&b/node'));
  assert.ok(xml.includes('/tmp/&lt;repo&gt;'));
});

test('generated plist passes plutil when the platform has it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'logone-plist-'));
  const file = join(dir, 'agent.plist');
  try {
    writeFileSync(file, buildPlist({port: 47821}));
    try {
      execFileSync('/usr/bin/plutil', ['-lint', file], {stdio: 'pipe'});
    } catch (error) {
      if (error.code === 'ENOENT') return; // Linux CI has no plutil
      throw error;
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
