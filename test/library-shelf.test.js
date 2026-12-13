import test from 'node:test';
import assert from 'node:assert/strict';
import {projectKeyFromPath, projectLabel, hallForSource, enrichConversationMeta} from '../src/library-shelf.mjs';
import {parseSource} from '../src/adapters.js';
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

const CODEX_ROLLOUT = '/Users/jobo/.codex/sessions/2026/11/19/rollout-2026-11-19T17-24-37-01a1f31f-4e92.jsonl';

test('codex shelves by recorded cwd instead of the rollout filename', () => {
  const key = projectKeyFromPath('codex', CODEX_ROLLOUT, '/Users/jobo/projects/personal/kb-archive/');
  assert.equal(key, 'cwd:projects/personal/kb-archive');
  assert.equal(projectLabel('codex', key), 'projects/personal/kb-archive');
});

test('codex without a project cwd folds rollout sessions into a month bucket', () => {
  assert.equal(projectKeyFromPath('codex', CODEX_ROLLOUT), 'codex-month:2026-11');
  assert.equal(projectLabel('codex', 'codex-month:2026-11'), '2026年11月');
  // home dir or root is not a project
  assert.equal(projectKeyFromPath('codex', CODEX_ROLLOUT, '/Users/jobo'), 'codex-month:2026-11');
  assert.equal(projectKeyFromPath('codex', CODEX_ROLLOUT, '/'), 'codex-month:2026-11');
});

test('codex parser keeps cwd for the shelf', () => {
  const raw = [
    {type: 'session_meta', payload: {id: 'c1', cwd: '/Users/jobo/projects/x'}},
    {type: 'response_item', payload: {type: 'message', role: 'user', content: [{type: 'input_text', text: 'hi'}]}},
  ].map(JSON.stringify).join('\n');
  const c = parseSource(raw, 'codex', CODEX_ROLLOUT);
  assert.equal(c.meta.cwd, '/Users/jobo/projects/x');
  assert.equal(enrichConversationMeta(c.meta).projectKey, 'cwd:projects/x');
});

test('workbuddy keeps hyphenated project names by preferring cwd', () => {
  const p = '/Users/jobo/.workbuddy/projects/Users-jobo-projects-personal-kb-archive/s/x.jsonl';
  assert.equal(projectKeyFromPath('workbuddy', p, '/Users/jobo/projects/personal/kb-archive'), 'cwd:projects/personal/kb-archive');
  assert.equal(projectLabel('workbuddy', 'cwd:projects/personal/kb-archive'), 'projects/personal/kb-archive');
  // no cwd: fall back to the dash slug so old rows still group
  assert.equal(projectKeyFromPath('workbuddy', p), 'Users-jobo-projects-personal-kb-archive');
});

test('hallForSource separates web and local', () => {
  assert.equal(hallForSource('workbuddy'), 'local');
  assert.equal(hallForSource('browser-chatgpt'), 'web');
});

test('codex sessions sharing a cwd collapse into one shelf project', () => {
  const root = mkdtempSync(join(tmpdir(), 'kb-shelf-codex-'));
  const store = new Store(root);
  try {
    for (const [i, file] of ['a', 'b', 'c'].entries()) {
      store.save({
        meta: enrichConversationMeta({
          channelId: 'codex',
          threadId: `t${i}`,
          title: `s${i}`,
          sourcePath: `/Users/jobo/.codex/sessions/rollout-2026-11-${String(i + 1).padStart(2, '0')}T10-00-00-uuid-${file}.jsonl`,
          cwd: '/Users/jobo/projects/personal/kb-archive',
          createdAt: '2026-11-01T00:00:00.000Z',
          lastActiveAt: '2026-11-02T00:00:00.000Z',
        }),
        records: [{id: '1', role: 'user', text: 'hello', ts: '2026-11-01T00:00:00.000Z'}],
      });
    }
    const codex = store.libraryTree().halls.flatMap((h) => h.sources).find((s) => s.id === 'codex');
    assert.equal(codex.count, 3);
    assert.deepEqual(codex.projects.map((p) => p.key), ['cwd:projects/personal/kb-archive']);
    assert.equal(codex.projects[0].label, 'projects/personal/kb-archive');
    assert.equal(codex.projects[0].count, 3);
  } finally {
    store.close();
    rmSync(root, {recursive: true, force: true});
  }
});

test('store adopts incremental auto-vacuum', () => {
  const root = mkdtempSync(join(tmpdir(), 'kb-vacuum-'));
  const store = new Store(root);
  try {
    assert.equal(store.db.prepare('PRAGMA auto_vacuum').get().auto_vacuum, 2);
    assert.equal(store.getSetting('autoVacuumVersion', 0), 1);
  } finally {
    store.close();
    rmSync(root, {recursive: true, force: true});
  }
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