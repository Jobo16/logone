# logone 工作台视觉方案

这一步只定方案和色板样本。现有 `public/` 工作台先不动，不接 Vite 构建，不改 API。

参考的是 ChatGPT 式界面的密度：很浅的灰底、窄的浅灰侧栏、白的主区域、浅灰圆角选中行、几乎没有边框和阴影、次要文字用灰色、图标用细线。logone 仍是会话资料库，结构保持 **资料架 / 列表 / 阅读区 / 提问提纲**，不做成带输入框的聊天应用。

不沿用旧品牌绿 `#157a68`，也不用 `design-system/logone/MASTER.md` 的青绿 `#0D9488` 和橙 `#EA580C`，不按 `docs/UI-REDESIGN.md` 做。

## 技术栈

| 层 | 选择 |
| --- | --- |
| UI | React |
| 样式 | Tailwind CSS 4 |
| 组件 | shadcn/ui（radix-nova，`baseColor: neutral`） |
| 构建 | Vite。工作台接入时再加；样本已在 `design-preview/` 单独用 Vite 跑 |

字体只用系统无衬线，不加载品牌 webfont：

```css
ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif
```

## 色彩

整套界面只有黑、白、灰。`primary` 是近黑，不是品牌色。`accent` 是 shadcn 的悬停 / 选中表面（浅灰），不是强调色。

数值来自 [shadcn neutral 主题](https://ui.shadcn.com/docs/theming)。深色里官方 `--sidebar-primary` 是 `oklch(0.488 0.243 264.376)`（蓝）。这里改成和 `primary` 一样的近白，避免色相。

官方 `destructive` 和文档里的 `chart-*` 带色相。工作台不用它们做强调。样本 CSS 里 chart 槽位沿用当前 neutral preset 的灰阶，只为组件文件能编译；界面上不出现。

### 浅色 `:root`

| Token | 值 | 用途 |
| --- | --- | --- |
| background | `oklch(1 0 0)` | 主区域、阅读区，白 |
| foreground | `oklch(0.145 0 0)` | 正文 |
| card | `oklch(1 0 0)` | 卡片表面 |
| card-foreground | `oklch(0.145 0 0)` | 卡片文字 |
| popover | `oklch(1 0 0)` | 菜单、对话框 |
| popover-foreground | `oklch(0.145 0 0)` | 浮层文字 |
| primary | `oklch(0.205 0 0)` | 主按钮，近黑 |
| primary-foreground | `oklch(0.985 0 0)` | 主按钮文字 |
| secondary | `oklch(0.97 0 0)` | 次按钮填充 |
| secondary-foreground | `oklch(0.205 0 0)` | 次按钮文字 |
| muted | `oklch(0.97 0 0)` | 弱表面 |
| muted-foreground | `oklch(0.556 0 0)` | 次要文字 |
| accent | `oklch(0.97 0 0)` | 悬停 / 选中行，浅灰 |
| accent-foreground | `oklch(0.205 0 0)` | 选中行文字 |
| border | `oklch(0.922 0 0)` | 必要时的 1px 分隔 |
| input | `oklch(0.922 0 0)` | 输入框描边 |
| ring | `oklch(0.708 0 0)` | 焦点环 |
| sidebar | `oklch(0.985 0 0)` | 侧栏，略离白 |
| sidebar-foreground | `oklch(0.145 0 0)` | 侧栏文字 |
| sidebar-primary | `oklch(0.205 0 0)` | 侧栏高强调 |
| sidebar-primary-foreground | `oklch(0.985 0 0)` | 侧栏高强调文字 |
| sidebar-accent | `oklch(0.97 0 0)` | 侧栏选中行 |
| sidebar-accent-foreground | `oklch(0.205 0 0)` | 侧栏选中文字 |
| sidebar-border | `oklch(0.922 0 0)` | 侧栏分隔 |
| sidebar-ring | `oklch(0.708 0 0)` | 侧栏焦点环 |

### 深色 `.dark`

| Token | 值 |
| --- | --- |
| background | `oklch(0.145 0 0)` |
| foreground | `oklch(0.985 0 0)` |
| card | `oklch(0.205 0 0)` |
| card-foreground | `oklch(0.985 0 0)` |
| popover | `oklch(0.205 0 0)` |
| popover-foreground | `oklch(0.985 0 0)` |
| primary | `oklch(0.922 0 0)` |
| primary-foreground | `oklch(0.205 0 0)` |
| secondary | `oklch(0.269 0 0)` |
| secondary-foreground | `oklch(0.985 0 0)` |
| muted | `oklch(0.269 0 0)` |
| muted-foreground | `oklch(0.708 0 0)` |
| accent | `oklch(0.269 0 0)` |
| accent-foreground | `oklch(0.985 0 0)` |
| border | `oklch(1 0 0 / 10%)` |
| input | `oklch(1 0 0 / 15%)` |
| ring | `oklch(0.556 0 0)` |
| sidebar | `oklch(0.205 0 0)` |
| sidebar-foreground | `oklch(0.985 0 0)` |
| sidebar-primary | `oklch(0.922 0 0)` |
| sidebar-primary-foreground | `oklch(0.205 0 0)` |
| sidebar-accent | `oklch(0.269 0 0)` |
| sidebar-accent-foreground | `oklch(0.985 0 0)` |
| sidebar-border | `oklch(1 0 0 / 10%)` |
| sidebar-ring | `oklch(0.556 0 0)` |

深色 `primary` 是近白。`sidebar-primary` 与它相同。

## 圆角、边框、阴影

只有一个基准圆角：`--radius: 0.625rem`。其余从它派生：

| 名称 | 计算 |
| --- | --- |
| radius-sm | `calc(var(--radius) * 0.6)` |
| radius-md | `calc(var(--radius) * 0.8)` |
| radius-lg | `var(--radius)` |
| radius-xl | `calc(var(--radius) * 1.4)` |
| radius-2xl | `calc(var(--radius) * 1.8)` |
| radius-3xl | `calc(var(--radius) * 2.2)` |
| radius-4xl | `calc(var(--radius) * 2.6)` |

选中行用 `rounded-lg`。表面不投影。样本把 Tailwind 的 shadow 刻度清成 `0`。浮层若需要和背景分开，只用 1px ring，不用阴影。侧栏和列表行不加卡片描边；输入框和菜单可以有一根 `border`。

## 间距和字号

间距以 4px 为步进：4、8、12、16、24、32。侧栏行大约 32px 高，左右 padding 8–10px。列表行上下约 8px。

| 用途 | 大小 |
| --- | --- |
| 标签、时间、次要说明 | 12px |
| 侧栏、列表、按钮 | 14px |
| 阅读正文 | 16px，行高约 1.7 |
| 会话标题 | 20px，字重 500 |

图标用 Lucide，线宽 1.5。

## 组件

直接用 shadcn：

- Sidebar：主导航和资料架
- Command：⌘K 搜索
- ScrollArea：会话列表
- Resizable：列表、阅读区、提纲的宽度
- DropdownMenu：会话操作
- Tooltip：图标按钮
- Dialog：关于、确认
- Tabs：来源、设置等页内切换

logone 自己的块用这些零件拼，不另做一套视觉：

- 资料架树：SidebarMenu / Sub，选中用 `sidebar-accent`
- 会话行：按钮，选中 `bg-accent`，标题 14px，摘要和时间用 `muted-foreground`
- 阅读区：白底一列。标题在上，提问和回答在下
- 提问提纲：窄列，当前提问用 `bg-accent`

`AGENTS.md` 规定 `.detail` 不能用横向 flex，标题和正文必须上下排。样本里的阅读区使用 class `detail`，样式是 `flex-direction: column`。

## 不做的事

- 不改后端 API、数据格式、`archive` CLI、`~/.kb-archive`
- `docs/site/` 营销站和浏览器扩展不在这次范围内
- 这一步不替换 `public/` 里的现有工作台

## 看样本

```bash
cd design-preview
npm install
npm run dev
```

浏览器打开 Vite 打印的本地地址。右上角可切换浅色 / 深色。地址加 `?theme=dark` 或 `?theme=light` 会直接进入对应主题。
