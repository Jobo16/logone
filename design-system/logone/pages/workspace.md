# Page override: 资料库工作台 (`#workspace`)

> **已作废。** 当前布局见 `docs/DESIGN.md` 与 `docs/UI-REFERENCES.md`。不要按 Minimap 或墨绿强调色实现。

> 覆盖 `MASTER.md` 的落地页/marketing 模式；本页是 **应用内三栏**，非营销站。

## 布局模式

**Master–Detail + 资料架**（密度 7/10）

| 区域 | 宽度 | 职责 |
|------|------|------|
| 左：全局导航 | 232px 固定 | logone 字标、工作区/管道/召回/设置 |
| 中：browse | `minmax(320px, 400px)` | 资料架树 + 会话列表 + 面包屑 |
| 右：阅读 | `1.2fr`，`max-width: 42rem` 正文 | Folio 流式阅读 + Minimap |

顶栏仅在工作区页：**⌘K**、主题、本机端口 pill；不再加会话标题栏。

## 组件规则

- **列表行**：高度 52–56px；来源用 **8px 色点** + 2 字缩写，不用大图标。
- **资料架**：仅文字树；选中态 `accent-soft` 底，不用粗左边框彩虹。
- **用户气泡**：右对齐，浅底 + 1px `turn-user-border`；**助手无泡**，`--read-max` 居中偏左。
- **Minimap**：≥2 条用户消息；`prefers-reduced-motion` 时禁用展开动画。
- **⋯ 菜单**：阅读区唯一 chrome；复制/导出收拢于此。

## 色彩（覆盖 MASTER 默认 teal）

沿用 `docs/BRAND.md`：

- Primary / Ring: `#157a68`
- Background: `#f4f5f4`（浅） / `#0c0c0e`（深）
- 禁用 MASTER 中的橙色 CTA `#EA580C` 作主强调（仅用于警告/破坏性操作）

## 字体

- 应用内：**系统 UI 栈**优先（Electron 原生感）。
- 可选增强：Plus Jakarta Sans 仅用于 **侧栏字标** 与 **空状态标题**（子集 wght 400/600，避免全站 Web 字体）。

## 空状态

- 图标：Lucide 线型 SVG（与现有 stroke 一致），不用 emoji。
- 主 CTA：**配置来源与同步**；次链：**⌘K 搜索** 一行说明。