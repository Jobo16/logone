# 降低使用门槛 — 产品路线图

目标：普通用户**不用终端、不用开发者模式、尽量不依赖 GitHub**，完成「资料库 + 网页 AI 归档」闭环。

## 用户理想路径（目标态）

1. 从 [logone.win/download.html](https://logone.win/download.html) **下载 Mac 版**（**主源**：`logone.win/releases`，国内可访问）
2. 在 **Chrome / Edge 商店** 安装 logone 扩展（一键安装）
3. 打开 ChatGPT / DeepSeek 等 → 保存对话 → 扩展里 **一键连接并同步**
4. 可选：在桌面「数据管道」授权 `~/.cursor` 等本机 Agent 目录

扩展**不能**单独替代桌面/本地服务；下载页与商店文案均明确「两步安装」。

## 分发与更新源

| 角色 | 主通道 | 备用 |
|------|--------|------|
| **国内用户** | https://logone.win/releases/ | — |
| **版本清单** | https://logone.win/releases/latest.json | GitHub Release 附件 |
| **海外 / 开发者** | GitHub Releases | 同上 |

详见 **[UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)**。桌面端自动更新尚未实现，清单字段已为后续轮询预留。

## 阶段与状态

| 阶段 | 内容 | 状态 | 备注 |
|------|------|------|------|
| **A** | GitHub Release 构建 **DMG** | **已首发** | [v0.5.0](https://github.com/Jobo16/logone/releases/tag/v0.5.0) |
| **A1** | **logone.win/releases** 域名镜像 + `latest.json` | **已接入** | Release CI / `npm run mirror:releases` |
| **A** | 下载页 + support「下载优先」 | **已上线** | https://logone.win/download.html |
| **A** | CI、LOCAL、适配器契约 | **已完成** | — |
| **B** | **Chrome Web Store** 扩展 | 未开始 | 开发者注册约 $5 |
| **B** | **Edge Add-ons** | 未开始 | 可与 Chrome 并行 |
| **B** | 下载页填入商店链接 | 未开始 | 审核通过后更新 HTML |
| **C** | 桌面首次启动向导 | backlog | 链到商店 + 配对图示 |
| **C** | Developer ID **签名 + 公证** | 未开始 | Apple Developer + Secrets |
| **C** | 桌面 **自动更新**（读 `latest.json`） | backlog | 校验 sha256 后拉 DMG |
| **D** | Mac App Store | 后置 | 沙盒与目录授权成本高 |

## 需要产品负责人配合

| 何时 | 事项 |
|------|------|
| **发版** | 仓库 Secret **`LOGONE_DEPLOY_KEY`** 与营销站相同，供 Release 同步首尔 `releases/` |
| **首发镜像** | 若 CI 未跑 mirror，本机执行 `npm run mirror:releases -- v0.5.0` |
| **阶段 B** | Chrome / Edge 开发者账号；商店链接回填 `download.html` |
| **阶段 C** | Apple 开发者 + 公证；可选 Seoul 服务器 **Caddy** 片段更新（[deploy/logone.caddy](../deploy/logone.caddy)） |

## 相关文档

- 更新源说明：[UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)
- 本机开发：[LOCAL.md](./LOCAL.md)
- 分发总览：[DEPLOY.md](./DEPLOY.md)
- 发版操作：[RELEASE.md](./RELEASE.md)
- 扩展商店：[STORE-LISTING.md](./STORE-LISTING.md)
- 产品定位与里程碑摘要：[PRODUCT.md](./PRODUCT.md)