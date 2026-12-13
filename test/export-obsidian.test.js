import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync} from 'node:fs';
import {join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {conversationToMarkdown, exportConversationToObsidian} from '../src/export-obsidian.mjs';

test('conversationToMarkdown includes frontmatter and turns', () => {
  const md = conversationToMarkdown({
    meta: {
      title: '测试',
      channelId: 'workbuddy',
      threadId: 'abc',
      lastActiveAt: '2025-12-01T12:00:00.000Z',
      sourcePath: '/tmp/x.jsonl',
    },
    records: [{role: 'user', text: 'hi'}, {role: 'assistant', text: 'ok'}],
  }, {archiveId: 7});
  assert.match(md, /^---\n/);
  assert.match(md, /thread_id: abc/);
  assert.match(md, /## 提问/);
  assert.match(md, /## 助手/);
});

test('exportConversationToObsidian writes staging files', () => {
  const vault = mkdtempSync(join(tmpdir(), 'vault-'));
  const conversation = {
    meta: {
      title: 'Export me',
      channelId: 'cursor',
      threadId: 't1',
      lastActiveAt: '2025-12-04T00:00:00.000Z',
      sourcePath: '/x.jsonl',
    },
    records: [{role: 'user', text: 'q'}],
  };
  const {markdownPath, plansPath} = exportConversationToObsidian(conversation, vault, {archiveId: 3});
  // Windows joins with `\`; compare on a normalized path, not a POSIX literal.
  assert.ok(markdownPath.split(sep).join('/').includes('archive/staging/kb-archive/cursor/t1.md'));
  const planLine = readFileSync(plansPath, 'utf8').trim();
  const plan = JSON.parse(planLine);
  assert.equal(plan.action, 'review');
  assert.equal(plan.source, 'cursor');
  assert.equal(plan.session_id, 't1');
});