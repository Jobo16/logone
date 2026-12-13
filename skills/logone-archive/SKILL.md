---
name: logone-archive
description: 检索、读取、导出本机已归档的 AI 对话（WorkBuddy / Codex / Cursor / Claude Code / 网页 AI）。当用户提到「我之前问过」「上次那个对话」「找一下历史聊天记录」「把某次会话导出来」「我本机存了哪些 AI 会话」时使用。数据在 ~/.kb-archive 下的 SQLite 库，通过 archive CLI 以 JSON 读取。
---

# logone archive

本机 AI 会话库的只读检索接口。**先检索，再取全文，最后才导出**——不要为了回答一个问题把整个会话读进上下文。

## 前置检查

```bash
archive data-dir          # 库目录，空目录或报错说明还没初始化
archive stats             # 会话数 / 消息数；total=0 表示没有任何来源被采集
```

`total: 0` 时不要继续猜，直接告诉用户：需要在工作台「数据管道」里开启来源，或跑 `archive sync`。WorkBuddy 和 Cursor 默认开启，Codex / Claude Code / Grok Bot / Antigravity 需要手动打开。

`archive` 不在 PATH 时用 `node <repo>/apps/cli/archive.mjs`。仓库在 `~/projects/personal/kb-archive`。需要 Node 24+（依赖内置 `node:sqlite`）。

## 三步工作流

**1. 搜（宽词起步）**

```bash
archive search "FTS 索引" --limit 20 --json
```

```json
{"items":[{"id":125,"source":"workbuddy","thread":"4b2e…","title":"查看项目结构",
           "updated":"2026-12-06T07:31:19.267Z","preview":"看看这个项目…"}],"total":5}
```

- 索引是 SQLite `FTS5 trigram`：**中文按连续子串匹配，英文按 3 字符滑窗**。要短词、少标点，不要写整句自然语言。
- `total` 是命中总数，`items` 受 `--limit` 截断。命中过少就换同义短词再搜，命中过多加第二个词收窄。
- `preview` 只够判断相关性，**不能当作引用原文**。

**2. 取全文**

```bash
archive show 125 --json
```

返回 `{meta, records}`：

| 字段 | 用途 |
|---|---|
| `meta.title` / `meta.channelId` / `meta.lastActiveAt` | 告诉用户这是哪一场、什么来源、什么时候 |
| `meta.projectKey` / `meta.projectLabel` | 会话归属的项目架，`cwd:` 前缀是真实路径 |
| `meta.cwd` | 会话发生时的目录，判断「哪台机器 / 哪个仓库」靠这个 |
| `records[]` | `role`（`user`/`assistant`）、`text`、`ts`、`sourceRef`（`/path/x.jsonl:42`）、`images` |

`text` 是清洗过的 Markdown。引用时只摘用户真正问的那句 + 关键结论，不要整段复述。

**3. 按需导出**

```bash
archive export 125 -o /tmp/session.md
archive export-obsidian 125 --vault ~/Documents/Obsidian --dry-run
```

`export-obsidian` 只做 **staging**（写到 `vault/archive/staging/kb-archive/`），真正的笔记升格归 `kb-etl`。除非用户明确要求，不要加 `--apply-kb-etl`。

## 其他命令

| 命令 | 用途 |
|---|---|
| `archive list --source codex --limit 10 --json` | 按来源列最近会话，不看关键词时用 |
| `archive sync` | 让库跟上磁盘最新日志；读之前发现会话缺失时才跑 |
| `archive stats` | 规模与来源分布，回答「我一共存了多少」 |
| `archive compact` | 大批量导入后整理库体积，正常检索不需要 |
| `archive backup` | 一致性快照到 `<data-dir>/backups/`，服务运行时也能跑 |

## 边界

- **只读**。这个库没有写入、打标签、删除接口；整理与策展是 Obsidian + `kb-etl` 的职责，不要在这里承诺。
- **不要沉默地跑 `sync`**：它会扫用户磁盘，耗时且可能几秒到几十秒。先说明再执行。
- 库里没有的内容就是没有。不要用模型记忆补全用户「上次说过」的具体原话——找不到就说找不到，并给出会话里最接近的候选。
- 检索结果要给可核对的坐标：`id`、来源、时间、`sourceRef`。别只给标题。
