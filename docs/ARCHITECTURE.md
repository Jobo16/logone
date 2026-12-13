# 技术架构

本地 **AI 会话资料库**（Electron + Node 24）。基于 [MemoCat](https://github.com/qiwihui/MemoCat)（MIT）改造。产品与决策见 [PRODUCT.md](./PRODUCT.md)、[DECISIONS.md](./DECISIONS.md)。

## 原则

1. **采集不依赖 LLM** — 适配器只读磁盘或扩展推送。
2. **SQLite + FTS5** 为检索真源；可选 Markdown 导出。
3. **Agent 合约** — `archive` CLI；embedding 非首批必选项。
4. **Obsidian 升格** — [kb-etl](../../kb-etl)；本仓 `export-obsidian` 仅 staging。

## 目录结构

```text
src/
  adapters.js          发现 + 解析各来源 jsonl
  library-shelf.mjs    馆/项目键、projectLabel
  store.js             SQLite、FTS、libraryTree、list 筛选
  service.js           同步编排
  server.js            HTTP API + 静态 UI
  desktop.cjs          Electron 壳
  export-obsidian.mjs  → vault staging
apps/cli/archive.mjs   CLI
extension/             Chromium MV3
apps/workbench/        工作台 UI（React + Tailwind 4 + shadcn/ui，构建到 public/ui）
packages/export-obsidian/  导出说明
docs/                  产品与架构文档
```

## 运行时

| 命令 | 作用 |
|------|------|
| `npm start` | 先 `build:ui`，再 `server.js` → `http://127.0.0.1:47821` |
| `npm run desktop` | Electron 加载同一 URL `/?desktop=1` |
| `npm run archive` | 同库 CLI |

环境：

- `KB_ARCHIVE_PORT` — 默认 `47821`
- `KB_ARCHIVE_DATA_DIR` — 覆盖 `~/.kb-archive/...` 用户目录

## 数据模型

**目录**：`~/.kb-archive/<user-id>/`  

**库文件**：`library.sqlite`

| 表/对象 | 用途 |
|---------|------|
| `conversations` | 会话：`source`, `thread`, `title`, `updated`, `body` JSON, `text`, `shelf_project` |
| `search` (FTS5) | `title`, `text` trigram |
| `settings` | 来源配置、扩展配对、互通客户端 |
| `ingestion_events` | 同步增量统计 |
| `deliveries` / `contexts` | MCP 召回审计 |

`body` 内 `meta` 含 `channelId`, `threadId`, `sourcePath`, `projectKey`, `projectLabel`, `hall` 等。

**迁移**：`memo.sqlite` → `library.sqlite`；`shelfProjectVersion` 设置触发 `shelf_project` 回填。

## HTTP API（工作台相关）

| 路径 | 说明 |
|------|------|
| `GET /api/state` | 统计、来源、同步状态 |
| `GET /api/library-tree` | 馆 / 来源 / 项目计数树 |
| `GET /api/conversations` | `q`, `source`, `hall`, `project`, `offset` |
| `GET /api/conversations/:id` | 完整 `body` |
| `POST /api/sync` | 全量同步 |
| `GET/POST /api/sources/...` | 管道配置 |

## 适配器状态

| id | 状态 |
|----|------|
| `workbuddy` | 内置，默认开 |
| `cursor` | 内置，默认开 |
| `codex`, `claude-code`, `grok-bot`, `antigravity` | MemoCat 继承 |
| `browser-*` | 扩展 |

管道详情：[DATA-PIPELINE.md](./DATA-PIPELINE.md)。

## UI 架构

工作台源码在 `apps/workbench/`，`npm start` 先构建到 `public/ui`，再由 `server.js` 提供。桌面壳加载同一地址。

- 左侧导航：资料库、记忆召回、数据管道、统计、设置
- 资料库：资料架、会话列表、阅读区（`.detail` 必须纵向排列）、右侧提问提纲
- 颜色与字体：`docs/DESIGN.md`（黑白灰、系统字体）。旧的墨绿方案和 `public/kb-shell.css` 已不用

见 [UI-REFERENCES.md](./UI-REFERENCES.md)。

## 测试

```bash
npm run test:ui
node --test test/workbuddy-adapter.test.js test/cursor-adapter.test.js test/library-shelf.test.js test/export-obsidian.test.js
```

## 第三方与参考

[NOTICE.md](../NOTICE.md)