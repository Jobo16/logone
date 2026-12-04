import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {tmpdir} from 'node:os';
import {writeFileSync, mkdirSync} from 'node:fs';
import {discover, parseSource, enrichCursorMeta} from '../src/adapters.js';

test('cursor discover finds agent-transcripts jsonl', async () => {
  const root = join(homedir(), '.cursor');
  const files = await discover(root, 'cursor');
  assert.ok(Array.isArray(files));
  for (const f of files) assert.match(f, /agent-transcripts\/[^/]+\/[^/]+\.jsonl$/);
});

test('cursor parser keeps user text after leading system-reminder', () => {
  const raw = JSON.stringify({
    role: 'user',
    message: {
      content: [{
        type: 'text',
        text: '<system-reminder>ctx</system-reminder>\n<user_query>先查考点</user_query>',
      }],
    },
  });
  const path = join(tmpdir(), 'proj/agent-transcripts/u2/u2.jsonl');
  mkdirSync(join(tmpdir(), 'proj/agent-transcripts/u2'), {recursive: true});
  writeFileSync(path, raw, 'utf8');
  const c = parseSource(raw, 'cursor', path, '');
  assert.equal(c.records.length, 1);
  assert.equal(c.records[0].text, '先查考点');
});

test('cursor parser reads role/message blocks', () => {
  const raw = [
    JSON.stringify({
      role: 'user',
      message: {content: [{type: 'text', text: '<user_query>你好</user_query>'}]},
    }),
    JSON.stringify({
      role: 'assistant',
      message: {content: [{type: 'text', text: '你好呀'}]},
    }),
    JSON.stringify({type: 'turn_ended', status: 'success'}),
  ].join('\n');
  const path = join(tmpdir(), 'proj/agent-transcripts/u1/u1.jsonl');
  mkdirSync(join(tmpdir(), 'proj/agent-transcripts/u1'), {recursive: true});
  writeFileSync(path, raw, 'utf8');
  const c = parseSource(raw, 'cursor', path, '');
  assert.equal(c.meta.channelId, 'cursor');
  assert.equal(c.meta.threadId, 'u1');
  assert.equal(c.records.length, 2);
  assert.equal(c.records[0].text, '你好');
});

test('enrichCursorMeta sets timestamps from file mtime', () => {
  const path = join(tmpdir(), 'cursor-enrich.jsonl');
  writeFileSync(path, '{}', 'utf8');
  const c = {
    meta: {channelId: 'cursor', threadId: 'x', createdAt: '', lastActiveAt: ''},
    records: [{role: 'user', text: 'a', ts: ''}],
  };
  enrichCursorMeta(c, path);
  assert.ok(c.meta.lastActiveAt.includes('T'));
  assert.ok(c.records[0].ts);
});