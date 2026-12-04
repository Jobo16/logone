# logone UI 重新设计方案

> 依据 **[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)**（已安装至 `~/.cursor/skills/ui-ux-pro-max`）生成设计系统，并与 [BRAND.md](./BRAND.md)、现仓 `public/kb-shell.css` 对齐。  
> 持久化产物：`design-system/logone/MASTER.md`；工作台页覆盖：`design-system/logone/pages/workspace.md`。

---

## 0. 设计目标（不变的产品心智）

| 维度 | 原则 |
|------|------|
| 产品 | **图书馆**，不是聊天框 |
| 结构 | 馆 → 架 → 卷 → 章（资料架 / 列表 / 阅读 / Minimap） |
| 平台 | Electron + 同源 `public/`；首屏 **资料库** |
| 气质 | 本地、安静、可长时间阅读；**避免 AI 紫粉渐变**（Pro Max 反模式） |

---

## 1. Pro Max 设计拨盘（已采纳）

| 拨盘 | 值 | 含义 |
|------|-----|------|
| Variance | **4** | 现代但克制，非 brutal/bento 张扬 |
| Motion | **2** | 仅 150–200ms 悬停/焦点；**不用 GSAP ScrollTrigger** 于应用内滚动区 |
| Density | **7** | Omnilogue 式列表密度 + 足够留白阅读 |

**推荐风格（引擎输出）**：**Flat Design** — 无重阴影、线型图标、字号层级清晰，适合生产力工具。

**推荐字体（引擎）**：**Plus Jakarta Sans**（SaaS/仪表盘友好）。  
**实施策略**：阅读区长文用 **系统字体**；品牌标题/空状态可选用 Plus Jakarta（局部 `@import`，见 §4）。

---

## 2. 色彩：品牌优先，融合引擎 teal 体系

引擎默认偏 Tailwind Teal（`#0D9488`）；logone 已定格 **墨绿 `#157a68`**（logo 竖线一体）。统一映射如下：

| 角色 | logone token（实现） | 用途 |
|------|---------------------|------|
| Primary | `#157a68` → `--accent` | 主按钮、链接、Ring、来源点 |
| Primary hover | `#0f5c4f` → `--accent-ink` | 选中、hover |
| Soft | `rgba(21,122,104,.12)` → `--accent-soft` | 列表选中、chip |
| Background | `#f4f5f4` → `--bg` | 纸面灰绿 |
| Surface | `#ffffff` → `--surface` | 卡片、列表底 |
| Ink | `#1d1d1f` → `--ink` | 正文（浅） |
| Muted | `#86868b` → `--muted` | 元数据、时间 |
| Border | `rgba(0,0,0,.08)` → `--line` | 分隔 |
| Destructive | `#dc2626` | 删除、重置密钥（**不用**橙色当主 CTA） |

深色：`--accent #3cb8a0`，背景 `#0c0c0e` / 表面 `#161618`（保持现 `kb-shell` 深色壳）。

---

## 3. 信息架构与线框（按页面）

### 3.1 全局壳

```text
┌──────────┬────────────────────────────────────────────────────────┐
│ logone   │  [资料库]  顶栏：⌘K 搜索 | 主题 | 本机·47821          │
│ 一库     ├──────────────┬─────────────────────────────────────────┤
│ ───────  │ 资料架       │ 面包屑 › 来源 › 项目                    │
│ 资料库 ● │ WorkBuddy ▸  │ [搜………]  来源▾           122 条         │
│ 来源同步 │ Cursor       │ ┌ 列表项：标题两行 + 来源点 + 时间 ─┐   │
│ 检索实验 │ 网页 AI      │ └ …────────────────────────────────┘   │
│ 统计     │              │  阅读区（Folio）                         │
│ 设置     │              │  ⋯  用户气泡 / AI 正文流    │ Minimap   │
└──────────┴──────────────┴─────────────────────────────────────────┘
```

- **左侧导航**：图标统一 **Lucide 1.75 stroke**（与现 SVG 一致）；当前页 `accent-soft` 底。
- **顶栏**：仅 `#workspace` 显示搜索按钮；其他页用 `section-intro` 自解释。

### 3.2 资料库（`#workspace`）— 详见 `pages/workspace.md`

- 合并重复筛选：资料架选中时 **隐藏 source pills**（已有逻辑，保留）。
- 列表：`conversation` 行增加 **8px 来源色点**（`browser-*` / `workbuddy` 映射色板）。
- 阅读：保持 **无顶栏标题**；元信息仅 ⋯ 菜单与 Minimap。

### 3.3 来源与同步（`#pipeline`）

- **卡片栅格** → 每来源一行 **ListRow**：左图标 32px，中标题+路径，右「已授权/未授权」胶囊 + 操作。
- 浏览器扩展区：单卡片 **三步**：安装扩展 → 启动本机 → 一键连接（与 `browser-bridge.js` 一致）。

### 3.4 检索实验（`#recall`）

- 左侧沙盒表单密度 +1（Pro Max density 7）：标签与 chip 可换行，**禁止固定高度裁切**（Pro Max 文本布局）。
- 结果卡：证据块用 **左边线 3px accent**，非整卡阴影。

### 3.5 设置（`#settings`）

- 分组 **Inset 列表**（iOS Settings 式）：`打开资料目录`、`开机启动`、`后台驻留` 各行 44px 触控高。

---

## 4. 排版尺度

| 级别 | 字号 | 字重 | 场景 |
|------|------|------|------|
| Brand | 15px | 600 | 侧栏 logone |
| Tagline | 11px | 400 | 一库 · 本机 AI 会话 |
| 列表标题 | 13px | 500 | 会话标题 |
| 列表摘要 | 12px | 400 | 一行 preview，`muted` |
| 阅读正文 | 15px | 400 | `line-height 1.65` |
| 元数据 | 11px | 400 | 时间、路径 |

可选 Web 字体（仅标题）：

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600&display=swap">
```

```css
.brand-copy strong { font-family: "Plus Jakarta Sans", var(--font-sans); }
```

---

## 5. 组件级改造清单（实现顺序）

### Phase A — Token 与基础

- [x] `public/logone-tokens.css` + `index.html` 引入
- [x] `kb-shell.css` focus-visible、列表 `cursor: pointer`

### Phase B — 资料库核心

- [x] `sourceMark()` 色点 + 缩写；选中 `accent-soft`
- [x] 资料架 `.active` 字重 600；空状态文案
- [x] Minimap `prefers-reduced-motion`

### Phase C — 管道 / 召回 / 设置

- [x] Pipeline `.backup-source` 列表行样式；扩展三步 `browser-bridge-steps`
- [x] `.evidence-card` 左边线
- [x] `.settings-inset-list` 44px 行高

### Phase D — 扩展与着陆

- [x] 扩展 `ui.css` 墨绿 token（含深色）
- [x] `docs/site/*` 品牌 logone、47821、`site.css` 色板、Plus Jakarta
- [x] `server.js` CSP 放行 Google Fonts
- [x] `npm run test:site`

---

## 6. Pro Max 交付检查清单（每次发版）

- [ ] 不用 emoji 当图标（SVG only）
- [ ] 浅色正文对比度 ≥ 4.5:1
- [ ] 键盘 Tab 顺序与视觉顺序一致；Recall 表单错误需 **role=alert** 摘要（见 ux 检索结果）
- [ ] 响应式：**1320 / 1024 / 768 / 390**（窄屏：资料架 drawer，已有断点需测）
- [ ] `prefers-reduced-motion`：禁用非必要 transition

---

## 7. 如何使用已安装的 Skill

全局路径：`~/.cursor/skills/ui-ux-pro-max/`。

```bash
# 重新生成或调拨盘
python3 ~/.cursor/skills/ui-ux-pro-max/scripts/search.py \
  "knowledge archive local productivity macOS" \
  --design-system -p "logone" --variance 4 --motion 2 --density 7

# 单域检索（示例）
python3 ~/.cursor/skills/ui-ux-pro-max/scripts/search.py \
  "keyboard focus visible navigation" --domain ux
```

在 Cursor 中直接说：**「按 design-system/logone/MASTER.md 和 pages/workspace.md 改资料库列表」** 即可触发技能工作流。

---

## 8. 与现实现的差异摘要

| 项 | 现在 | 目标 |
|----|------|------|
| 强调色 | 已墨绿 `#157a68` | 保持；对齐 MASTER 变量命名 |
| 字体 | 全局系统 | 侧栏/标题可选 Plus Jakarta |
| 列表 | 平铺 | 来源色点 + 更清晰选中 |
| 动效 | 部分 transition | 统一 150–200ms；减动效兜底 |
| 营销页 | MemoCat 残留 | Flat + logone 色（Phase D） |

---

**下一步建议**：从 **Phase A + B** 开工（只动 CSS + 列表 DOM 小改），你确认后可在 Agent 里执行实现。