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
- `docs/SEO-GEO-PLAN.md`：SEO / GEO 重构施工单（当前站点内容量不足，见其 §0）
- `guides/` + `en/guides/`：DeepSeek / ChatGPT 本机备份指南
- `llms.txt`、`sitemap.xml`（含指南 URL）、首页 OG/Twitter、`hreflang` + `x-default`
- 验收：`npm run test:site`

claude-seo 自动化 `page_checks` 需先：`cd ~/.cursor/skills/claude-seo && ./scripts/claude-seo setup`

## 首页视觉（2026-12-13 重写）

参考对象只挑「高星开发者工具的真实落地页」，不抄配色，只抄信息结构：

| 项目 | 借的是什么 | 落到哪 |
|------|------------|--------|
| [karakeep](https://github.com/karakeep-app/karakeep)（≈30k★） | 首屏一句话 + 立即可见的界面，随后 FEATURES 分区逐块给真实 UI 片段 | hero + `.window` + 三个 `.feature` |
| [zed](https://github.com/zed-industries/zed)（≈60k★） | hero 里直接放产品本体，不做装饰插画 | 界面 mock 在首屏第二屏位 |
| [obsidian](https://obsidian.md) | 一句话标题、极简排版、不堆形容词 | h1 两行、无副标题堆砌 |
| shadcn / Vercel 系 | 等宽字标签（kicker）、细线表格、无渐变无阴影滥用 | `.kicker`、`.matrix`、单色 token |

**硬规则**

1. 首页**不引用任何 PNG 截图**。`assets/workbench-*.png` 等是 MemoCat 时期旧 UI（侧栏还写着 Memocat），换图追不上 React 工作台。产品视觉用 HTML/CSS 复刻（`.window`），随主题切换、2x 清晰、体积几百字节。
2. 只用单色 token（`docs/DESIGN.md`）：黑、白、灰，强调色是近黑 `#1a1a1a`，不用品牌绿。
3. 每个区块必须有信息，不许出现「再来一句空话 + 一排胶囊」的填充段。
4. 表格、FAQ、定义段是 GEO 资产，文案改动后必须同步 JSON-LD（`npm run test:site` 之外还要查一致性，见 SEO 施工单 §8）。
5. 深色主题由 `html[data-theme]` 驱动，禁止写死颜色。

## 还缺什么（可选）

- [x] 公开仓库 https://github.com/Jobo16/logone
- [x] 首页产品视觉：改为 HTML 复刻工作台，不再依赖旧 PNG
- [x] 删除旧截图资产（6 个 PNG，共 2.9MB，2026-12-13）。品牌源文件 `logone.svg` / `memocat.svg` 保留
- [ ] 第三篇指南（Cursor / Claude Code 本机日志）