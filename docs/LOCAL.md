# 本机场景（优先）

目标：在本机完成「服务 → 工作台 → 扩展 → 同步 → 检索」。扩展从磁盘加载，不上应用商店。本文以 macOS 为主；Windows 的差异见 [WINDOWS.md](WINDOWS.md)。

## 前提

| 项 | 说明 |
|----|------|
| Node.js | **24+**（需 `node:sqlite`） |
| 系统 | macOS（含桌面壳）/ Windows 10+（浏览器访问） |
| 端口 | 默认 **47821**，仅 `127.0.0.1` |
| 数据 | `~/.kb-archive/…/library.sqlite`，可用 `KB_ARCHIVE_DATA_DIR` 覆盖 |

## 第一次跑通（约 10 分钟）

```bash
git clone https://github.com/Jobo16/logone.git
cd logone
npm install
npm run test:local          # 打扩展包 + 单元测试 + 起临时服务做 UI 验收
```

### 1 · 启动资料库服务（二选一）

```bash
npm run desktop             # 推荐：托盘 + 菜单，默认同端口 47821
# 或
npm start                   # 浏览器打开 http://127.0.0.1:47821
```

也可双击 **`Start logone.command`**（无 Electron 依赖时会走 `npm start`）。想让它在登录后自己活着，见下方「常驻服务」。

### 2 · 加载浏览器扩展（开发者模式）

```bash
npm run build:extension     # test:local 已打过可跳过
```

Chrome / Edge → `chrome://extensions` → **开发者模式** → **加载已解压的扩展程序** → 选仓库内 **`dist/logone-extension`**。

> 每次改 `extension/` 源码后需重跑 `build:extension`，并在扩展页点 **重新加载**。

### 3 · 网页 AI 归档 + 同步

1. 保持 **桌面版或 `npm start` 在运行**。
2. 打开 DeepSeek / ChatGPT 等已支持站点，打开一条对话。
3. 用页面浮动按钮 **保存**，或先在扩展里开启该站自动保存。
4. 扩展 → **一键连接 logone 并同步**（首次会自动配对 256 位密钥）。
5. 工作台 → **网页 AI** 馆 → ⌘K 搜索刚同步的会话。

分站点说明：[guides/deepseek-backup.html](site/guides/deepseek-backup.html)（线上 https://logone.win/guides/…）。

### 4 · 本机 Agent 日志（可选）

工作台 → **数据管道** → 为 Codex / Claude Code / Cursor / WorkBuddy 等 **选择文件夹** → 开启 → **立即同步**。

```bash
npm run archive -- sync
npm run archive -- search "关键词" --json
npm run archive -- compact   # 大批量导入/重同步后整理 FTS 索引与文件体积
npm run archive -- backup    # 一致性快照，服务运行中也可执行
```

## 常驻服务（自用推荐）

跑源码时没有登录项：`src/desktop.cjs` 的 `startupSupported` 是 `app.isPackaged && !process.mas`，未打包时为 false。macOS 用 LaunchAgent、Windows 用计划任务补这一层，都不需要签名产物。

```bash
npm run build:ui            # 必须先有 public/ui，否则服务只会返回 503
npm run service:install     # macOS：写 ~/Library/LaunchAgents/win.logone.agent.plist 并 bootstrap
                            # Windows：注册计划任务 logone-agent，指向看门狗 .cmd
npm run service:status      # JSON：installed / loaded / pid / answering
npm run service:uninstall   # 停掉并删除，库与日志保留
```

- 登录后自动启动；崩溃拉起、正常退出不重启（macOS `KeepAlive.SuccessfulExit=false`，Windows 由 `.cmd` 看门狗按退出码判断）。
- node 由 `resolveNode()` 从 `--node` → `LOGONE_NODE` → `process.execPath` → `PATH` 里挑第一个 **v24+**；可用 `npm run service:install -- --node /opt/homebrew/opt/node@24/bin/node` 指定。
- 端口被手动启动的服务占用时安装会直接报错，避免 KeepAlive 反复抢占。
- 日志：`~/Library/Logs/logone/server.log` 与 `server.err.log`。

## 备份

库是单文件，`cp` 在 WAL 模式下可能拷到半个事务。用：

```bash
npm run archive -- backup                    # → <data-dir>/backups/library-YYYYMMDD-HHMMSS.sqlite
npm run archive -- backup --out ~/Backups    # 或指定目录
```

底层是 `VACUUM INTO`，服务运行中也可以执行。换机器迁移时拷整个 `~/.kb-archive`（含 `user-id` 与目录 UUID），只拷 sqlite 会丢附件。

## 日常验收（改代码后）

```bash
npm run test:local          # 扩展 + API/UI 冒烟
npm run test:ui-redesign    # 壳层与 token 验收
# 服务已在 47821 运行时：
KB_ARCHIVE_ACCEPTANCE_URL=http://127.0.0.1:47821 npm run test:visual
```

## 常见问题

| 现象 | 处理 |
|------|------|
| 扩展连不上 | 确认 `127.0.0.1:47821` 可开；重载扩展后点 **一键连接** 重新配对 |
| 工作台看不到网页对话 | 先同步成功再看「网页 AI」；确认保存的是当前已加载的页面内容 |
| 桌面与 `npm start` 数据不一致 | 两套 **数据目录** 可能不同；设置里看「资料目录」，或统一用 `KB_ARCHIVE_DATA_DIR` |
| 仍记着 3792 端口 | MemoCat 旧端口，一律改为 **47821** 并重新配对 |

## 刻意不做（本阶段）

- 应用商店上架（Chrome、Edge、Mac App Store）
- 为上架做的签名和公证