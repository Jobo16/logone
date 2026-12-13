# UI 参考与信息架构

当前视觉以 [DESIGN.md](./DESIGN.md) 为准。工作台在 `apps/workbench/`，构建到 `public/ui`。

[UI-REDESIGN.md](./UI-REDESIGN.md) 和 `design-system/logone/` 是旧稿。

## 工作台布局

```text
导航（资料库 / 召回 / 管道 / 统计 / 设置）
资料架（馆 → 来源 → 项目） │ 会话列表 │ 阅读区 │ 提问提纲
```

- **资料架**：`#library-shelf`，数据来自 `GET /api/library-tree`。
- **面包屑**：`#library-breadcrumb`，与当前资料架范围一致。
- **阅读区**：`#conversation-detail`，class `detail`，必须是纵向 flex。标题在上，正文在下。
- **提问提纲**：右侧 `.question-outline`。有多条提问时可以点跳。
- **搜索**：列表里的搜索框。⌘K 聚焦它。
- **窄屏**：资料架收起，列表在上、阅读在下，底部是页面切换。

## 交互默认值

- 有 WorkBuddy 数据时，资料架落在「本机 Agent → WorkBuddy」。
- 来源筛选用列表上方的下拉，不再用一排来源胶囊。
- 网页 AI 这一支默认收着，避免一长串 0 条来源。

## 外观

浅色背景接近白，侧栏略灰，选中行是浅灰圆角。深色把同一套 token 换掉。没有彩色强调。
