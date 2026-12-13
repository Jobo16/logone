# logone — agent notes

## What this repo is

Local-first **AI conversation library** (MemoCat fork). **Ingest + FTS + UI + `archive` CLI** here; **Obsidian curation** in `~/Projects/personal/kb-etl`.

Human docs: [docs/README.md](docs/README.md) · [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/DATA-PIPELINE.md](docs/DATA-PIPELINE.md)

## Run

```bash
npm start          # builds apps/workbench, then http://127.0.0.1:47821
start-logone.cmd   # Windows: install + build + serve + open browser
npm run desktop
npm run archive -- sync
npm run archive -- search "query" --json
npm run archive -- compact        # merge FTS segments + VACUUM after big syncs
npm run archive -- backup         # VACUUM INTO <data-dir>/backups/ (works while serving)
npm run service:install           # keepalive: macOS LaunchAgent / Windows scheduled task
npm run service:status            # JSON: installed / loaded / pid / answering
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian
```

Data: `~/.kb-archive/<uuid>/library.sqlite` · `npm run archive -- data-dir`  
Port: `KB_ARCHIVE_PORT` (default 47821)  
Platforms: macOS (desktop shell) + Windows (browser). OS-specific paths live in `src/platform.mjs` — never branch on `process.platform` elsewhere; Windows support note in `docs/WINDOWS.md`.

## Code map

| Path | Role |
|------|------|
| `src/platform.mjs` | per-OS paths, absolute-path rules, source candidates |
| `src/adapters.js` | `discover()` + parsers |
| `src/library-shelf.mjs` | Hall / `projectKey` / labels |
| `src/store.js` | SQLite, FTS, `libraryTree()`, `shelf_project` |
| `src/export-obsidian.mjs` | Vault staging + plans JSONL |
| `src/server.js` | HTTP + `/api/library-tree`; serves `public/ui` |
| `apps/workbench/` | React workbench (Tailwind 4 + shadcn/ui). Tokens: `docs/DESIGN.md` |
| `apps/cli/archive.mjs` | Agent CLI |

## Adding an adapter

Follow **[docs/ADAPTER-CONTRACT.md](docs/ADAPTER-CONTRACT.md)** (types in `src/adapters.typedef.js`, `// @ts-check` on `adapters.js`).

```bash
npm run test:adapters
npm run check:adapters   # optional TypeScript checkJs
```

## UI library scope

- Tree: `GET /api/library-tree`
- List filter: `hall`, `source`, `project` query params
- Do not use horizontal flex on `.detail` (header + turns must stack vertically)

## Reuse policy

- Web AI: MemoCat **extension**, do not rewrite DOM adapters
- Obsidian: **kb-etl** only; desktop exports staging via `export-obsidian`