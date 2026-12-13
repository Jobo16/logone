# 产品说明

## 一句话

**logone**（一库）是 Mac 首期、本地优先的 **AI 会话资料库**：多源采集进同一 SQLite 库，书架式浏览与 FTS 检索；**不是**在线聊天产品，也**不是** Obsidian 替代品。

## 要解决什么问题

- 对话分散在 WorkBuddy、Cursor、Codex、网页大模型等，无法当「资料」统一翻找。
- 外置 Agent / 脚本需要稳定契约读历史，而不必先接 MCP 或 embedding。
- 个人知识库升格（选题、规则、台账、Git）留在 **Obsidian + kb-etl**，桌面只负责 **采集 + 暂存 + 检索**。

## 不做什么（边界）

| 不做 | 原因 |
|------|------|
| 云端账号 / 同步 | 本地优先；扩展与本机 HTTP 配对 |
| 内置大模型聊天为主界面 | 产品是「图书馆」，不是 Chat UI |
| 在桌面内复刻 kb-etl 规则引擎 | 单一实现放在 kb-etl |
| 首批 embedding 语义检索 | FTS + `archive` CLI 够用；可后补 |
| 从零重写 Omnilogue/Kept 全栈 | 在 MemoCat 上迭代成本更低 |

## 用户心智：架 → 卷 → 章

| 层级 | 含义 | 产品对应 |
|------|------|----------|
| 馆 | 本机 Agent / 网页 AI /（未来）待策展 | 资料架左侧树 |
| 架 | 来源或项目目录 | WorkBuddy、Cursor、ChatGPT… |
| 格 | 时间 / 状态 / 标签（逐步补） | 列表分组、筛选 |
| 卷 | 单场 thread | 会话列表项 |
| 章 | 单轮提问与回复 | 阅读区 + 提问目录 |

**Obsidian** 中的笔记是升格后的「正式卷」；Archive 是征品前的纸堆与 Agent 检索中转站。

## 运行形态

```text
┌─────────────────┐     ┌──────────────────────────────┐
│ logone.win      │────▶│ 127.0.0.1:47821             │
│ (Electron)      │     │ Node server + public/ UI      │
└─────────────────┘     │ SQLite ~/.kb-archive/...      │
        ▲               └──────────────┬───────────────┘
        │ 同一套 UI                     │
┌───────┴───────┐              ┌──────▼──────┐
│ 浏览器开发预览 │              │ archive CLI │
│ npm start     │              │ 扩展 MV3    │
└───────────────┘              └─────────────┘
```

浏览器访问与 App 内嵌是 **同一前端 + 同一 API**；开发时用 `npm start` 快刷，日常使用 `npm run desktop`。

长期不关的形态是 **LaunchAgent**（`npm run service:install`）：直接跑 `node src/server.js`，登录自启、崩溃拉起，界面按需打开。跑源码时 Electron 的登录项不可用（`startupSupported = app.isPackaged && !process.mas`），这层必须由 plist 补。

## 路线图（摘要）

| 阶段 | 状态 | 内容 |
|------|------|------|
| **M0** | 已完成 | MemoCat fork、WorkBuddy 适配、`archive` CLI、品牌与端口 47821 |
| **M1** | 大部分完成 | `kb-shell` 书架气质、Folio 阅读区、⌘K、扩展配对 |
| **M1.5** | 进行中 | 资料架（馆/源/项目）、面包屑、Minimap 提问轨、`export-obsidian`、Cursor 适配 |
| **M1.5c** | 计划 | Inbox（待策展）、与 kb-etl 台账状态列 |
| **分发** | 本机为主 | 源码运行（`npm start` / `npm run desktop`）+ LaunchAgent 常驻；扩展本地加载。不上商店、不做签名公证（ADR-015）。DMG 仅手动发给个别人 |
| **M2** | 计划 | 可选内置 BYOK 助手（仍走 FTS）、标签/智能集、Obsidian 双向链接展示 |
| **M2.1** | 计划 | 桌面自动更新（`latest.json` + sha256） |
| **Windows** | 计划 | 核心复用；安装包与路径默认值另做 |

用户分发阶段与更新源：[ROADMAP-USER.md](./ROADMAP-USER.md)、[UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)。  
细节决策见 [DECISIONS.md](./DECISIONS.md)；管道见 [DATA-PIPELINE.md](./DATA-PIPELINE.md)。

## 竞品与参考（产品层）

| 项目 | 关系 |
|------|------|
| [MemoCat](https://github.com/qiwihui/MemoCat) | 代码基座（MIT） |
| [Omnilogue](https://github.com/jhlee0409/omnilogue) | 会话复盘与来源筛选 UX |
| [Kept](https://kept.work/) | 档案馆气质、扩展同步 |
| [HyperRead](https://github.com/thejoven/HyperRead) | 侧栏「馆」视觉（不 fork AGPL） |
| kb-etl | **姊妹仓**：Obsidian 升格，非替代品 |

## 验证

```bash
npm run test:ui
KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual   # 可选
npm run archive -- sync
npm run archive -- stats --json
```