import {homedir} from 'node:os';
import {LOCAL_SOURCES} from './adapters.js';

const BROWSER_PREFIX = 'browser-';
const trimSlash = (p) => p.replace(/\\/g, '/').replace(/\/+$/, '');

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

/**
 * Codex rollout filenames are `rollout-<ISO date>-<uuid>`: unique per session,
 * useless as a shelf bucket. Fold them into a month unless the log records a cwd.
 */
function codexMonthKey(file) {
  const m = /^rollout-(\d{4})-(\d{2})/.exec(file);
  return m ? `codex-month:${m[1]}-${m[2]}` : '';
}

/**
 * `/Users/<user>/projects/x` → `cwd:projects/x`. Real slashes, not a dash slug:
 * directory names contain hyphens, so slugging would turn `kb-archive` into `kb/archive`.
 *
 * Windows logs record `C:\Users\<user>\projects\x`. The `/Users|/home` heuristic
 * alone would keep the whole absolute path as a shelf name, so strip the drive
 * first and prefer trimming the real home directory.
 */
function cwdShelfKey(cwd, home = homedir()) {
  if (!cwd || typeof cwd !== 'string') return '';
  const path = trimSlash(cwd);
  if (!path) return '';
  const homePath = trimSlash(home);
  if (homePath && path.toLowerCase() !== homePath.toLowerCase() && path.toLowerCase().startsWith(homePath.toLowerCase() + '/')) {
    return `cwd:${path.slice(homePath.length + 1)}`;
  }
  const parts = path.split('/').filter(Boolean);
  const segments = /^[A-Za-z]:$/.test(parts[0] || '') ? parts.slice(1) : parts;
  const underHome = segments.length >= 2 && ['Users', 'home'].includes(segments[0]);
  const relative = underHome ? segments.slice(2) : segments;
  return relative.length ? `cwd:${relative.join('/')}` : '';
}

/** L2 架：从 sourcePath / cwd 推导稳定 project 键 */
export function projectKeyFromPath(source, sourcePath, cwd = '') {
  if (!sourcePath || typeof sourcePath !== 'string') return '';
  const normalized = sourcePath.replace(/\\/g, '/');
  if (source === 'workbuddy') {
    const m = normalized.match(/\/projects\/([^/]+)\//);
    if (!m) return '';
    // Date-named session dirs are one-off spaces, not projects: roll them into a month.
    const month = m[1].match(/^Users-[^-]+-WorkBuddy-(\d{4})-(\d{2})/);
    if (month) return `wb-month:${month[1]}-${month[2]}`;
    return cwdShelfKey(cwd) || m[1];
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
    const fromCwd = cwdShelfKey(cwd);
    if (fromCwd) return fromCwd;
    const file = (normalized.split('/').pop() || '').replace(/\.jsonl$/, '');
    return codexMonthKey(file) || file.slice(0, 48) || 'codex';
  }
  if (isBrowserChannel(source)) return source.slice(BROWSER_PREFIX.length);
  if (source === 'grok-bot' || source === 'antigravity') {
    const parts = normalized.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 2] || parts[parts.length - 1] : '';
  }
  return '';
}

/** 侧栏展示名 */
function monthLabel(key) {
  const [, ym] = key.split(':');
  const [y, m] = ym?.split('-') || [];
  return y && m ? `${y}年${Number(m)}月` : '';
}

export function projectLabel(source, key) {
  if (!key) return '未分组';
  if (source === 'workbuddy' && key.startsWith('wb-month:')) return monthLabel(key) || key;
  if (source === 'codex' && key.startsWith('codex-month:')) return monthLabel(key) || key;
  if (key.startsWith('cwd:')) return key.slice(4);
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
  const key = projectKeyFromPath(source, meta.sourcePath || '', meta.cwd || '');
  meta.projectKey = key;
  meta.projectLabel = projectLabel(source, key);
  meta.hall = hallForSource(source);
  return meta;
}