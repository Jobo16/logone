import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {discover, parseSource, enrichWorkbuddyMeta} from '../src/adapters.js';

test('workbuddy discover finds jsonl under projects', async () => {
  const root = join(homedir(), '.workbuddy');
  const files = await discover(root, 'workbuddy');
  assert.ok(Array.isArray(files));
  for (const f of files) assert.match(f, /\.jsonl$/);
});

test('workbuddy parser reads message lines', () => {
  const raw = [
    JSON.stringify({type: 'message', role: 'user', id: 'u1', content: [{type: 'text', text: '你好'}]}),
    JSON.stringify({type: 'message', role: 'assistant', id: 'a1', content: [{type: 'output_text', text: '你好呀'}]}),
  ].join('\n');
  const c = parseSource(raw, 'workbuddy', '/tmp/abc-123.jsonl', '测试标题');
  assert.equal(c.meta.channelId, 'workbuddy');
  assert.equal(c.meta.threadId, 'abc-123');
  assert.equal(c.records.length, 2);
});

test('workbuddy parser extracts user_query from system-reminder payload', () => {
  const raw = JSON.stringify({
    type: 'message',
    role: 'user',
    id: 'u1',
    content: [{
      type: 'text',
      text: '<system-reminder data-role="user-context">noise</system-reminder><user_query>败者食尘是什么东西</user_query>',
    }],
  });
  const c = parseSource(raw, 'workbuddy', '/tmp/wb.jsonl', 't');
  assert.equal(c.records.length, 1);
  assert.equal(c.records[0].text, '败者食尘是什么东西');
});

test('workbuddy parser drops injected handoff-only user messages', () => {
  const raw = [
    JSON.stringify({
      type: 'message',
      role: 'user',
      id: 'inj',
      content: [{type: 'text', text: '<conversation_history_summary>\nSummary\n</conversation_history_summary>'}],
    }),
    JSON.stringify({type: 'message', role: 'user', id: 'u1', content: [{type: 'text', text: '微信群能否接机器人？'}]}),
    JSON.stringify({type: 'message', role: 'assistant', id: 'a1', content: [{type: 'output_text', text: '尚无官方通道。'}]}),
  ].join('\n');
  const c = parseSource(raw, 'workbuddy', '/tmp/handoff.jsonl', 't');
  assert.equal(c.records.length, 2);
  assert.equal(c.records[0].text, '微信群能否接机器人？');
});

test('workbuddy parser reads message timestamps', () => {
  const ts = 1796187770106;
  const raw = JSON.stringify({
    type: 'message',
    role: 'user',
    timestamp: ts,
    content: [{type: 'text', text: 'hi'}],
  });
  const c = parseSource(raw, 'workbuddy', '/tmp/sess.jsonl', 't');
  assert.equal(c.records[0].ts, new Date(ts).toISOString());
});

test('enrichWorkbuddyMeta fills session dates', () => {
  const c = {
    meta: {channelId: 'workbuddy', threadId: 'sess', createdAt: '', lastActiveAt: ''},
    records: [{role: 'user', text: 'x', ts: ''}],
  };
  const times = new Map([['sess', {created: 1796187770106, updated: 1796187780000}]]);
  enrichWorkbuddyMeta(c, times);
  assert.ok(c.meta.lastActiveAt.includes('T'));
  assert.ok(c.records[0].ts);
});