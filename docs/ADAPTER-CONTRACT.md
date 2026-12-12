# 本机来源适配器契约

磁盘 JSONL / 二进制日志 → `ParsedConversation` → `Store.save()`。类型定义见 [`src/adapters.typedef.js`](../src/adapters.typedef.js)。

## 管线（勿在适配器里调 LLM）

```text
discover(path, sourceId) → file paths[]
readSourceIndex(path, sourceId) → { titles, skipped, sessionTimes }
readSourceStable(path, sourceId, title) → { conversation, stamp, modified, version }
  └─ sourceParser / parseGrokBot → enrichCursorMeta / enrichWorkbuddyMeta (in service)
```

## 新增 `my-agent` 检查清单

| # | 位置 | 动作 |
|---|------|------|
| 1 | `src/adapters.js` | `LOCAL_SOURCES` 追加 id（仅小写、`[a-z0-9-]+`） |
| 2 | `src/adapters.js` | `discover()` 分支：只读文件、跳过 symlink、限制深度/数量 |
| 3 | `src/adapters.js` | `sourceParser()` 或专用解析：`accept(line,n)` / `finish()` → `ParsedConversation \| null` |
| 4 | `src/adapters.js` | 损坏行：**抛错**（含行号），触发保留旧版本而非半截覆盖 |
| 5 | `src/adapters.js` | 可选 `readSourceIndex()` 标题/跳过规则 |
| 6 | `src/source-defaults.js` | `defaultSources()` 默认路径 + **新用户**是否默认 `enabled` |
| 7 | ADR / 行为 | 升级合并新 id 时 **默认 `enabled: false`**（见 ADR-010） |
| 8 | `src/server.js` | `/api/sources/(…)` 正则加入 id |
| 9 | `apps/workbench/src/lib/sources.ts` | `localNames`、`canonicalOrder`、缩写（工作台 UI） |
| 10 | `public/assets/` | 来源图标（可选） |
| 11 | `test/<id>-adapter.test.js` | `discover` + `parseSource` 最小 fixture |
| 12 | `test/adapter-contract.test.js` | 跑一遍契约同步测试（会自动失败若漏改 defaults） |

## `ParsedConversation` 规则

- **`meta.channelId`**：与 source id 相同（存入 `conversations.source`）。
- **`meta.threadId`**：同一会话跨同步稳定；多文件合并用同一 threadId（见 `mergeSnapshots`）。
- **角色**：仅 `user` | `assistant` 进入 `records`；工具调用/内部事件不要入库除非产品明确要求。
- **文本**：用户侧 `sanitizeUserMessageText`；助手侧 `visibleConversationText`（见 `display-text.js`）。
- **时间**：尽量 ISO 8601；Cursor 等缺省时间用 `enrichCursorMeta` 补文件 mtime。
- **空会话**：`finish()` 返回 `null`，`discover` 仍可列出文件但不同步内容。

## `readSourceStable` 契约

- 流式读 JSONL（除 grok `.blob` 整文件读）。
- 读写之间若 size/mtime/dev/ino 变化 → 抛 **「文件正在变化，将在下次同步重试」**。
- 返回 `version` 为内容 sha256，供 snapshot 合并与去重。

## 网页 AI（非本文件）

浏览器 DOM → `extension/lib/*` → `MemoCore` / `browser-sync`；**不要**在本仓 `adapters.js` 里加网页解析。

## 验收

```bash
npm run test:adapters    # 契约 + 各来源单测
npm run check:adapters   # JSDoc + checkJs（devDependency: typescript, @types/node）
```