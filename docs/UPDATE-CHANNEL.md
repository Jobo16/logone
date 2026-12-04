# 更新与下载源（logone.win）

面向**国内用户**与桌面端未来自动更新，官方**主下载域**为 **https://logone.win/releases/**，不依赖 GitHub 可达性。

## 用户侧

| 用途 | URL |
|------|-----|
| 下载页（中文） | https://logone.win/download.html |
| 最新版本清单（JSON） | https://logone.win/releases/latest.json |
| Mac DMG（示例 v0.5.0） | https://logone.win/releases/logone-0.5.0-macOS-arm64.dmg |
| 扩展 ZIP（商店提审 / 镜像） | https://logone.win/releases/logone-0.5.0-extension.zip |
| 备用（海外 / 开发者） | https://github.com/Jobo16/logone/releases |

`latest.json` 含 **sha256**，客户端或脚本可先校验再安装。

## 机器可读清单 `latest.json`

- **schema**: 固定 `1`
- **version** / **tag**: 语义版本与 Git tag
- **updateFeed**: 自身 URL，供桌面端轮询（自动更新尚未接入，字段已预留）
- **assets.macos_arm64_dmg** / **browser_extension_zip**: `url`、`sha256`、`file`
- **mirror.github_***: 备用源，不参与国内默认路径

桌面应用实现自动更新时，应**仅信任 HTTPS + 清单内 sha256**，不要跳过校验。

## 维护者：发布一条版本

1. 打 tag 推送 → [release.yml](../.github/workflows/release.yml) 构建 DMG、发 GitHub Release、**同步首尔 `releases/`**（需 Secret `LOGONE_DEPLOY_KEY`）。
2. 或本机补救：

```bash
npm run mirror:releases -- v0.5.0
# 本机构建后直传：
npm run build:dmg && npm run build:extension
npm run mirror:releases -- --local
```

3. `docs/site/releases/latest.json` 会由 `scripts/publish-releases-manifest.mjs` 更新；营销站 `main` 推送会 rsync **仅 JSON**，**不会删除**服务器上已有 `.dmg` / `.zip`（见 deploy-site 的 protect 规则）。

## 服务器布局

| 路径 | 内容 |
|------|------|
| `/srv/sites/logone/` | 静态营销站（`docs/site/`） |
| `/srv/sites/logone/releases/` | DMG、扩展 zip、`SHA256SUMS.txt`、`latest.json` |

Caddy 对 `/releases/*` 使用较长缓存；发新版后 URL 带版本号，避免旧包缓存问题。

## 相关文档

- [RELEASE.md](./RELEASE.md) — GitHub Release 流程
- [ROADMAP-USER.md](./ROADMAP-USER.md) — 产品分发阶段
- [DEPLOY-SITE.md](./DEPLOY-SITE.md) — 首尔 + Cloudflare