import test from 'node:test';
import assert from 'node:assert/strict';
import {projectKeyFromPath, projectLabel, hallForSource, enrichConversationMeta} from '../src/library-shelf.mjs';
import {Store} from '../src/store.js';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('projectKeyFromPath workbuddy rolls session dirs into month', () => {
  const session = '/Users/jobo/.workbuddy/projects/Users-jobo-WorkBuddy-2026-12-03-17-32-12/x.jsonl';
  assert.equal(projectKeyFromPath('workbuddy', session), 'wb-month:2026-12');
  const p = '/Users/jobo/.workbuddy/projects/Users-jobo-projects-tangzhexue/foo/x.jsonl';
  assert.equal(projectKeyFromPath('workbuddy', p), 'Users-jobo-projects-tangzhexue');
  const c = '/Users/jobo/.cursor/projects/Users-jobo-empty-window/agent-transcripts/u/u.jsonl';
  assert.equal(projectKeyFromPath('cursor', c), 'Users-jobo-empty-window');
});

test('projectLabel shortens cursor slug', () => {
  assert.match(projectLabel('cursor', 'Users-jobo-Projects-personal'), /personal/i);
});

test('hallForSource separates web and local', () => {
  assert.equal(hallForSource('workbuddy'), 'local');
  assert.equal(hallForSource('browser-chatgpt'), 'web');
});

test('store libraryTree and project filter', () => {
  const root = mkdtempSync(join(tmpdir(), 'kb-shelf-'));
  const store = new Store(root);
  try {
    const meta = enrichConversationMeta({
      channelId: 'workbuddy',
      threadId: 't1',
      title: 'a',
      sourcePath: '/x/projects/proj-one/a.jsonl',
      createdAt: '2025-01-01T00:00:00.000Z',
      lastActiveAt: '2025-01-02T00:00:00.000Z',
    });
    store.save({
      meta,
      records: [{id: '1', role: 'user', text: 'hello', ts: meta.createdAt}],
    });
    const tree = store.libraryTree();
    assert.ok(tree.total >= 1);
    assert.ok(tree.halls.some((h) => h.id === 'local'));
    const listed = store.list({source: 'workbuddy', project: 'proj-one'});
    assert.equal(listed.total, 1);
    const miss = store.list({source: 'workbuddy', project: 'other'});
    assert.equal(miss.total, 0);
  } finally {
    store.close();
    rmSync(root, {recursive: true, force: true});
  }
});