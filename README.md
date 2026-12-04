# logone

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) · [logone.win](https://logone.win) · [Releases & Issues](https://github.com/Jobo16/logone)

多源 AI 会话的 **本机资料库**（Electron / macOS 首期）：采集、馆架浏览、全文检索；外置 Agent 用 **`archive` CLI**。Obsidian 升格见姊妹项目 [**kb-etl**](../kb-etl)。

> 衍生自 [MemoCat](https://github.com/qiwihui/MemoCat)（MIT），见 [NOTICE.md](NOTICE.md)。

**文档**：[docs/README.md](docs/README.md) · [品牌](docs/BRAND.md) · **营销站** [docs/site/](docs/site/) → https://logone.win

## 要求

- **Node.js 24+**
- macOS（首期）；默认扫描 `~/.workbuddy`、`~/.cursor`（若存在）

## 开发

```bash
git clone https://github.com/Jobo16/logone.git
cd logone
npm install

# 本机 HTTP + 工作台 UI（与 App 内嵌同一套）
npm start
# → http://127.0.0.1:47821

# Electron 壳（日常推荐）
npm run desktop

# CLI（与桌面共用 ~/.kb-archive 数据）
npm run archive -- sync
npm run archive -- list --source workbuddy
npm run archive -- search "关键词" --json
npm run archive -- show 1
npm run archive -- export 1 -o /tmp/session.md
npm run archive -- export-obsidian 1 --vault ~/Documents/Obsidian
npm run test:ui
npm run test:ui-redesign
npm run test:site
# 可选：Playwright 目视验收（需先 npm start）
KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual
```

改过后端或 API 时请 **重启** `npm start` / 桌面进程，再硬刷新浏览器（⌘⇧R）。

安装、扩展与商店上架见 [docs/DEPLOY.md](docs/DEPLOY.md)。

## 浏览器扩展

见 [extension/README.md](extension/README.md)。默认 **`http://127.0.0.1:47821`**；扩展中 **一键连接 logone 并同步**。

## 路线图

| 阶段 | 内容 |
|------|------|
| **M0** | WorkBuddy · MemoCat 继承来源 · `archive` CLI · rebranding |
| **M1 / M1.5** | 资料架（馆/源/项目）· Folio 阅读区 · 提问 Minimap · Cursor · `export-obsidian` |
| **M1.5c** | 待策展 Inbox · kb-etl 台账状态 |
| **M2** | 可选 BYOK 助手（FTS）· 标签/智能集 |

详见 [docs/PRODUCT.md](docs/PRODUCT.md)。

## 许可证

MIT（MemoCat 衍生部分见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)）。