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

图形：**一页记录**——近黑圆角方块里一张白页，页上三行字（末行短，像段落收尾），右下角切掉一角（「存下来了」）。三行＝多源会话，一张页＝本机那一库；2026-12-13 起替代旧的「方块 + 竖线 1」。

配色：**只有黑白**。方块 `#1d1d1f` + 纯白页面，不跟强调色走（工作台本身也是黑／白／灰）。几何按 32 网格绘制（白页 18.4×18.4）。

### 资产与用途

| 文件 | 用途 | 生成方式 |
|------|------|----------|
| `public/assets/logone.svg` | 主图标：方块 + 白页。站点 favicon（SVG）、OG 卡片、应用图标源 | 手写（几何源） |
| `public/assets/logone-mark.svg` | 纯图形，墨色、线条镂空。浅底字标、文档页眉、README | 手写 |
| `public/assets/logone-mark-inverse.svg` | 纯图形，白色。深色界面、深色标签栏 | 手写 |
| `public/assets/logone-tray.svg` | 菜单栏模板图源（满格放大版） | 手写 |
| `public/assets/logone.icns` | macOS `.app` 图标（`Contents/Resources/App.icns`） | `build:icons` |
| `public/assets/trayTemplate.png` / `@2x.png` | macOS 菜单栏托盘（模板图，系统自动反白） | `build:icons` |
| `public/assets/app-icon.png` / `-256` / `-64` | Dock、Electron 窗口、README、OG | `build:icons` |
| `public/assets/logone-favicon.svg` | **16px 简化版**：白页放大、两行字、保留切角。浏览器标签栏用它，因为三行在 16px 下会糊成一条灰带 | 手写（几何源） |
| `public/assets/favicon.png`（32）/ `favicon-16.png` | 标签栏 PNG 回退 | `build:icons`（由 `logone-favicon.svg` 导出） |
| `extension/icons/icon16–256.png` | 扩展工具栏 / 商店 | `build:icons` |
| `docs/site/assets/logone.svg` + `favicon.png` + `icon.png` + `og.png` + `og-en.png` | 营销站（Pages 部署白名单内） | 从 `public/assets` 拷贝 |

站点与工作台的**内联**标志不引用这些文件，而是同一份几何 + `currentColor` / `var(--surface)`：主题翻转时自动反向（浅色＝墨块白页，深色＝白块墨页），不用维护两套图。

尺寸：16px 是完整图形的下限（三行会糊），所以标签栏走 `logone-favicon.svg` 的简化版；再小就得另画。托盘同理，用满格放大的 `logone-tray.svg`。

## 色彩（UI token）

整套界面只有黑、白、灰（详见 [DESIGN.md](./DESIGN.md)）；旧的墨绿强调色 `#157a68` **已停用**，不要再用到新素材里。品牌素材只用两档：

| 名称 | 值 | 说明 |
|------|-----|------|
| 墨 `ink` | `#1d1d1f` | 标志方块、正文、站点 `--ink` |
| 纸 `paper` | `#ffffff` / `#f4f4f2` | 标志白页、页面底色 |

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
npm run build:icons    # logone.svg → app-icon*.png + favicon + logone.icns + extension/icons/*.png
                       # logone-tray.svg → trayTemplate.png / @2x.png
npm run build:extension
```

## 改标志时的检查清单

- [x] 营销站字标：`docs/site/index.html`、`en/index.html`（顶栏 / 窗内示意 / 页脚三处内联 SVG）
- [x] 浏览器标签栏：全部站点页面 `<link rel="icon">`（SVG 优先，PNG 回退，另加 `apple-touch-icon`）
- [x] 工作台：`apps/workbench/src/components/brand-mark.tsx` + `apps/workbench/index.html`
- [x] 桌面壳：`logone.icns`（App.icns）、`trayTemplate.png`（菜单栏）、`app-icon.png`（窗口 / Dock）
- [x] 扩展：`extension/manifest.json` 图标 + `popup.html` / `library.html` 字标
- [x] 社交卡片：`docs/site/assets/og.png`（中）／`og-en.png`（英），1200×630
- [x] README 顶部标志与徽章
- [ ] GitHub 仓库 Social preview 手动上传 `docs/site/assets/og.png`（Settings → Social preview）
- [ ] `npm run build:icons && npm run test:site`
- [ ] `npm run build:extension` 后重载扩展