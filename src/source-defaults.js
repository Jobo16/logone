import {existsSync} from 'node:fs';
import {defaultSourcePath, isForeignPath} from './platform.mjs';

/** Slots shown in settings, in display order. Only the first two scan by default. */
const SOURCE_ORDER = ['workbuddy', 'cursor', 'codex', 'claude-code', 'grok-bot', 'antigravity'];
const ENABLED_BY_DEFAULT = new Set(['workbuddy', 'cursor']);

/**
 * @param {{platform?: string, home?: string, env?: Record<string, string|undefined>, exists?: (path: string) => boolean}} [ctx]
 * @returns {{id: string, path: string, enabled: boolean}[]}
 */
export function defaultSources(ctx = {}) {
  return SOURCE_ORDER.map((id) => ({
    id,
    path: defaultSourcePath(id, ctx),
    enabled: ENABLED_BY_DEFAULT.has(id),
  }));
}

/**
 * @param {{getSetting: Function, setSetting: Function}} store
 * @param {{platform?: string, home?: string, env?: Record<string, string|undefined>, exists?: (path: string) => boolean}} [ctx]
 */
export function ensureDefaultSources(store, ctx = {}) {
  const exists = ctx.exists || existsSync;
  const defaults = defaultSources(ctx);
  const current = store.getSetting('sources', []);
  if (!current.length) {
    store.setSetting('sources', defaults);
    return;
  }
  // A library carried over from another OS still stores paths like
  // `~/Library/Application Support/Grok Bot`. Re-point only those: a path the
  // user chose here but which is offline (unmounted disk) is left alone.
  const merged = current.map((source) => {
    if (!source?.path || exists(source.path) || !isForeignPath(source.path, ctx)) return source;
    const next = defaults.find((candidate) => candidate.id === source.id);
    if (!next?.path || next.path === source.path || !exists(next.path)) return source;
    return {...source, path: next.path, previousPath: source.path};
  });
  const known = new Set(merged.map((source) => source.id));
  for (const fallback of defaults) {
    // Upgrades: register new source slots without auto-scanning user disks.
    if (!known.has(fallback.id)) merged.push({id: fallback.id, path: fallback.path, enabled: false});
  }
  if (JSON.stringify(merged) !== JSON.stringify(current)) store.setSetting('sources', merged);
}
