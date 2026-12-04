import {join} from 'node:path';
import {homedir} from 'node:os';

export function defaultSources() {
  return [
    {id: 'workbuddy', path: join(homedir(), '.workbuddy'), enabled: true},
    {id: 'cursor', path: join(homedir(), '.cursor'), enabled: true},
    {id: 'codex', path: join(homedir(), '.codex'), enabled: false},
    {id: 'claude-code', path: join(homedir(), '.claude/projects'), enabled: false},
    {id: 'grok-bot', path: join(homedir(), 'Library/Application Support/Grok Bot'), enabled: false},
    {id: 'antigravity', path: join(homedir(), '.gemini/antigravity'), enabled: false},
  ];
}

export function ensureDefaultSources(store) {
  const defaults = defaultSources().map(({id, path, enabled}) => ({id, path, enabled: Boolean(enabled)}));
  const current = store.getSetting('sources', []);
  if (!current.length) {
    store.setSetting('sources', defaults);
    return;
  }
  const known = new Set(current.map((s) => s.id));
  const merged = [...current];
  let changed = false;
  for (const d of defaults) {
    if (!known.has(d.id)) {
      // Upgrades: register new source slots without auto-scanning user disks.
      merged.push({id: d.id, path: d.path, enabled: false});
      changed = true;
    }
  }
  if (changed) store.setSetting('sources', merged);
}