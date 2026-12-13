# 降低使用门槛 — 产品路线图

目标：在自己的电脑上启动资料库。不提交 Chrome / Edge 商店，也不上 Mac App Store。

## 用法

1. Node.js 24+：`npm install` 后 `npm start` 或 `npm run desktop`（`http://127.0.0.1:47821`）
2. 网页 AI：`npm run build:extension`，在 `chrome://extensions` 加载 `dist/logone-extension`，再「一键连接并同步」
3. 可选：数据管道里授权 `~/.cursor` 等本机目录
4. 可选：不想从源码构建时，用下载页上的 DMG（不是商店）

扩展不能单独代替本机服务。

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
| **A** | 下载页改为本机启动说明 | **进行中** | https://logone.win/download.html |
| **A** | CI、LOCAL、适配器契约 | **已完成** | — |
| **B** | Chrome / Edge / Mac 商店上架 | **不做** | 本地加载扩展、本机启动即可 |
| **C** | 桌面自动更新、公证 | 不做为当前目标 | 需要时再单独决定 |

## 需要产品负责人配合

商店账号和公证不再是路线上的事项。

| 何时 | 事项 |
|------|------|
| **发版** | 仓库 Secret **`LOGONE_DEPLOY_KEY`** 与营销站相同，供 Release 同步首尔 `releases/` |
| **首发镜像** | 若 CI 未跑 mirror，本机执行 `npm run mirror:releases -- v0.5.0` |

## 相关文档

- 更新源说明：[UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)
- 本机开发：[LOCAL.md](./LOCAL.md)
- 分发总览：[DEPLOY.md](./DEPLOY.md)
- 发版操作：[RELEASE.md](./RELEASE.md)
- 扩展本地加载：仓库 `docs/LOCAL.md`
- 产品定位与里程碑摘要：[PRODUCT.md](./PRODUCT.md)