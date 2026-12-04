# 营销站部署（logone.win）

静态站源码：`docs/site/`。生产环境在首尔服务器 **Caddy** + **Cloudflare Tunnel `seoul-web`**。

| 项 | 值 |
|----|-----|
| 公网 | https://logone.win · https://www.logone.win |
| 服务器路径 | `/srv/sites/logone` |
| SSH 用户 | `logone-deploy@119.28.238.248` |
| Caddy 片段 | [deploy/logone.caddy](../deploy/logone.caddy)（已写入服务器 `/etc/caddy/Caddyfile`） |

## GitHub Actions

推送到 `main` 且变更 `docs/site/**` 时，工作流 [.github/workflows/deploy-site.yml](../.github/workflows/deploy-site.yml) 会：

1. `npm run test:site`
2. `rsync` 到服务器
3. `curl https://logone.win/` 校验

仓库 Secret：**`LOGONE_DEPLOY_KEY`**（仅 `logone-deploy` 用户的 ed25519 私钥，勿提交进 Git）。**Release 镜像** `releases/*.dmg` 使用同一密钥（见 [UPDATE-CHANNEL.md](./UPDATE-CHANNEL.md)）。

站点 rsync 使用 `P releases/*` 保护规则：**勿删除**服务器上由 Release 工作流上传的安装包，仅更新 `releases/latest.json`。

## 本机发布

```bash
npm run test:site
bash scripts/deploy-site.sh   # 需本机 SSH 已能连 logone-deploy（或用 tx-server-119 root 代发）
```

## Cloudflare DNS（logone.win 区域）

- `logone.win`、`www` → CNAME `28fb6743-b231-4952-a28c-aaad244d3711.cfargotunnel.com`（已代理）
- Tunnel ingress 已包含上述 hostname → `http://127.0.0.1:8080`

## 旧方式

`scripts/deploy-pages.mjs`（`gh-pages` 分支）面向 GitHub Pages；当前主域已改为 **logone.win**，不再依赖 `CNAME` 文件。