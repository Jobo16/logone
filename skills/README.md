# skills/

Agent 侧入口。这里放的是 **CLI 的说明书**，不是新代码：skill 只是把 `archive` 的检索契约讲清楚，让 Agent 不必猜参数。

## 安装

skill 只有一份源，装到哪边靠软链，不要在多个位置复制副本。

```bash
cd ~/projects/personal/kb-archive
npm link                                     # 让 archive 进 PATH，skill 里才好写短命令

# WorkBuddy（用户级，所有项目可用）
ln -s "$PWD/skills/logone-archive" ~/.workbuddy/skills/logone-archive

# 或 WorkBuddy 项目级
mkdir -p .workbuddy/skills && ln -s "$PWD/skills/logone-archive" .workbuddy/skills/logone-archive

# Claude Code
ln -s "$PWD/skills/logone-archive" ~/.claude/skills/logone-archive
```

没跑 `npm link` 也行，skill 里留了 `node <repo>/apps/cli/archive.mjs` 的退路。

## 为什么是 CLI 而不是 MCP

| | CLI（skill） | MCP |
|---|---|---|
| 谁能用 | 任何能跑 shell 的 Agent | 只限已按客户端配置过的（Codex / Claude Code） |
| 能力 | `sync` `list` `search` `show` `export` `export-obsidian` `stats` `compact` | 只有 `recall` + `list_conversations` |
| 输出 | `--json`，字段稳定 | 拼好的文本，给模型读 |
| 需要服务在跑 | 否，直接开库 | 是 |

**结论**：脚本与 Agent 的默认路径是 CLI。MCP 留给「客户端本身不会调 shell」的场景，比如 Codex 的沙盒。
