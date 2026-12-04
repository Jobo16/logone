# 降低使用门槛 — 产品路线图

目标：普通用户**不用终端、不用开发者模式**，完成「资料库 + 网页 AI 归档」闭环。

## 用户理想路径（目标态）

1. 从 [logone.win/download.html](https://logone.win/download.html) **下载 Mac 版**并打开（托盘 / 47821 自动就绪）
2. 在 **Chrome / Edge 商店** 安装 logone 扩展（一键安装）
3. 打开 ChatGPT / DeepSeek 等 → 保存对话 → 扩展里 **一键连接并同步**
4. 可选：在桌面「数据管道」授权 `~/.cursor` 等本机 Agent 目录

扩展**不能**单独替代桌面/本地服务；商店文案与下载页均明确「两步安装」。

## 阶段与状态

| 阶段 | 内容 | 状态 | 负责人 / 依赖 |
|------|------|------|----------------|
| **A** | GitHub Release 提供 **DMG**（CI 构建，可先 ad-hoc 签名） | **已首发** | [v0.5.0 Release](https://github.com/Jobo16/logone/releases/tag/v0.5.0) |
| **A** | 营销站 **下载页** + support 改为「下载优先」 | **已上线** | https://logone.win/download.html |
| **A** | CI、LOCAL、适配器契约合入 `main` | **已完成** | — |
| **B** | **Chrome Web Store** 上架扩展 | 未开始 | 需你：开发者注册（约 $5）、`npm run build:cws` 素材 |
| **B** | **Edge Add-ons** 上架（同源扩展，免费） | 未开始 | 可与 Chrome 并行 |
| **B** | 下载页填入商店永久链接 | 未开始 | 审核通过后改 HTML |
| **C** | 桌面 **首次启动向导**（链到商店 + 图示配对） |  backlog | 产品/UI |
| **C** | **Developer ID 签名 + 公证** DMG | 未开始 | 需你：Apple Developer（约 $99/年）、证书与 notarize 密钥进 GitHub Secrets |
| **D** | Mac App Store | 刻意后置 | 审核 + 沙盒与目录授权冲突大 |

## 需要产品负责人（你）配合的事项

| 何时 | 事项 |
|------|------|
| **现在** | 确认 GitHub 仓库 **Settings → Actions** 允许 `workflow` 写 Release；首次发版前浏览 [RELEASE.md](./RELEASE.md) |
| **发 DMG 后** | 在未公证版本上试装，把 Gatekeeper 文案反馈进 FAQ（若需要） |
| **阶段 B** | 注册 [Chrome Web Store 开发者](https://chrome.google.com/webstore/devconsole)；把扩展 ID 发回仓库更新 `download.html` |
| **阶段 C** | Apple Developer 账号；按 RELEASE.md 配置 `APPLE_*` / 签名证书 Secrets 后，Release 流水线可输出公证 DMG |

## 相关文档

- 本机开发/验收：[LOCAL.md](./LOCAL.md)
- 分发总览：[DEPLOY.md](./DEPLOY.md)
- 维护者发版：[RELEASE.md](./RELEASE.md)
- 扩展商店文案：[STORE-LISTING.md](./STORE-LISTING.md)