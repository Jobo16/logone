# 数据管道

「数据管道」页与同步逻辑所覆盖的 **入站** 来源，以及 **出站** 到 Obsidian 的路径。

## 总览

```text
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ 本机目录      │  │ 浏览器扩展    │  │ （未来）      │
│ adapters     │  │ MV3 → POST   │  │ Inbox 状态   │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                 │
       └────────────┬────┴────────────────┘
                    ▼
            library.sqlite (FTS5)
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
   工作台 UI    archive CLI   MCP 召回（可选）
                    │
                    ▼ export-obsidian
            vault/.../staging/kb-archive/
                    │
                    ▼ kb-etl apply（可选）
              Obsidian 正式笔记
```

## 本机来源（`src/adapters.js`）

新增来源步骤见 **[ADAPTER-CONTRACT.md](./ADAPTER-CONTRACT.md)**。

在 **设置 → 数据管道** 中可开关路径、立即同步、定时同步。**定时同步默认关闭**（`DEFAULT_SCHEDULE.enabled = false`，见 ADR-014）：采集会扫用户磁盘，是否持续跑由用户决定；关闭时手动同步不受影响。

| id | 默认路径 | 默认开启 | 说明 |
|----|----------|----------|------|
| `workbuddy` | `~/.workbuddy` | 是 | `projects/*/*.jsonl` + `workbuddy.db` 标题/时间 |
| `cursor` | `~/.cursor` | 是 | `projects/**/agent-transcripts/*/*.jsonl` |
| `codex` | `~/.codex` | 否 | MemoCat：`rollout-*.jsonl` |
| `claude-code` | `~/.claude/projects` | 否 | MemoCat |
| `grok-bot` | `~/Library/Application Support/Grok Bot` | 否 | macOS 路径 |
| `antigravity` | `~/.gemini/antigravity` | 否 | MemoCat |

同步入口：`POST /api/sync`、桌面「马上更新」、`archive sync`。

**展示与入库清洗**：`visibleConversationText()` 会去掉 `<environment_context>`、`<cb_summary>`、`<conversation_history_summary>` 等续聊注入块。WorkBuddy/Cursor 解析入库时对正文做同样清洗，避免 FTS 与气泡里出现 handoff 摘要；jsonl 源文件仍保持原样。对话详情按 jsonl **一条记录一个气泡**，不再合并连续 assistant 段。

### 项目架（`shelf_project`）

保存会话时由 `src/library-shelf.mjs` 写入 `meta.projectKey` 与列 `shelf_project`：

- **WorkBuddy**：`Users-jobo-WorkBuddy-YYYY-MM-DD-…` → **`wb-month:YYYY-MM`**
- **WorkBuddy**：`projects/...` 形态的真实项目目录 → 目录名键
- **Cursor**：`projects/<slug>/` 下 transcript
- **Codex**：优先用 `session_meta.payload.cwd`（存为 `meta.cwd`）→ **`cwd:projects/<相对路径>`**（保留真实斜杠，避免 `kb-archive` 被 slug 成 `kb/archive`）；无 cwd 时按 rollout 文件名时间落 **`codex-month:YYYY-MM`**。rollout 文件名逐会话唯一，**不得**直接当项目键（见 ADR-013）。

## 浏览器来源（扩展）

构建：`npm run build:extension`  

平台（`browser-*`）：ChatGPT、Claude、Gemini、DeepSeek、元宝、豆包、Kimi、千问、Grok。  

连接：扩展指向 `http://127.0.0.1:47821`，一键配对 token。详见 [extension/README.md](../extension/README.md)。

## 资料架 API

```http
GET /api/library-tree
GET /api/conversations?hall=local|web&source=workbuddy&project=wb-month:2026-12&q=...
```

`library-tree` 失败时 UI 会按 `activeSources` 降级建树（兼容未重启的旧进程）。

## 出站：Obsidian

### 单会话导出

```bash
npm run archive -- export <id> -o /tmp/draft.md
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian
```

### 与 kb-etl 分工

| 步骤 | 工具 |
|------|------|
| 扫描 WorkBuddy、规则计划 | `kb-etl scan` / `triage` |
| 审阅后落盘 + 台账 | `kb-etl apply` |
| 从 Archive 推 staging + plan 行 | `archive export-obsidian` |

配置与规则：`kb-etl` 的 `config/ingest-rules.yaml`；vault 台账为真源。

## MCP 与「管道」的关系

数据管道页中的 **Codex / Claude Code 互通** 是 **出站读库**（召回沙盒），不是新采集源。与 `archive search` 互补：前者给已接 MCP 的客户端，后者给脚本与 Agent。

## 运维提示

- 修改后端或适配器后 **重启** `npm start` / 桌面，否则 `/api/library-tree` 等端点可能缺失。
- 数据目录：`npm run archive -- data-dir`