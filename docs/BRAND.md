# logone 品牌规范

## 名称

| 项 | 值 |
|----|-----|
| **主品牌** | `logone`（全小写，口头可说「洛根」） |
| **中文副标** | **一库** — 多源 AI 会话，进一个本机库 |
| **一句话** | 把你的 AI 对话，收进本机一库。 |
| **产品类型** | 本机 AI 会话资料库（非聊天、非云端） |

内部工程名、数据路径仍可用 `kb-archive` / `~/.kb-archive`，避免破坏现有安装；对外 UI、扩展、文档统一 **logone**。

## 域名（建议注册）

| 优先级 | 候选 | 用途 |
|--------|------|------|
| P0 | `logone.win` | 主站 / 下载页 |
| P1 | `logone.so` | 备用短域 |
| P2 | `getlogone.com` | 商店跳转 |

主站 **https://logone.win**（GitHub Pages）；源码 **https://github.com/Jobo16/logone**。

## Logo

- 主文件：`public/assets/logone.svg`
- 图形：**圆角方块 + 白色竖线「1」**（`log` + `one`）
- 单色版：方块 `#157a68`，竖线 `#ffffff`
- 扩展 / 托盘：由 SVG 导出 16–256 PNG（`extension/icons/`、`public/assets/app-icon*.png`）

## 色彩（UI token）

| Token | 浅色 | 说明 |
|-------|------|------|
| 强调色 `--accent` | `#157a68` | 主按钮、链接、来源高亮 |
| 强调深色 `--accent-ink` | `#0f5c4f` | hover / 选中 |
| 正文 `--ink` | `#1d1d1f` | 保持 Apple 中性黑 |
| 背景 `--bg` | `#f4f5f4` | 微绿灰纸感 |

深色模式：强调 `#3cb8a0`，背景沿用现有深色壳。

## 设计系统（UI UX Pro Max）

- 技能：`~/.cursor/skills/ui-ux-pro-max`（`uipro init --ai cursor --global` 已装）
- 项目内：`design-system/logone/MASTER.md`，工作台覆盖 `pages/workspace.md`
- 方案全文：[UI-REDESIGN.md](./UI-REDESIGN.md)

## 排版与语气

- UI 字体：默认系统无衬线；可选 **Plus Jakarta Sans** 仅用于侧栏字标/空状态（见 UI-REDESIGN）。
- 文案：短句、强调「本机」「资料库」「同步到 logone」；避免「KB」「Archive」「MemoCat」对外出现。
- 扩展按钮固定句式：**一键连接 logone 并同步**

## 与姊妹项目

- **kb-etl / Obsidian**：升格后的「正式卷」；logone 是征品前的本机架。
- **CLI**：命令可继续 `archive`；输出与关于页写「logone」。

## 图标重建

```bash
npm run build:icons    # logone.svg → app-icon + extension/icons
npm run build:extension
```

## 改品牌时的检查清单

- [x] `public/index.html` 标题与侧栏字标
- [x] `extension/manifest.json` + 扩展 HTML 文案
- [x] `kb-shell.css` 墨绿强调色
- [ ] `npm run test:ui`（含 `logone` 字符串）
- [ ] `npm run build:extension` 后重载扩展
- [ ] 商店草稿 `docs/STORE-LISTING.md`
- [x] `docs/site/*` 着陆页（logone；SEO：`robots.txt` / `sitemap.xml`）