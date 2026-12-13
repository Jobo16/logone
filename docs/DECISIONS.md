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

**状态**：已采纳（2026-12 修订）  

**问题**：顶栏按钮与固定第三栏挤占阅读宽度；`.detail` 曾误用横向 `flex`。  

**决策**：
- 阅读区 **无顶栏**：用户消息右对齐气泡，助手为流式正文（`chat-thread`）。
- **提问跳转**：`conversation-minimap.js` 悬浮轨（≥2 条用户消息时出现），覆盖在 `#conversation-detail` 右侧；废弃 `#outline-pane` 第三栏（`kb-shell.css` 隐藏）。
- 复制 / 导出 / 来源路径收进详情区右上角 **⋯** 菜单。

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

## ADR-010b：新来源默认不自动开启扫描

> 编号与 ADR-010（时间与展示）冲突，历史遗留。保持 010b 不改号，避免打断已有引用。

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

## ADR-013：Codex 项目架按 cwd 归组，库文件改增量回收

**状态**：已采纳（2026-12-06）  

**背景**：`projectKeyFromPath` 对 Codex 取 rollout 文件名（`rollout-<时间>-<uuid>`），每条会话一个键 —— 32 条会话在资料架里摊成 32 个「项目」，导航不可用。同时 FTS5 trigram 在正文变更时整行重写，`shelf_project` 回填每次启动都重写 body，空闲页只增不减（实测 57MB 库中 23MB 为 freelist）。  

**决策**：  
1. 项目架键优先 **`meta.cwd`**（解析器从日志行取 `cwd`，覆盖 codex / workbuddy / cursor），键形 `cwd:<相对 home 的路径>`，label 保留真实斜杠 —— dash slug 会把 `kb-archive` 误读成 `kb/archive`。WorkBuddy 日期命名的会话目录仍归 `wb-month:YYYY-MM`；Codex 无 cwd 时退回 `codex-month:YYYY-MM`。  
2. `shelf_project` 回填只在 `shelfProjectVersion` 升版时执行，不再每次打开库重写（旧逻辑每次启动重写全部 body，等于每次启动都打碎 trigram 索引）。  
3. 存储维护：一次性 `PRAGMA auto_vacuum=INCREMENTAL` + `VACUUM`（`autoVacuumVersion` 标记）；同步结束与构造结束时在 `freelist_count>32` 时 `PRAGMA incremental_vacuum`；新增 `archive compact`（FTS5 `optimize` + `VACUUM`）供大批量导入后手动整理。  

**后果**：真实库 **57MB → 14MB**（`integrity_check ok`，125 会话 / FTS 行数一致），Codex 32 会话收敛为 8 个项目架。`shelfProjectVersion` 现为 4：升版会清空并重建一次 `shelf_project`（秒级）。大批量重同步后建议跑 `npm run archive -- compact`。

---

## ADR-014：定时同步默认关闭，Agent 入口走 CLI skill

**状态**：已采纳（2026-12-13）  

**背景**：`DEFAULT_SCHEDULE` 原本是 `enabled:true, intervalMinutes:5` —— 装完就开始每 5 分钟扫用户磁盘，属于「未经请求的持续 IO」。同时对外只暴露了 MCP 的 `recall` / `list_conversations` 两个工具，Agent 想按项目统计、批量导出、看骨架都做不到。  

**决策**：  
1. `DEFAULT_SCHEDULE.enabled` 改为 **false**。开关保留（设置 → 定时同步），间隔仍默认 5 分钟；用户显式打开后才排期。手动同步（`archive sync` / 界面「立即同步」）始终可用。  
2. Agent 侧主路径定为 **`archive` CLI + `skills/logone-archive`**，`--json` 输出视为稳定契约。MCP 保留给不会调 shell 的客户端，不扩工具集。  

**后果**：已有用户若从未保存过调度设置，升级后自动同步停止，需手动开启——这是有意为之。skill 只是说明书，不复制 CLI 逻辑；CLI 参数变更必须同步 `skills/logone-archive/SKILL.md`。  

---

## ADR-015：自用形态定为「LaunchAgent 常驻 + 源码运行」，发行线暂停

**状态**：已采纳（2026-12-13）  

**背景**：产品定位是「小范围 + 自己用」，不做商店、不做签名公证。同时 `src/desktop.cjs` 的开机自启是 `app.isPackaged` 门控 —— 跑源码时恒为 false，等于自用最需要的「开机就在」完全没有。另一侧，库是单文件而没有任何备份手段，`cp` 在 WAL 模式下不可靠。  

**决策**：  
1. 新增 `scripts/service.mjs`（`npm run service:install|uninstall|restart|status`）：写 `~/Library/LaunchAgents/win.logone.agent.plist` 指向 `node src/server.js`，`KeepAlive.SuccessfulExit=false`（崩溃拉起、正常退出不重启），日志落 `~/Library/Logs/logone/`。宿主 node 由 `resolveNode()` 选第一个 v24+，避免绑定 IDE 自带的旧运行时。安装前校验 `public/ui` 已构建、端口未被手动实例占用。  
2. 新增 `archive backup`（`src/backup.mjs`，`VACUUM INTO`），默认落 `<data-dir>/backups/`，可 `--out`。  
3. 发行线暂停：不做 Developer ID 公证、不上 Chrome/Edge 商店、不写安装器。DMG 仅在手工发给个别人时产出，配合 `xattr -dr com.apple.quarantine`。  

**后果**：Homebrew 分发这条替代路线同步作废 —— 5.1 已禁用 `--no-quarantine`，官方 tap 自 2026-09 起清退通不过 Gatekeeper 的 cask。`scripts/build-mas.mjs` 留着无意义（MAS 沙盒跑不了扫盘采集）。  

---

## ADR-017：Windows 走「同一份源码 + 浏览器」，平台差异收到一个模块

**状态**：已采纳（2026-12-13）

**背景**：产品此前对外只说 macOS（Electron 壳 + LaunchAgent + `~/Library/Application Support` 硬编码）。要在 Windows 上跑，先要分清哪些是真障碍：

- `node:sqlite` 在 Windows 有官方预编译二进制，不需要 node-gyp / VS Build Tools。**不是障碍。**
- 服务端是 `127.0.0.1` HTTP + 纯前端工作台，浏览器直接能开。**不是障碍。**
- MV3 扩展在 Chrome/Edge 加载方式一致。**不是障碍。**
- 真障碍只有四处：`~/Library/Application Support/Grok Bot`（桌面应用走 AppData）、`launchctl`（Windows 无此物）、`input.path.startsWith('/')` 三处绝对路径校验（拒绝 `C:\…`）、以及 `desktop.cjs` 的 `hiddenInset` / `trafficLightPosition`（Windows 上等于无边框且没有关闭按钮）。

**决策**：
1. 新增 `src/platform.mjs` 作为唯一平台分支点：`appDataDir` / `localAppDataDir` / `sourcePathCandidates` / `isAbsoluteUserPath` / `isForeignPath` / `rebaseHome`。业务代码不再判断 `process.platform`。拼接用目标平台的 `path.win32.join`，这样 macOS 上也能断言 Windows 路径。
2. 来源默认目录按平台给候选，取第一个存在的。点目录（`.cursor`、`.codex`、`.claude\projects`）在 Windows 上是同名的 `%USERPROFILE%` 子目录，只有 Grok Bot 换到 `%APPDATA%`。
3. 常驻：macOS 保持 LaunchAgent；Windows 用「`.cmd` 看门狗 + 计划任务 `ONLOGON`」，看门狗按退出码决定重启（对齐 `KeepAlive.SuccessfulExit=false`）；计划任务被策略拦住时退回启动文件夹 `.vbs`（无崩溃拉起）。
4. 新增 `POST /api/shutdown`（仅 `node src/server.js` 直跑时启用）：Windows 没有 SIGTERM，停止必须让进程自己 `exit 0`，否则看门狗会当成崩溃拉起。
5. Windows 不做安装包、不做 Electron 打包。`npm run desktop` 在 Windows 属实验路径，主推浏览器。
6. CI 从 `ubuntu` 单点改为 `ubuntu / windows / macos` 矩阵。Linux-only 的 CI 看不到盘符、分隔符、行尾这类回归。

**后果**：搬库到 Windows 后 `sourcePath` 仍指向 `/Users/…`，「打开原文」失效——正文与检索不受影响，来源目录会被自动改写到当前平台（原路径留在 `previousPath`）。`isForeignPath` 只在「路径不存在 + 确实是别的系统的写法 + 当前平台默认目录存在」三条同时成立时才改写，避免覆盖用户自己选的目录。Windows 线在真机跑通前标记为 beta。

**未做**：Linux 常驻（`service:install` 直接报错）、Windows 安装包、跨机同步。

---

## 待决 / 开放问题

- 统一「单例」数据目录 UX（设置页展示与 CLI 默认路径提示）。
- kb-etl `scan` 对 Cursor 的自动计划（当前偏 WorkBuddy + 手工 export）。
- M1.5c **Inbox** 与 ledger 字段回写 UI。
- React 壳替换 `public/app.js` 的时机。
- 渐进 TypeScript 范围与构建链（见 [TECH-DEBT.md](./TECH-DEBT.md)）。