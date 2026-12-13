#!/usr/bin/env node
/**
 * logone CLI — search/list/show/export without MCP.
 * Uses the same SQLite store as the desktop app.
 */
import {resolve,join} from 'node:path';
import {writeFileSync,statSync} from 'node:fs';
import {userDataDirectory} from '../../src/data-directory.js';
import {Store} from '../../src/store.js';
import {Service} from '../../src/service.js';
import {ENV_DATA_DIR} from '../../src/constants.js';
import {ensureDefaultSources} from '../../src/source-defaults.js';
import {exportConversationToObsidian, runKbEtlApply} from '../../src/export-obsidian.mjs';

function usage() {
  console.log(`Usage: archive <command> [options]

Commands:
  sync              Run adapter sync for all enabled sources
  list [--source S] [--json]
  search <query>    [--limit N] [--json]
  show <id>         [--json] Conversation id from list
  export <id> -o file.md
  export-obsidian <id> --vault PATH  Stage markdown + plan under vault/archive/staging/kb-archive/
                      [--action review|note] [--target vault/rel.md] [--apply-kb-etl] [--dry-run]
  stats             Conversation and message counts
  compact           Merge FTS segments + VACUUM (run after large re-syncs)
  backup            VACUUM INTO a snapshot under <data-dir>/backups/ (default)
                    [--out DIR] write elsewhere
  data-dir          Print library data directory

Env:
  ${ENV_DATA_DIR}   Override data directory (same as desktop)
`);
}

function parseArgs(argv) {
  const out = {flags: {}, positional: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.flags.json = true;
    else if (a === '--source') out.flags.source = argv[++i];
    else if (a === '--limit') out.flags.limit = Number(argv[++i]);
    else if (a === '-o') out.flags.output = argv[++i];
    else if (a === '--vault') out.flags.vault = argv[++i];
    else if (a === '--action') out.flags.action = argv[++i];
    else if (a === '--target') out.flags.target = argv[++i];
    else if (a === '--apply-kb-etl') out.flags.applyKbEtl = true;
    else if (a === '--dry-run') out.flags.dryRun = true;
    else if (a === '--out') out.flags.out = argv[++i];
    else if (a.startsWith('--')) throw new Error(`Unknown flag: ${a}`);
    else out.positional.push(a);
  }
  return out;
}

function openStore() {
  const root = resolve(process.env[ENV_DATA_DIR] || userDataDirectory());
  const store = new Store(root);
  ensureDefaultSources(store);
  return {store, root};
}

async function main() {
  const {positional, flags} = parseArgs(process.argv.slice(2));
  const cmd = positional[0];
  if (!cmd || cmd === 'help' || cmd === '-h') {
    usage();
    return 0;
  }

  const {store} = openStore();
  const service = new Service(store);

  try {
    if (cmd === 'data-dir') {
      console.log(store.root);
      return 0;
    }
    if (cmd === 'sync') {
      const state = await service.sync();
      const out = flags.json ? JSON.stringify(state, null, 2) : `sync ok · changed ${state.changed} · issues ${state.issues.length}`;
      console.log(out);
      return 0;
    }
    if (cmd === 'compact') {
      const before = statSync(join(store.root, 'library.sqlite')).size;
      store.compact();
      const after = statSync(join(store.root, 'library.sqlite')).size;
      console.log(flags.json ? JSON.stringify({before, after}) : `compact · ${(before / 1048576).toFixed(1)}MB → ${(after / 1048576).toFixed(1)}MB`);
      return 0;
    }
    if (cmd === 'backup') {
      const dir = flags.out ? resolve(flags.out) : join(store.root, 'backups');
      const result = store.backup({dir});
      console.log(flags.json ? JSON.stringify(result) : `backup · ${(result.bytes / 1048576).toFixed(1)}MB → ${result.path}`);
      return 0;
    }
    if (cmd === 'stats') {
      const s = store.stats();
      const sources = store.sources();
      const body = {...s, sources};
      console.log(flags.json ? JSON.stringify(body, null, 2) : JSON.stringify(body));
      return 0;
    }
    if (cmd === 'list') {
      const page = store.list({source: flags.source || '', limit: flags.limit || 50});
      console.log(flags.json ? JSON.stringify(page, null, 2) : page.items.map((r) => `${r.id}\t${r.source}\t${r.updated}\t${r.title}`).join('\n'));
      return 0;
    }
    if (cmd === 'search') {
      const q = positional[1];
      if (!q) throw new Error('search requires a query');
      const page = store.list({q, source: flags.source || '', limit: flags.limit || 30});
      console.log(flags.json ? JSON.stringify(page, null, 2) : page.items.map((r) => `${r.id}\t${r.preview}`).join('\n'));
      return 0;
    }
    if (cmd === 'show') {
      const id = Number(positional[1]);
      if (!Number.isFinite(id)) throw new Error('show requires numeric id');
      const c = store.read(id);
      if (!c) throw new Error('conversation not found');
      console.log(flags.json ? JSON.stringify(c, null, 2) : c.records.map((r) => `[${r.role}] ${r.text}`).join('\n\n'));
      return 0;
    }
    if (cmd === 'export') {
      const id = Number(positional[1]);
      if (!Number.isFinite(id)) throw new Error('export requires numeric id');
      if (!flags.output) throw new Error('export requires -o file.md');
      const c = store.read(id);
      if (!c) throw new Error('conversation not found');
      const lines = [`# ${c.meta.title}`, '', `source: ${c.meta.channelId} · ${c.meta.threadId}`, ''];
      for (const r of c.records) {
        lines.push(`## ${r.role}`, '', r.text, '');
      }
      writeFileSync(flags.output, lines.join('\n'), 'utf8');
      console.log(flags.output);
      return 0;
    }
    if (cmd === 'export-obsidian') {
      const id = Number(positional[1]);
      if (!Number.isFinite(id)) throw new Error('export-obsidian requires numeric id');
      if (!flags.vault) throw new Error('export-obsidian requires --vault PATH');
      const c = store.read(id);
      if (!c) throw new Error('conversation not found');
      const action = flags.action || 'review';
      if (action === 'note' && !flags.target) throw new Error('action note requires --target vault/relative/path.md');
      const result = exportConversationToObsidian(c, resolve(flags.vault), {
        archiveId: id,
        action,
        target: flags.target || '',
      });
      const summary = {markdown: result.markdownPath, plans: result.plansPath, action};
      if (flags.applyKbEtl) {
        const applied = runKbEtlApply(result.plansPath, {dryRun: flags.dryRun});
        if (!applied.ok) throw new Error(applied.message || `kb-etl exited ${applied.status}`);
      }
      console.log(flags.json ? JSON.stringify(summary, null, 2) : `${summary.markdown}\n${summary.plans}`);
      return 0;
    }
    throw new Error(`Unknown command: ${cmd}`);
  } finally {
    store.close();
  }
}

main().then(
  (code) => process.exit(code ?? 0),
  (e) => {
    console.error(e.message);
    process.exit(1);
  },
);