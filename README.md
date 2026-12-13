<p align="center">
  <img src="public/assets/app-icon-256.png" width="104" height="104" alt="logone">
</p>

<h1 align="center">logone</h1>

<p align="center"><sub>多源 AI 会话的本机资料库 · 采集 · 馆架 · 全文检索 · <code>archive</code> CLI</sub></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1d1d1f.svg" alt="MIT License"></a>
  <a href="https://logone.win"><img src="https://img.shields.io/badge/site-logone.win-1d1d1f.svg" alt="logone.win"></a>
  <a href="https://github.com/Jobo16/logone/releases"><img src="https://img.shields.io/github/v/release/Jobo16/logone?color=1d1d1f&label=release" alt="latest release"></a>
  <a href="https://github.com/Jobo16/logone"><img src="https://img.shields.io/github/stars/Jobo16/logone?color=1d1d1f" alt="stars"></a>
</p>

多源 AI 会话的 **本机资料库**：采集、馆架浏览、全文检索；外置 Agent 用 **`archive` CLI**。服务端在 **macOS 与 Windows** 上都能跑（macOS 另有 Electron 桌面壳）。Obsidian 升格见姊妹项目 [**kb-etl**](../kb-etl)。

> 衍生自 [MemoCat](https://github.com/qiwihui/MemoCat)（MIT），见 [NOTICE.md](NOTICE.md)。

**本机上手（优先）**：[docs/LOCAL.md](docs/LOCAL.md) · 文档索引 [docs/README.md](docs/README.md) · 营销站 https://logone.win

## 要求

- **Node.js 24+**（`node:sqlite`，无需编译）
- **macOS**（含桌面壳）或 **Windows 10/11**（浏览器访问，`start-logone.cmd` 一键启动）
- 默认扫描 `~/.workbuddy`、`~/.cursor`（若存在）；Windows 上同样的点目录，Grok Bot 走 `%APPDATA%\Grok Bot`

## 开发

```bash
git clone https://github.com/Jobo16/logone.git
cd logone
npm install

# 本机 HTTP + 工作台 UI（与 App 内嵌同一套）
# npm start 会先构建 apps/workbench（React + Tailwind 4 + shadcn/ui）到 public/ui
npm start
# → http://127.0.0.1:47821

# Windows：一条命令装依赖 + 构建 + 起服务 + 开浏览器
# start-logone.cmd
# 只改界面时：npm run build:ui

# Electron 壳（日常推荐）
npm run desktop

# CLI（与桌面共用 ~/.kb-archive 数据）
npm run archive -- sync
npm run archive -- list --source workbuddy
npm run archive -- search "关键词" --json
npm run archive -- show 1
npm run archive -- export 1 -o /tmp/session.md
npm run archive -- export-obsidian 1 --vault ~/Documents/Obsidian
npm run archive -- backup            # VACUUM INTO 快照，服务运行中也可执行
npm run archive -- compact           # 大批量导入后整理 FTS 与文件体积
npm run service:install              # 常驻：macOS LaunchAgent / Windows 计划任务（登录自启 + 崩溃拉起）
npm run test:local        # 本机场景：扩展包 + 同步测试 + UI 冒烟
npm run test:ui-redesign
# npm run test:site       # 仅改营销站时需要
# 可选：Playwright 目视验收（需先 npm start）
KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual
```

改过后端或 API 时请 **重启** `npm start` / 桌面进程，再硬刷新浏览器（⌘⇧R）。

**分发**：本机 + 小范围自用 —— **不做应用商店、不做签名公证**（[ADR-015](docs/DECISIONS.md)）。DMG 是可选产物，未签名，首次打开需手动放行，见 [下载页](https://logone.win/download.html)。Windows 无安装包，克隆后跑 `start-logone.cmd` 即可；细节见 [docs/WINDOWS.md](docs/WINDOWS.md)。

本机开发与验收 [docs/LOCAL.md](docs/LOCAL.md)；Agent 侧入口 [skills/logone-archive](skills/logone-archive/SKILL.md)（`archive` CLI + `--json`）。发版流程留档 [docs/RELEASE.md](docs/RELEASE.md)，发行线暂停。

## 浏览器扩展

见 [extension/README.md](extension/README.md)。默认 **`http://127.0.0.1:47821`**；扩展中 **一键连接 logone 并同步**。

## 路线图

| 阶段 | 内容 |
|------|------|
| **M0** | WorkBuddy · MemoCat 继承来源 · `archive` CLI · rebranding |
| **M1 / M1.5** | 资料架 · 阅读区与提问提纲 · Cursor · `export-obsidian` |
| **现在** | 本机启动（`npm start` / `npm run desktop`）· 常驻（LaunchAgent / 计划任务）· `archive backup` · Windows 支持 · 扩展本地加载 · 不上商店 |
| **之后** | 标签 / 智能集。助手和商店不上当前路线 |

详见 [docs/PRODUCT.md](docs/PRODUCT.md)。

## 许可证

MIT（MemoCat 衍生部分见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)）。