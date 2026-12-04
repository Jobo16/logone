import {appendFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

const STAGING_ROOT = 'archive/staging/kb-archive';

export function isoDate(iso) {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

export function conversationToMarkdown(conversation, {archiveId} = {}) {
  const {meta, records} = conversation;
  const lines = [
    '---',
    `title: ${JSON.stringify(meta.title || '未命名会话')}`,
    `date: ${isoDate(meta.lastActiveAt || meta.createdAt)}`,
    `source: ${meta.channelId}`,
    `thread_id: ${meta.threadId}`,
    `kb_archive_id: ${archiveId ?? ''}`,
    `source_path: ${meta.sourcePath || ''}`,
    'tags:',
    '  - kb-archive/export',
    '---',
    '',
    `# ${meta.title || '未命名会话'}`,
    '',
  ];
  for (const r of records || []) {
    const heading = r.role === 'user' ? '## 提问' : '## 助手';
    lines.push(heading, '', r.text || '', '');
  }
  return lines.join('\n');
}

export function stagingPaths(vaultRoot, channelId, threadId) {
  const dir = join(vaultRoot, STAGING_ROOT, channelId);
  const md = join(dir, `${threadId}.md`);
  const plans = join(vaultRoot, STAGING_ROOT, 'export-plans.jsonl');
  return {dir, md, plans};
}

export function buildExportPlan(conversation, {archiveId, action = 'review', target = '', reason = ''}) {
  const {meta} = conversation;
  const date = isoDate(meta.lastActiveAt || meta.createdAt);
  const body_md = conversationToMarkdown(conversation, {archiveId});
  return {
    session_id: meta.threadId,
    title: meta.title || '未命名会话',
    date,
    source: meta.channelId,
    action,
    target,
    reason: reason || `kb-archive export id=${archiveId}`,
    body_md,
    frontmatter: {
      title: meta.title,
      date,
      source: meta.channelId,
      thread_id: meta.threadId,
      kb_archive_id: archiveId,
    },
    triage_source: 'kb-archive',
    auto: false,
  };
}

export function exportConversationToObsidian(conversation, vaultRoot, options = {}) {
  const archiveId = options.archiveId;
  const {meta} = conversation;
  const {dir, md, plans} = stagingPaths(vaultRoot, meta.channelId, meta.threadId);
  mkdirSync(dir, {recursive: true});
  const markdown = conversationToMarkdown(conversation, {archiveId});
  writeFileSync(md, markdown, 'utf8');
  const plan = buildExportPlan(conversation, {
    archiveId,
    action: options.action || 'review',
    target: options.target || '',
    reason: options.reason,
  });
  appendFileSync(plans, `${JSON.stringify(plan)}\n`, 'utf8');
  return {markdownPath: md, plansPath: plans, plan};
}

export function runKbEtlApply(planFile, {dryRun = false} = {}) {
  const args = ['apply', planFile];
  if (dryRun) args.push('--dry-run');
  const result = spawnSync('kb-etl', args, {stdio: 'inherit'});
  if (result.error?.code === 'ENOENT') {
    return {ok: false, message: 'kb-etl not found in PATH (pip install -e ~/Projects/personal/kb-etl)'};
  }
  return {ok: result.status === 0, status: result.status ?? 1};
}