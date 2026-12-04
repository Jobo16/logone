# logone — 部署与分发

**当前优先级：本机场景。** 完整步骤见 **[LOCAL.md](./LOCAL.md)**（`npm run test:local`）。

本地默认：`~/.kb-archive/`、`http://127.0.0.1:47821`（`KB_ARCHIVE_DATA_DIR` / `PORT` / `KB_ARCHIVE_PORT`）。

---

## 本机三种运行方式

| 方式 | 命令 | 适用 |
|------|------|------|
| **Node 服务** | `npm start` | 开发、浏览器访问工作台 |
| **Electron 桌面** | `npm run desktop` | 日常、托盘驻留、目录授权 |
| **仅 CLI** | `npm run archive -- sync` | 脚本、Agent |

扩展：**`npm run build:extension`** → `chrome://extensions` 加载 **`dist/logone-extension`** → 先启服务再 **一键连接 logone 并同步**。详见 [LOCAL.md](./LOCAL.md)。

---

## 营销站（logone.win）

GitHub Actions → 首尔静态站，见 **[DEPLOY-SITE.md](./DEPLOY-SITE.md)**。与本机 App 无关，可后置维护。

---

## 浏览器扩展 · 商店上架（后置）

暂不阻塞本机使用。准备好后再做：

1. `npm run build:cws` → `dist/chrome-web-store/`
2. 文案 [STORE-LISTING.md](./STORE-LISTING.md)
3. 隐私页 https://logone.win/privacy.html 须可访问

---

## macOS 安装包与 GitHub Release

**用户下载**：[logone.win/download.html](https://logone.win/download.html) → GitHub Releases 最新 DMG。

**维护者发版**：打 tag `v*` 触发 [.github/workflows/release.yml](../.github/workflows/release.yml)，详见 **[RELEASE.md](./RELEASE.md)**。

本机构建：`npm run build:dmg`（CI 为 ad-hoc 签名；对外分发建议 Developer ID + 公证，见 RELEASE.md）。

产品里程碑：**[ROADMAP-USER.md](./ROADMAP-USER.md)**（降低门槛：DMG → 扩展商店 → 公证 / MAS）。

---

## 验收命令

| 场景 | 命令 |
|------|------|
| **本机（默认）** | `npm run test:local` |
| UI / 壳层 | `npm run test:ui-redesign` |
| 营销站 | `npm run test:site` |
| 目视（需已 `npm start`） | `KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual` |

## 从 MemoCat 迁移

- 端口 **3792 → 47821**，扩展需重新配对。
- IndexedDB 名 `MemoCatBrowser`、备份格式仍兼容。