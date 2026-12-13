# 项目首页在哪？

logone 有 **两个「首页」**，不要混：

| 入口 | URL / 路径 | 给谁 |
|------|------------|------|
| **产品首页（营销）** | `docs/site/index.html` → 发布为 **https://logone.win** | 访客、本机启动说明 |
| **应用工作台** | `npm start` → **http://127.0.0.1:47821/** → `public/ui`（由 `apps/workbench` 构建） | 本人日常使用 |

仓库根 **README.md** 是给开发者看的，不是对外落地页。

## 营销站发布

```bash
# 本地预览
cd docs/site && python3 -m http.server 8080

# 校验
npm run test:site

# 发布（需配置 remote）
node scripts/deploy-pages.mjs --dry-run
```

`CNAME`：`logone.win`（见 `docs/site/CNAME`）。

## SEO（已落地）

- `docs/SEO-KEYWORDS.md`：场景长尾词表
- `guides/` + `en/guides/`：DeepSeek / ChatGPT 本机备份指南
- `llms.txt`、`sitemap.xml`（含指南 URL）、首页 OG/Twitter、`hreflang` + `x-default`
- 验收：`npm run test:site`

claude-seo 自动化 `page_checks` 需先：`cd ~/.cursor/skills/claude-seo && ./scripts/claude-seo setup`

## 还缺什么（可选）

- [x] 公开仓库 https://github.com/Jobo16/logone
- [x] 首页不再使用旧工作台截图；`assets/workbench-*.png` 仍是旧界面，只留给未改的外链
- [ ] 第三篇指南（Cursor / Claude Code 本机日志）