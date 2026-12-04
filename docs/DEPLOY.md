# logone — 安装与上架一页纸

本地优先：数据在 `~/.kb-archive/`（可用 `KB_ARCHIVE_DATA_DIR` 覆盖）。默认 HTTP **`127.0.0.1:47821`**（`KB_ARCHIVE_PORT` / `PORT`）。

## 三种运行方式

| 方式 | 命令 | 适用 |
|------|------|------|
| **Node 服务** | `npm start` | 开发、无壳浏览器访问 |
| **Electron 桌面** | `npm run desktop` | 日常使用、托盘驻留、目录授权 |
| **仅 CLI** | `npm run archive -- sync` | 脚本、Agent、无 UI |

桌面与 CLI 共用同一 SQLite（见设置页「打开资料目录」或 `GET /api/preferences` 的 `dataDir`）。

### 数据目录说明

- 默认：`~/.kb-archive/<instance-id>/library.sqlite`（桌面可能使用 Electron `userData` 下的实例目录）。
- 环境变量：`KB_ARCHIVE_DATA_DIR=/path/to/dir`（优先于旧名 `MEMO_DATA_DIR`）。
- 扩展同步写入同一库的 `browser-*` 来源，不会上传公网。

## 浏览器扩展（开发与自载）

```bash
npm run build:extension
```

在 `chrome://extensions` 开启开发者模式 → **加载已解压** → 选择 `dist/logone-extension`。

配对：先启动本机服务，再在扩展点击 **一键连接 logone 并同步**。

## Chrome Web Store 上架（概要）

1. **打包**：`npm run build:extension` → 上传 `dist/logone-extension.zip`（或 `npm run build:cws` 生成 `dist/chrome-web-store/` 含截图与 ZIP）。
2. **权限说明**：`storage`、`sidePanel`、各 AI 站点 `host_permissions` —— 仅用于 DOM 抓取与本地存储；同步目标仅为 `127.0.0.1`。
3. **隐私**：无账号、无远端遥测；详见 [`docs/site/privacy.html`](site/privacy.html)（已换 logone 文案）。
4. **静态站**：`docs/site/` → GitHub Pages；见 [`docs/site/README.md`](site/README.md)，验收 `npm run test:site`。
5. **商店文案**：[STORE-LISTING.md](./STORE-LISTING.md)。
6. **用户仍需本机 App**：扩展不能单独完成资料库浏览；需安装桌面版或自启 `npm start`。

## macOS 桌面分发（可选）

```bash
npm run build:dmg   # 需已配置签名/notarize 脚本
```

## 验收（发布前）

```bash
npm test
npm run test:ui
npm run test:ui-redesign
npm run test:site
# 服务已启动时：
KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual
```

## 从 MemoCat 迁移

- 端口 **3792 → 47821**：扩展需重新配对。
- 扩展 IndexedDB 名仍为 `MemoCatBrowser`（兼容）；资料库格式与 MemoCat 浏览器备份 `memocat-browser` 仍可读。