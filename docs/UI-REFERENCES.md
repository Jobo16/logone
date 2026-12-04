# UI 参考与信息架构

## 集成的设计来源

| 参考 | 借鉴点 | 本仓落点 |
|------|--------|----------|
| [Omnilogue](https://jhlee0409.github.io/omnilogue/) | 左列表 + 会话复盘密度、来源筛选 | 列表密度、来源徽章 |
| [Kept](https://kept.work/) | 档案馆气质、低饱和、留白 | `kb-shell.css` 色板与顶栏 |
| [Folio](https://github.com/kroist/folio) | 三栏心智、⌘K、系统深浅色 | 阅读区行高、`--read-max` |
| [HyperRead](https://github.com/thejoven/HyperRead) | 侧栏树状馆感（视觉仅参考，AGPL 不 fork） | 「资料架」标题与树 |
| [electron-cupertino](https://github.com/AdamEXu/electron-cupertino) | 侧栏 vibrancy | `backdrop-filter` 侧栏 |
| MemoCat | 数据与交互实现 | `public/app.js` 继承 |

## 工作台布局（M1.5）

```text
侧栏（设置/管道/统计）  │  顶栏：资料库 + 指标 + ⌘K
                       │  ┌资料架┬ 列表 ────┬ 卷（阅读）┬ 提问目录┐
                       │  │馆→源│ 面包屑    │ 纵排标题   │ 固定栏   │
                       │  │→月/项│ 搜+会话表 │ + 正文流  │          │
                       │  └─────┴───────────┴───────────┴──────────┘
```

- **资料架**：`#library-shelf`，数据来自 `/api/library-tree`（失败时降级）。
- **面包屑**：`#library-breadcrumb`，与 `libraryScope` 同步。
- **阅读区**：`.detail` 必须为 **纵向** flex（`flex-direction: column`），避免标题与正文横排。
- **提问目录**：`#outline-pane`，非 `body` 悬浮轨。

栅格宽度（`kb-shell.css`）：browse 约 `320–400px`，阅读区 `1.2fr`，提纲 `180–220px`。`body.kb-archive-ui` 下覆盖 `desktop-theme.css` 的扁平双栏断点。

## 交互默认值

- 有 WorkBuddy 数据：资料架选中 **本机 Agent → WorkBuddy**。
- 来源胶囊：在资料架启用后 **隐藏**（保留下拉筛选）。
- WorkBuddy 项目树：默认 **不展开** 到月份/项目，需点 ▸。

## 验收清单

- [x] `npm start` → 品牌 logone，端口 47821
- [x] 资料架 + 面包屑 + `npm run test:ui` 含 `library-tree`
- [x] 选中会话：标题在上、正文在下、右侧提问目录
- [x] WorkBuddy 列表日期可解析（`parseTime` / `enrichWorkbuddyMeta`）
- [x] `archive list` 与工作台计数一致
- [x] ⌘K 聚焦搜索；↑↓ 切换会话

## 后续 UI

- [ ] M1.5c：Inbox 馆、升格状态列
- [ ] React 壳（可选）
- [ ] 窄屏：资料架 drawer（部分断点已在 `kb-shell.css`）