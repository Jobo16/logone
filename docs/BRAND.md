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
| P2 | `getlogone.com` | 未使用。不上应用商店 |

主站 **https://logone.win**（GitHub Pages）；源码 **https://github.com/Jobo16/logone**。

## Logo

- 主文件：`public/assets/logone.svg`
- 图形：**圆角方块 + 白色竖线「1」**（`log` + `one`）
- 单色版：方块 `#157a68`，竖线 `#ffffff`
- 扩展 / 托盘：由 SVG 导出 16–256 PNG（`extension/icons/`、`public/assets/app-icon*.png`）

## 色彩（当前界面）

工作台和营销站以 **[DESIGN.md](./DESIGN.md)** 为准：只有黑、白、灰。浅色主按钮近黑 `oklch(0.205 0 0)`，深色主按钮近白 `oklch(0.922 0 0)`。不要再用墨绿 `#157a68` 做界面强调色。

`public/assets/logone.svg` 里的方块仍是 `#157a68`。那是旧图标文件，界面字标用纯黑或纯白的「1」，不把绿色铺进页面。

## 旧设计稿

[UI-REDESIGN.md](./UI-REDESIGN.md) 和 `design-system/logone/` 是被取代的方案，不要按它们实现。

## 排版与语气

- UI 字体：系统无衬线。不加载 Plus Jakarta Sans。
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

- [x] 工作台标题与侧栏字标（`apps/workbench`）
- [x] `extension/manifest.json` + 扩展 HTML 文案
- [x] 工作台与营销站改为黑白灰（`docs/DESIGN.md`）
- [x] `docs/site/*` 着陆页讲本机启动，不上商店