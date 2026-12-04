# 维护者：GitHub Release 与 Mac DMG

## 自动发版（推荐）

1. 合并 `main`，确认 [CI](../.github/workflows/ci.yml) 通过。
2. 更新 `package.json` / 营销站版本号（若 bump）。
3. 打 tag 并推送：

```bash
git tag v0.5.0
git push origin v0.5.0
```

工作流 [.github/workflows/release.yml](../.github/workflows/release.yml) 在 **macos-latest**（arm64）上：

- `npm run build:dmg` → `dist/logone-<version>-macOS-<arch>.dmg`
- `npm run build:extension` → `dist/logone-extension.zip` 与 `logone-<version>-extension.zip`
- 写入 **`docs/site/releases/latest.json`**（见 [UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)）
- 创建 GitHub **Release**
- **rsync 至首尔** `/srv/sites/logone/releases/`（需 Secret **`LOGONE_DEPLOY_KEY`**，与营销站部署相同）

## 仅同步镜像（已发 GitHub、国内未更新）

```bash
npm run mirror:releases -- v0.5.0
```

从 GitHub 拉取附件 → 更新 `latest.json` → rsync 到 logone.win。本机已有 `dist/` 时用 `--local`。

## 手工试运行（不打 Release）

GitHub → Actions → **Release** → **Run workflow**（`workflow_dispatch`）  
仅上传 Actions 构件，不创建 Release。

## 本机构建

```bash
npm ci
npm run build:dmg
npm run build:extension
ls -la dist/logone-*.dmg dist/logone-extension.zip
```

DMG 在 CI 上使用 **ad-hoc 签名**（`codesign -`）。用户首次打开若遇 Gatekeeper：

- 右键 **打开**，或
- 配置 **Developer ID + notarization**（见下）。

## 公证 DMG（可选，需 Apple Developer）

将以下 Secret 配置到仓库（**仅维护者**）后，可在 `release.yml` 中扩展 notarize 步骤（当前未接入，避免阻塞首批 Release）：

| Secret | 说明 |
|--------|------|
| `APPLE_ID` | 开发者 Apple ID 邮箱 |
| `APPLE_APP_SPECIFIC_PASSWORD` | [app-specific password](https://appleid.apple.com) |
| `APPLE_TEAM_ID` | 团队 ID |
| `MACOS_CERTIFICATE_P12` | Developer ID Application 证书（base64） |
| `MACOS_CERTIFICATE_PASSWORD` | 导出 .p12 时的密码 |

本地 notarize 流程可参考 Apple 文档「Notarize macOS software before distribution」。接入 CI 后更新本文件与 [ROADMAP-USER.md](./ROADMAP-USER.md) 阶段 C。

## 扩展 ZIP

Release 附带的 `logone-extension.zip` 供 **Chrome 商店上传**或高级用户侧载；普通用户应使用商店安装（见 [STORE-LISTING.md](./STORE-LISTING.md)）。