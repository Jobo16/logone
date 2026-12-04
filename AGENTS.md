# logone — agent notes

## What this repo is

Local-first **AI conversation library** (MemoCat fork). **Ingest + FTS + UI + `archive` CLI** here; **Obsidian curation** in `~/Projects/personal/kb-etl`.

Human docs: [docs/README.md](docs/README.md) · [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/DATA-PIPELINE.md](docs/DATA-PIPELINE.md)

## Run

```bash
npm start          # http://127.0.0.1:47821 (same UI as desktop)
npm run desktop
npm run archive -- sync
npm run archive -- search "query" --json
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian
```

Data: `~/.kb-archive/<uuid>/library.sqlite` · `npm run archive -- data-dir`  
Port: `KB_ARCHIVE_PORT` (default 47821)

## Code map

| Path | Role |
|------|------|
| `src/adapters.js` | `discover()` + parsers |
| `src/library-shelf.mjs` | Hall / `projectKey` / labels |
| `src/store.js` | SQLite, FTS, `libraryTree()`, `shelf_project` |
| `src/export-obsidian.mjs` | Vault staging + plans JSONL |
| `src/server.js` | HTTP + `/api/library-tree` |
| `apps/cli/archive.mjs` | Agent CLI |

## Adding an adapter

1. `LOCAL_SOURCES` in `adapters.js`
2. `discover()` + `sourceParser` branch
3. `source-defaults.js` (+ `ensureDefaultSources` merge for existing users)
4. `server.js` `/api/sources/<id>` regex
5. `public/app.js` `names` / `canonicalOrder` if needed
6. Test under `test/`

## UI library scope

- Tree: `GET /api/library-tree`
- List filter: `hall`, `source`, `project` query params
- Do not use horizontal flex on `.detail` (header + turns must stack vertically)

## Reuse policy

- Web AI: MemoCat **extension**, do not rewrite DOM adapters
- Obsidian: **kb-etl** only; desktop exports staging via `export-obsidian`