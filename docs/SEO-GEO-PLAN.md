# 营销站 SEO / GEO 重构改造方案

依据：`~/Documents/哥飞网站_SEO_GEO拆解.md`（2026-12-12 调研）+ 本仓 `docs/site/` 现状审计（2026-12-13）。
本文件是**施工单**，不是理论科普。每条都指向具体文件、URL、验收口径。

> **2026-12-13 状态**：产品定位收缩为「本机 + 小范围自用」，发行线暂停（ADR-015）。本文件中 **P0 已完成**（首页重写、双语同构、JSON-LD、FAQ 与结构化数据对齐）；**P1 / P2 暂停** —— 没有陌生用户要转化时，关键词矩阵与对比页不产生价值。留档备将来重启。

---

## 0. 先说判词

合并进来的 PR #2「Simplify the marketing site around local startup」把营销站削成了空壳：

| 页面 | 正文字数（去标签估算） | 对标站同类页面 |
|------|------|------|
| `/`（zh 首页） | **122 词** | 1,200–2,800 词 |
| `/en/` | **181 词** | 同上 |
| `/guides/deepseek-backup.html` | **71 词** | 750–900 词 |
| `/guides/chatgpt-export-local.html` | **69 词** | 750–900 词 |

122 词的首页能排上的只有品牌词。现在的站**没有任何长尾入口**：只有 2 篇指南、12 个 URL，且这 2 篇都不足 100 词，等于没有内容。

**所以第一优先级不是「优化」，是「把内容补回来」**——但别照抄对标站的水文。logone 是开发者/重度用户工具，能写出别人写不出的东西（多源摄取、SQLite FTS、loopback、MCP/CLI、Obsidian 升格）。稀缺内容是唯一能同时吃 SEO 和 GEO 的东西。

对标站的玩法**不能整套搬**：它们是 C 端病毒传播站（朋友互填圣诞树），靠社交分享起量、靠长尾指南接搜索。logone 没有社交传播面，转化动作是下载 DMG。**学结构，不学选题。**

---

## 1. 现状审计（硬事实）

| 项 | 现状 | 判定 |
|---|---|---|
| 服务端输出正文 | 纯静态 HTML，无 JS 依赖 | ✅ 已达标（对标站核心要求） |
| `robots.txt` | `Allow: /` + Sitemap | ✅ 达标，且没有误封 AI 爬虫 |
| `sitemap.xml` | 12 个 URL，**无 `lastmod`** | ⚠️ 缺新鲜度信号 |
| `canonical` | 各页都有 | ✅ |
| `hreflang` | 只有首页 + 2 篇指南有；`download/support/privacy` **缺**；`guides/*` 缺 `x-default` | ❌ 不成对 |
| 结构化数据 | 仅首页 `SoftwareApplication`（en 版另带 `offers`），**无 FAQPage / WebSite / Organization / BreadcrumbList / Article** | ❌ 缺 5 类 |
| 定义段「What is X」 | **无** | ❌ GEO 核心缺口 |
| FAQ | **无** | ❌ 对标站 8–18 条 |
| 对比表 / 一览表 | **无** | ❌ 对标站标配 |
| `llms.txt` | 有，6 个分组、12 条链接，**无 Key facts** | ⚠️ 骨架对，信息不足 |
| 实体声明（谁运营、上线日、仓库） | 无 about / press 页；首页只有 GitHub 链接 | ❌ E-E-A-T 缺口 |
| 更新日志 / 版本可见 | 无 | ❌ 新鲜度缺口 |
| 内链 | 首页只链 2 篇指南 + download/support/privacy | ❌ 无集群 |
| 多语言 | zh + en 双份手写 HTML | ⚠️ 手工同步，必然漂移 |
| 截图资产 | 6 个旧版 UI PNG 已删除（首页改用 HTML 复刻） | ✅ 不再依赖截图 |
| 验收脚本 | `scripts/site-acceptance.mjs` 只查 brand 残留和 12 个页面存在 | ⚠️ 无法防回退 |

**结论：技术上底子是干净的（静态站、canonical、robots、sitemap、llms.txt 都在），问题全在「内容量」和「结构化信号」。**

---

## 2. 差距矩阵（对标站 8 项做法 vs logone）

| 做法 | 对标站 | logone 现状 | 本方案动作 |
|---|---|---|---|
| 首页=落地页+长文 | 1.2k–3k 词 | 122 词 | 重写至 ≥1,800 词（中文） |
| 一个关键词一组一页 | 十几篇指南 | 2 篇 × 70 词 | 8 篇中文 / 6 篇英文，每篇 ≥900 词 |
| 定义句 + FAQ | 全站都有 | 无 | 首页 + 每篇指南加 |
| 对比表 | Advent / Deco | 无 | 加「官方导出 vs logone」「云端 vs 本机」两张表 |
| 实体声明 | Advent / Pimg | 无 | 新增 `/about` `/press` |
| 新鲜度 | Advent 更新日志 v603 | 无 | 新增 `/changelog` + sitemap `lastmod` |
| 结构化数据 | FAQPage 等 3–4 类 | 1 类 | 补齐 5 类，且与可见内容逐字一致 |
| 借词 | Deco My Tree | 未做 | 借「ChatGPT 官方导出」「DeepSeek 导出」这类既有搜索词，页内写清关系 |

不做：站群互导（对标站是一人多站，logone 单产品，硬造站群=垃圾外链）、UGC 页索引（我们不产出 UGC，不适用）。

---

## 3. 关键词矩阵（一页一词组）

> 搜索量未验证。上线前用 Google Search Console + Keyword Planner 校准一次，把这张表当作「意图地图」而不是流量预测。中文优先：竞争度低、用户画像与 macOS/本地化偏好更契合。

### 3.1 中文（`docs/site/`）

| # | URL | 目标词组（Title） | H1 | 优先级 |
|---|---|---|---|---|
| 1 | `/` | AI 对话本机归档 · ChatGPT/DeepSeek 导出 | 把 AI 对话收进本机一库 | P0 |
| 2 | `/guides/chatgpt-export-local.html` | ChatGPT 聊天记录导出到本机（不丢格式） | ChatGPT 对话如何导出到本机 | P0 |
| 3 | `/guides/deepseek-backup.html` | DeepSeek 聊天记录本机备份 | DeepSeek 聊天记录如何本机备份 | P0 |
| 4 | `/guides/cursor-session-backup.html` | Cursor 会话记录导出与备份 | Cursor 的 AI 对话存在哪、怎么导出 | P1 |
| 5 | `/guides/claude-code-jsonl.html` | Claude Code 会话日志（jsonl）怎么读、怎么备份 | Claude Code 的对话记录在哪 | P1 |
| 6 | `/guides/workbuddy-history.html` | WorkBuddy 对话记录导出 | WorkBuddy 的会话存在哪 | P1（几乎零竞争，真实优势） |
| 7 | `/guides/ai-chat-fulltext-search.html` | 在本机全文检索所有 AI 对话 | 跨平台检索历史对话 | P1 |
| 8 | `/guides/export-to-obsidian.html` | AI 对话导出到 Obsidian | 把对话升格成笔记 | P2 |
| 9 | `/compare/chatgpt-export-vs-local.html` | ChatGPT 官方导出 vs 本机归档 | 两种导出方式对比 | P1（对比表主战场） |
| 10 | `/press.html` | 媒体资料与标准描述 | — | P1（GEO 引用源） |
| 11 | `/changelog.html` | 版本更新日志 | — | P1（新鲜度） |
| 12 | `/about.html` | 关于 logone：谁做的、为什么本机 | — | P2（E-E-A-T） |

### 3.2 English（`en/`，与中文成对）

| # | URL | Target | 备注 |
|---|---|---|---|
| 1 | `/en/` | local-first AI chat archive for macOS | 别硬拼 "export chatgpt conversations"（红海） |
| 2 | `/en/guides/chatgpt-export-local.html` | export ChatGPT conversations locally | 主打「local / no cloud / SQLite」差异化 |
| 3 | `/en/guides/deepseek-backup.html` | back up DeepSeek chats locally | 竞争低 |
| 4 | `/en/guides/cursor-session-backup.html` | Cursor agent transcript export | 开发者长尾 |
| 5 | `/en/guides/mcp-chat-history.html` | MCP server for chat history | 生态词，AI 会推荐 |
| 6 | `/en/compare/chatgpt-export-vs-local.html` | ChatGPT export vs local archive | 对比型查询 |
| 7 | `/en/press.html` | press kit | 供 AI/媒体引用 |

**英文策略说明**：`export chatgpt history` 这类词已被工具站和官方帮助页占满，硬拼没意义。英文只打三类：**local-first 差异化词**、**开发者/MCP 长尾**、**对比型查询**。

---

## 4.0 首页视觉重构（2026-12-13 已落地）

参考高星项目的落地页结构，只借结构不借皮：karakeep（首屏一句话 + 真界面，之后逐块给 UI 片段）、zed（hero 里直接是产品）、obsidian（一句话标题、极简）、shadcn/Vercel 系（等宽标签、细线表格、无渐变）。规则写进 `docs/HOMEPAGE.md`。

实际结构（zh `/`，en `/en/` 同构）：

```
topbar（来源/功能/指南/问答 + ★ 真实 star 数 + 主题 + 下载）
hero（eyebrow 事实行 + 两行标题 + 定义句 lead + 双 CTA + 4 条硬事实）
product window（HTML 复刻工作台：资料架 / 列表 / 阅读区 + 导出动作）
来源（15 个 logo 墙 5×3 + 路径说明）
What is（3 段，首段是定义句 + 4 格事实条）
功能（3 组左右交替：采集 / 检索 / 加工，每组一张真实 UI 片段）
支持矩阵（7×4 表）
官方导出 vs 本机归档（8×3 表，含反面边界）
FAQ（10 条，首条默认展开，与 JSON-LD 逐字一致）
指南（2 篇现有 + 在写说明）
开始（4 步 + 可复制终端 + 收尾 CTA）
footer（4 列 + 版本与更新日期）
```

实测：正文 **2,340 个汉字**（目标 ≥1,800），FAQ 10 条与 JSON-LD 零差异，`npm run test:site` 通过。

**为什么不用截图**：`assets/workbench-*.png` 是 MemoCat 时期旧 UI，直接换图追不上 React 工作台；HTML 复刻随主题切换、2x 清晰、无 600KB 图片。旧 PNG 待删。

## 4. 页面模板骨架

### 4.1 首页 `/`（目标 1,800–2,200 中文字）

现有 `hero → 启动 → 收进来 → 翻阅 → 来源 → 指南 → 本机启动` 的顺序是对的，**不要推倒**，按下列插入：

```
1. hero（保留）：一句话定义 + DMG 下载 + 30 秒启动
2. What is logone?（新增，2–3 段）
   - 第一句必须是定义句：「logone 是一个本机优先的 AI 对话资料库：把 ChatGPT、DeepSeek、
     Claude 与本地 Agent（WorkBuddy、Cursor、Claude Code）的会话收进你自己电脑上的
     SQLite，全文检索、导出 Markdown，不需要云端账号。」
   - 再说：给谁用、免费、开源、支持哪些系统、数据在哪
3. 支持来源矩阵（新增，表格，GEO 摘取友好）
   | 来源 | 采集方式 | 是否需要浏览器扩展 | 备注 |
4. 截图走一遍（已有「启动/收进来/翻阅」，补真实截图 + 每张一句说明）
5. 对比表（新增）：「官方导出 vs logone 本机归档」
   维度：格式、能否检索、是否跨源、是否离线、是否可二次加工
6. FAQ（新增，10 条，答案第一句给结论）
7. 指南集群（保留 #guides，扩到全部 8 篇，按「导出 / 备份 / 检索 / 加工」分组）
8. 本机启动（保留）+ 版本号与更新日期
```

### 4.2 指南页（每篇 900–1,200 字）

固定骨架（对标站验证过的结构，`guides/deepseek-backup.html` 已有雏形，补齐即可）：

```
面包屑 → H1 → 首屏 CTA（下载/看步骤）→ 「更新于 YYYY年M月D日」
→ 三步操作（带编号 + 截图 + 每步一句「你会看到什么」）
→ 支持 / 不支持的边界（表格）
→ 数据存在哪（真实路径 ~/.kb-archive/<uuid>/library.sqlite）
→ FAQ 4–6 条（与 JSON-LD 逐字一致）
→ 相关指南互链（3–5 条，必须双向）
```

**硬约束**：不许写「SEO 水文」。每篇必须包含只有 logone 能说的东西——真实文件路径、真实命令（`npm run archive -- search`）、真实限制（WAL、trigram 索引代价、Node 24 要求）。

### 4.3 `/compare/chatgpt-export-vs-local.html`（对比页，600–900 字）

这是最容易被 AI 摘走的一页。结构：对照表（10 行以内）+ 各自适用场景 + 「什么时候你不需要 logone」。**主动写缺点**，AI 引用时可信度更高。

### 4.4 `/press.html`（300–500 字）

对标 Pimg 的 press 页：名称写法（**小写一个词 `logone`，不是 log one / LogOne**）、一句话描述、标准长描述、价格（免费 / MIT）、平台、版本、数据路径、截图下载、联系方式（GitHub Issues）、「How to describe logone」标准段落。

### 4.5 `/changelog.html`

按版本倒序，每条含日期 + 一句话。这是新鲜度信号，也让 AI 判断项目是否活跃。数据源：`git log` + `releases/latest.json`。

---

## 5. 结构化数据规范（每页 JSON-LD）

| 页面 | JSON-LD |
|---|---|
| 全站 | `WebSite`（name, url, inLanguage）+ `Organization`（name: logone, url, sameAs: GitHub） |
| `/` `/en/` `/download.html` | `SoftwareApplication`（applicationCategory: DeveloperApplication, operatingSystem: macOS, offers: 0 USD, softwareVersion） |
| 每篇指南 | `TechArticle`（headline, datePublished, dateModified, author）+ `BreadcrumbList` + `FAQPage` |
| `/compare/*` | `TechArticle` + `FAQPage`（如页内有 FAQ） |
| `/press.html` | `Organization`（含 `description`、`logo`） |

**铁律**（对标站抽查一致的做法）：`FAQPage` 里的每一问每一答，必须与页面可见文字**逐字一致**。做不到就不加——数据与页面不符是明确的结构化数据违规。

---

## 6. GEO 专项（面向 ChatGPT / Perplexity / Claude 的引用）

按哥飞的三步法落地，这里把每步变成可执行项：

**第一步：让 AI 反推用户会怎么问。** 固定 6 个提问（写入 `docs/SEO-GEO-PLAN.md` 附录，每次复测照抄）：
1. Mac 上怎么备份 ChatGPT 的聊天记录？
2. 推荐一个能导出 DeepSeek 对话的工具
3. Cursor 的对话记录存在哪个文件？
4. 有没有把 AI 对话存到本地数据库的工具？
5. 不联网、不上传云端的 AI 对话归档方案
6. 怎么在自己的 AI 助手里检索历史对话（MCP）

**第二步：逐条问、记录引用了谁。** 记录表：`问题 | 时间 | 模型 | 是否提到 logone | 引用了哪些 URL | 缺哪段信息`。存 `docs/geo-probe-log.md`。

**第三步：补缺的回答。** 缺什么补什么，补在**首页或对应指南的 FAQ**，不是在别处新建营销页。

**GEO 交付物清单（按收益排序）：**
1. 首页定义句 + 支持来源矩阵表（AI 最爱摘的两样东西）
2. 每篇指南的 FAQ，答案是「Yes. / 不能。/ 支持 X，不支持 Y.」开头
3. `llms.txt` 增补 `Key facts` 段：免费、macOS、数据路径、端口 47821、支持的 11 个来源、名称写法、`releases/latest.json` 校验方式
4. `/press.html` 标准描述段
5. 名称唯一性声明（`logone` 一个词）——品牌词被拆分/误写是 GEO 最实际的损失

---

## 7. 技术改造清单（文件级）

| 动作 | 文件 | 说明 |
|---|---|---|
| 补 `lastmod` + 自动生成 | `scripts/gen-sitemap.mjs`（新）→ `docs/site/sitemap.xml` | 遍历 `docs/site/**/*.html`，`lastmod` 取文件 mtime 或 front-matter；避免手写漂移 |
| hreflang 全覆盖 | 每个 html 的 `<head>` | `download/support/privacy/compare/press/changelog` 成对 + `x-default` 指向 zh |
| JSON-LD 注入 | 各页 `<head>` | 按 §5 矩阵；建议抽 `scripts/build-site.mjs` 统一注入，别手写 12 份 |
| `llms.txt` 扩写 | `docs/site/llms.txt` | 加 Key facts + 全站页面清单（8 指南 + compare + press + changelog） |
| `robots.txt` | 保持 `Allow: /` | **不要**加 `GPTBot`/`ClaudeBot` 之类封锁；AI 爬虫全放行 |
| IndexNow | `scripts/indexnow.mjs`（新） | 发版后推 Bing/Yandex；key 文件放 `docs/site/<key>.txt` |
| 截图更新 | `docs/site/assets/*.png` | 换成当前 React 工作台截图（`docs/HOMEPAGE.md` 里已列为 TODO） |
| 验收断言 | `scripts/site-acceptance.mjs` | 见 §8，把「不可回退」写进 CI |
| 中文/英文同步 | `scripts/build-site.mjs`（可选） | 若双写漂移严重，用模板 + 数据生成；现阶段先靠验收脚本兜底 |

**部署侧**：`docs/site` 是纯静态，现流程不变（Cloudflare Pages / 首尔 rsync 已就绪）。新增页面无需改部署。

---

## 8. 验收口径（写进 `npm run test:site`）

现在的验收只查「页面存在 + 有 brand + 无 MemoCat」，挡不住内容被削。新增断言：

1. **字数下限**：首页 ≥1,500 字符纯文本；指南 ≥900；compare ≥600；press/changelog ≥300。
2. **必含结构**：首页含 `What is`（或中文「是什么」）+ 1 张 `<table>` + ≥10 条 FAQ；指南含 `FAQ` + `更新于` + 至少 2 条站内链接。
3. **JSON-LD 合法**：每页 `<script type="application/ld+json">` 能被 `JSON.parse`；首页含 `SoftwareApplication`；指南含 `FAQPage` + `BreadcrumbList`。
4. **FAQ 一致性**：解析 JSON-LD 的 Q/A，逐条 `includes()` 页面可见文本（对标站的做法，反过来防作弊）。
5. **hreflang 对称**：每个 zh 页有指向 en 的 `alternate`，en 页反向，两侧都有 `x-default`。
6. **sitemap 覆盖**：`docs/site/**/*.html`（除 404/临时页）全部出现在 `sitemap.xml`，且每条有 `<lastmod>`。
7. **title/description 长度**：title ≤ 60 字符（含品牌后缀），description 80–160 字符，不得重复。

这七条进 CI 后，「简化站点」这类 PR 会直接被拦下——这是本次改造最值钱的部分。

---

## 9. 分批落地

**第一批（P0，1 周内，先把地基补回来）**
1. ~~首页重写：定义段 + 来源矩阵 + 对比表 + 10 条 FAQ（1800 字）~~ ✅ 2026-12-13，实测 2,340 汉字 / 英文 1,860 词，双语同构
2. ❌ **未做**：两篇指南仍是 69 / 71 词。按 ADR-015（自用形态）判定为低价值 —— 没有陌生流量时，长尾指南只增加维护面，不带来用户。留作重启条件
3. ⚠️ **部分**：首页（zh/en）四类结构化数据齐全且与正文逐字一致；指南页**仍无** `TechArticle` / `BreadcrumbList`，download/support/privacy 无 JSON-LD
4. ✅ hreflang 三向齐（zh-Hans / en / x-default，x-default 统一指向中文页）且每个 URL 都解析到真实文件；sitemap 12 条全部补 `lastmod`
5. ✅ `site-acceptance.mjs` 已从「页面存在 + 有品牌」升级为七类断言：title/description 长度与唯一性、hreflang 对称性与可解析、首页正文 ≥2500 字符 + 表格 + FAQ 数、JSON-LD 可解析且 FAQ 与可见文本逐字一致、sitemap 覆盖与 lastmod
6. ✅ 截图问题根治：首页改为 HTML 复刻工作台，6 个旧 PNG（2.9MB）已删，mtime 型维护成本归零

**第二批（P1，2–3 周，铺长尾）**
7. 新增 4 篇指南：Cursor / Claude Code / WorkBuddy / 全文检索（中英各一）
8. `/compare/chatgpt-export-vs-local.html`（中英）
9. `/press.html`、`/changelog.html`
10. `llms.txt` Key facts + IndexNow 脚本

**第三批（P2，按数据决定）**
11. Obsidian 指南、`/about.html`
12. 英文 MCP 页（`/en/guides/mcp-chat-history.html`）
13. GEO 三步法复测 → 按缺口补 FAQ

---

## 10. 复测与判据

| 时间点 | 看什么 | 判据 |
|---|---|---|
| T+14 天 | Search Console 是否收录新页 | 新页 90% 被收录 |
| T+30 天 | 是否出现长尾展示词（「cursor 对话 导出」「工作伙伴 记录」等） | 至少 3 个非品牌词有展示 |
| T+45 天 | AI 自测 6 问 | 至少 1 问提到 logone 或它的指南 |
| T+60 天 | 下载页转化 | DMG 下载数 / 站内会话 > 0 且环比上升（`pvuv` 或 Cloudflare 分析） |

没有数据的部分**不要拍脑袋改**。每次只动一个变量（标题、FAQ 或内链），否则无法归因。

---

## 11. 明确不做

- **不做站群互导**：对标站是多产品矩阵互推，logone 单产品，硬造外链 = 风险。
- **不做 UGC / 用户内容索引**：没有 UGC，不适用。
- **不堆关键词**：TDH 做好即可（Title / Description / H 层级），页内自然出现。
- **不为 SEO 造假数据**（下载量、用户数、排名）：一次性失信，AI 与搜索都会吃回去。
- **不把 `127.0.0.1` 工作台暴露成公网可索引页**：本机应用不需要 SEO，也不需要被爬。
