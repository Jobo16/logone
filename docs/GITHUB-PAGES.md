# 发布 logone.app（GitHub Pages）

仓库：https://github.com/Jobo16/logone  

## 一键部署（`gh-pages` 分支）

```bash
export LOGONE_PAGES_REMOTE=https://github.com/Jobo16/logone.git
# 或 git@github.com:Jobo16/logone.git

npm run test:site
node scripts/deploy-pages.mjs --dry-run
node scripts/deploy-pages.mjs
```

`docs/site/CNAME` 已为 `logone.app`。在 GitHub **Settings → Pages** 中：

- Source：**Deploy from a branch**
- Branch：`gh-pages` / root

DNS：`logone.app` CNAME 指向 `<user>.github.io` 或 Pages 提示的主机名。

## 与源码同仓

营销站源码在 `docs/site/`，与主应用同仓维护；`main` 推代码，`gh-pages` 仅含静态站（由 `deploy-pages.mjs` 强制推送）。