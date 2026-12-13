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

## 浏览器扩展

不上 Chrome / Edge 商店。`npm run build:extension` 后在 `chrome://extensions` 加载 `dist/logone-extension`。[STORE-LISTING.md](./STORE-LISTING.md) 只是搁置的草稿。`npm run build:cws` 不是当前流程。

---

## macOS 安装包与更新源

| 受众 | 下载 |
|------|------|
| **国内用户（主源）** | https://logone.win/download.html → `https://logone.win/releases/*.dmg` |
| **版本清单** | https://logone.win/releases/latest.json |
| **备用** | https://github.com/Jobo16/logone/releases |

**维护者**：打 tag `v*` → [release.yml](../.github/workflows/release.yml) 构建、发 GitHub Release、**同步首尔 `releases/`**（Secret `LOGONE_DEPLOY_KEY`）。详见 **[RELEASE.md](./RELEASE.md)**、**[UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)**。

本机构建：`npm run build:dmg`；补救镜像：`npm run mirror:releases -- v0.5.0`。

产品路线：**[ROADMAP-USER.md](./ROADMAP-USER.md)**。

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