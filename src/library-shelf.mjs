import {LOCAL_SOURCES} from './adapters.js';

const BROWSER_PREFIX = 'browser-';

export function isBrowserChannel(source) {
  return typeof source === 'string' && source.startsWith(BROWSER_PREFIX);
}

/** L1 馆：本机 Agent / 网页 AI */
export function hallForSource(source) {
  if (!source) return 'all';
  if (isBrowserChannel(source)) return 'web';
  if (LOCAL_SOURCES.includes(source) || source === 'demo') return 'local';
  return 'local';
}

export const HALL_LABELS = {all: '全部资料', local: '本机 Agent', web: '网页 AI'};

function workbuddyShelfKey(projectDir) {
  if (!projectDir) return '';
  const month = projectDir.match(/^Users-jobo-WorkBuddy-(\d{4})-(\d{2})/);
  if (month) return `wb-month:${month[1]}-${month[2]}`;
  return projectDir;
}

/** L2 架：从 sourcePath 推导稳定 project 键 */
export function projectKeyFromPath(source, sourcePath) {
  if (!sourcePath || typeof sourcePath !== 'string') return '';
  const normalized = sourcePath.replace(/\\/g, '/');
  if (source === 'workbuddy') {
    const m = normalized.match(/\/projects\/([^/]+)\//);
    return m ? workbuddyShelfKey(m[1]) : '';
  }
  if (source === 'cursor') {
    const m = normalized.match(/\/projects\/([^/]+)\//);
    return m ? m[1] : '';
  }
  if (source === 'claude-code') {
    const m = normalized.match(/\/projects\/([^/]+)\//);
    if (m) return m[1];
    const base = normalized.split('/').filter(Boolean);
    return base.length >= 2 ? base.slice(-2, -1)[0] : '';
  }
  if (source === 'codex') {
    const file = normalized.split('/').pop() || '';
    return file.replace(/\.jsonl$/, '').slice(0, 48) || 'codex';
  }
  if (isBrowserChannel(source)) return source.slice(BROWSER_PREFIX.length);
  if (source === 'grok-bot' || source === 'antigravity') {
    const parts = normalized.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 2] || parts[parts.length - 1] : '';
  }
  return '';
}

/** 侧栏展示名 */
export function projectLabel(source, key) {
  if (!key) return '未分组';
  if (source === 'workbuddy' && key.startsWith('wb-month:')) {
    const [, ym] = key.split(':');
    const [y, m] = ym?.split('-') || [];
    if (y && m) return `${y}年${Number(m)}月`;
  }
  if (isBrowserChannel(source)) return key;
  if (source === 'workbuddy' || source === 'cursor' || source === 'claude-code') {
    return key
      .replace(/^Users-[^-]+-/, '')
      .replace(/-([a-f0-9]{8})$/, '')
      .replace(/-/g, '/');
  }
  return key;
}

export function enrichConversationMeta(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const source = meta.channelId || '';
  const key = projectKeyFromPath(source, meta.sourcePath || '');
  meta.projectKey = key;
  meta.projectLabel = projectLabel(source, key);
  meta.hall = hallForSource(source);
  return meta;
}