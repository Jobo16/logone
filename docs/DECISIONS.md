# 决策记录（ADR）

按时间线整理的稳定决策；变更时请在本文件追加条目而非 silently 改行为。

---

## ADR-001：以 MemoCat 为代码基座

**状态**：已采纳  

**背景**：需要 Electron + SQLite FTS + 浏览器扩展 + 本机 HTTP，且尽快可维护。  

**决策**：Fork [MemoCat](https://github.com/qiwihui/MemoCat)（MIT），不重写 Omnilogue/Kept（Tauri 全栈）或纯 Python 管道。  

**后果**：继承 MemoCat 的 MCP 召回沙盒、扩展协议、部分命名（逐步替换为 KB Archive）。

---

## ADR-002：采集与 LLM 解耦

**状态**：已采纳  

**决策**：适配器只读磁盘或扩展推送；不在采集路径调用 LLM。  

**后果**：`src/adapters.js` 为扩展新来源的单一入口；质量取决于各产品 jsonl/DOM 格式。

---

## ADR-003：检索真源与 Agent 合约

**状态**：已采纳  

**决策**：

- 真源：`~/.kb-archive/<user-id>/library.sqlite` + FTS5。
- 外置 Agent 首选 **`archive` CLI**（`sync` / `list` / `search` / `show` / `export` / `export-obsidian`），支持 `--json`。
- 第一版不为 Agent 强制做 embedding；MCP 保留 MemoCat 能力供 Codex/Claude Code 可选接入。

---

## ADR-004：Obsidian 升格外置 kb-etl

**状态**：已采纳  

**决策**：个人知识库规则、台账、`apply`、INDEX 重建在 sibling [**kb-etl**](../../kb-etl)；本仓只做 Markdown **staging**（`export-obsidian`）与可选 `kb-etl apply` 调用。  

**后果**：不在桌面实现 ingest-rules YAML 的第二条实现。

---

## ADR-005：本地 HTTP + Electron 壳

**状态**：已采纳  

**决策**：`npm start` 起 `src/server.js`；`npm run desktop` 用 Electron `loadURL` 同一 UI。  

**后果**：

- 默认端口 **`47821`**（`KB_ARCHIVE_PORT`）；扩展需与此配对（MemoCat 原 3792 已废弃）。
- `desktop.cjs` 内若未传 `PORT`，仍可能读环境默认；统一用 `KB_ARCHIVE_PORT` 避免混用。
- **Windows**：同一架构，仅打包与默认路径需补，不重复做 UI/后端。

---

## ADR-006：品牌与数据目录

**状态**：已采纳  

**决策**：

- 应用名：**logone**（对外；包标识可仍为 `com.jobo.kb-archive.desktop`，`logone.win` 显示名）。
- 数据根：`~/.kb-archive/<uuid>/`，库文件 `library.sqlite`（自 `memo.sqlite` 迁移）。
- 环境变量：`KB_ARCHIVE_DATA_DIR`（与 CLI/桌面一致）。

---

## ADR-007：首期来源策略

**状态**：已采纳（持续扩展）  

**决策**：

| 来源 | 策略 |
|------|------|
| WorkBuddy | 自研适配，默认开启 |
| Cursor | 自研 `agent-transcripts` jsonl，默认开启 |
| Codex / Claude Code / Grok Bot / Antigravity | 继承 MemoCat，默认关闭 |
| 网页 9 平台 | 继承 MV3 扩展，需配对同步 |

**原则**：其他项目已有采集能力则 **接入复用**，不重复造 DOM/rollout 解析器。

---

## ADR-008：资料架分层（M1.5）

**状态**：已采纳  

**决策**：

- UI：**馆**（`local` / `web`）→ **来源** → **项目架**（`shelf_project`）。
- API：`GET /api/library-tree`；列表支持 `hall`、`source`、`project`。
- WorkBuddy 按会话目录名 **按月聚合**（`wb-month:YYYY-MM`）；真实多会话项目目录保持独立键。
- 列表区隐藏与树重复的「来源胶囊」；保留下拉与面包屑。

**默认落点**：有 WorkBuddy 数据时进入「本机 Agent → WorkBuddy」。

---

## ADR-009：阅读区布局（Folio）

**状态**：已被 [ADR-013](#adr-013工作台改为-react-黑白灰) 取代（2026-12）  

**问题**：顶栏按钮与固定第三栏挤占阅读宽度；`.detail` 曾误用横向 `flex`。  

**当时的决策**（旧界面，仅作记录）：
- 阅读区无顶栏，用户消息用气泡。
- 提问跳转用悬浮轨 `conversation-minimap.js`。
- 复制 / 导出收进 ⋯ 菜单。

`.detail` 必须纵向排列这一点仍然有效。

---

## ADR-010：时间与展示

**状态**：已采纳  

**决策**：WorkBuddy jsonl 缺时间时用 `workbuddy.db` 补齐；UI 用 `parseTime()`，失败显示「未知时间」而非 `Invalid Date`。

---

## ADR-011：export-obsidian 管道

**状态**：已采纳  

**决策**：写入 vault 内 `archive/staging/kb-archive/<source>/<thread_id>.md`，并追加 `export-plans.jsonl`（与 kb-etl `IngestPlan` 字段对齐，`action: review` 默认）。  

**实现**：`src/export-obsidian.mjs`，CLI `archive export-obsidian`。

---

## ADR-010：新来源默认不自动开启扫描

**状态**：已采纳（2026-12-04）  

**背景**：`ensureDefaultSources` 在升级时向已有 `sources` 合并新 id（如 Cursor）时，若带 `enabled: true`，会在用户未授权目录的情况下扫盘；单测与临时库也会被开发者本机数据污染。  

**决策**：**仅首次空库**写入 `defaultSources()` 的默认开关；**合并新增 id** 时一律 `enabled: false`，由用户在数据管道手动开启并选目录。  

**后果**：升级后需在 UI 打开新来源；测试应用 `test/helpers/isolate-store.mjs` 或依赖临时目录 + 本 ADR。

---

## ADR-012：主下载与更新源放在 logone.win

**状态**：已采纳（2026-12-04）  

**背景**：目标用户含国内环境，GitHub Releases 不稳定或不可达；仍需海外开发者备用源。  

**决策**：**主分发域** `https://logone.win/releases/`（首尔静态 + Cloudflare）；机器可读 **`latest.json`**（含 sha256）；GitHub Release 为 **mirror**；营销站 rsync **保护** 服务器上已有二进制不被 `--delete` 清掉。  

**后果**：发版流水线需 `LOGONE_DEPLOY_KEY` 同步；文档见 [UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)。桌面自动更新后续只信任 HTTPS + 清单校验。

---

## ADR-013：工作台改为 React，黑白灰

**状态**：已采纳（2026-12-13）  

**决策**：工作台是 `apps/workbench` 的 React + Tailwind 4 + shadcn/ui。`npm start` 与桌面壳都先构建到 `public/ui`。颜色只使用 [DESIGN.md](./DESIGN.md) 的中性色。阅读区仍是资料库：资料架、列表、纵向阅读、右侧提问提纲。⌘K 聚焦列表搜索。

**后果**：旧的 `public/app.js`、`kb-shell.css` 和墨绿方案不再使用。

---

## ADR-014：不上应用商店

**状态**：已采纳（2026-12-13）  

**决策**：不提交 Chrome Web Store、Edge 加载项或 Mac App Store。用法是本机 `npm start` / `npm run desktop`，扩展用 `npm run build:extension` 后在 `chrome://extensions` 加载。可选 DMG 只是安装包，不是商店。

**后果**：商店文案、公证和自动更新不在当前路线。见 [ROADMAP-USER.md](./ROADMAP-USER.md)。

---

## 待决 / 开放问题

- 统一「单例」数据目录 UX（设置页展示与 CLI 默认路径提示）。
- kb-etl `scan` 对 Cursor 的自动计划（当前偏 WorkBuddy + 手工 export）。
- M1.5c **Inbox** 与 ledger 字段回写 UI。
- 渐进 TypeScript 范围与构建链（见 [TECH-DEBT.md](./TECH-DEBT.md)）。