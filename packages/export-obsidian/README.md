# Obsidian export

单会话导出到 Obsidian 暂存区，并与 **kb-etl** 的 `IngestPlan` 对齐。

```bash
cd ~/Projects/personal/kb-archive
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian
```

会写入：

- `archive/staging/kb-archive/<source>/<thread_id>.md` — 完整会话 Markdown
- `archive/staging/kb-archive/export-plans.jsonl` — 追加一行 `action: review` 计划（含 `body_md`）

可选：

```bash
# 直接 note 到库内路径（需 kb-etl apply 且 action≠review）
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian \
  --action note --target archive/inbox/my-note.md

# 导出后调用本机 kb-etl（review 计划不会自动写正文进库）
npm run archive -- export-obsidian <id> --vault ~/Documents/Obsidian --apply-kb-etl
```

实现代码：`src/export-obsidian.mjs`。策展规则仍以 **kb-etl** 为准。

整体设计见仓库 [docs/DATA-PIPELINE.md](../../docs/DATA-PIPELINE.md)、[docs/DECISIONS.md](../../docs/DECISIONS.md#adr-011export-obsidian-管道)。