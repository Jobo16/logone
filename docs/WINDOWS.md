# Windows 上跑 logone

同一个仓库，同一套 SQLite 库格式。Windows 上没有 Electron 桌面壳（那部分仍以 macOS 为主），用浏览器访问 `http://127.0.0.1:47821`。

## 前提

| 项 | 要求 |
|----|------|
| 系统 | Windows 10 1803+ / Windows 11 |
| Node.js | **24+**（`node:sqlite` 内置，不需要 Visual Studio 编译环境） |
| 浏览器 | Chrome / Edge（扩展只在 Chromium 系加载） |
| 端口 | 默认 **47821**，只监听 `127.0.0.1` |

装 Node：`winget install OpenJS.NodeJS.LTS`，或到 [nodejs.org](https://nodejs.org) 下 msi。装完**新开一个终端**，`node -v` 应显示 `v24`。

## 三步上手

```bat
git clone https://github.com/Jobo16/logone.git
cd logone
start-logone.cmd
```

`start-logone.cmd` 会依次做：检查 Node 主版本 → 首次 `npm install` → 首次 `npm run build:ui` → 起服务 → 等端口就绪 → 打开浏览器。有 `node_modules\electron\path.txt` 时改走 `npm run desktop`。

手工等价：

```bat
npm install
npm run build:ui
npm start
```

> 构建过一次 `public/ui` 就够了。缺了它，服务只会返回 503。

## 常驻（登录自启 + 崩溃拉起）

```bat
npm run build:ui
npm run service:install
npm run service:status
npm run service:uninstall
```

`service:install` 在 Windows 上做两件事：

1. 写看门狗脚本 `%LOCALAPPDATA%\logone\agent\logone-agent.cmd`——它循环执行 `node src\server.js`，退出码非 0 就等 10 秒重试，退出码 0 就结束。
2. 注册当前用户的计划任务 `logone-agent`（`ONLOGON` + `LIMITED` 权限，不弹 UAC），并立即启动一次。

计划任务被组策略拦住时，自动退到「启动文件夹」放一个隐藏窗口的 `.vbs`。这条退路没有崩溃拉起，安装输出里会写明用了哪种。

停止走 `POST /api/shutdown`（服务自己关库后 `exit 0`），绕开 Windows 没有 SIGTERM 的问题；看门狗看到 0 就不重启。

日志：`%LOCALAPPDATA%\logone\logs\server.log`（追加写，不带轮转；体积大了直接删，服务会重建）。

## 浏览器扩展

```bat
npm run build:extension
```

`chrome://extensions` → 打开「开发者模式」→「加载已解压的扩展程序」→ 选 `dist\logone-extension`。Edge 走 `edge://extensions`，同一份产物。

## CLI

与 macOS 完全一致，`archive` 是纯 Node 脚本：

```bat
npm run archive -- sync
npm run archive -- search "关键词" --json
npm run archive -- show 1
npm run archive -- backup
npm run archive -- compact
npm run archive -- data-dir
```

`--json` 是稳定契约，给 Agent 用；提示词见 [../skills/logone-archive/SKILL.md](../skills/logone-archive/SKILL.md)。

## 数据在哪

| 内容 | 路径 |
|------|------|
| 库 | `%USERPROFILE%\.kb-archive\<uuid>\library.sqlite` |
| 备份 | `%USERPROFILE%\.kb-archive\<uuid>\backups\` |
| 服务日志 | `%LOCALAPPDATA%\logone\logs\server.log` |
| 看门狗 | `%LOCALAPPDATA%\logone\agent\logone-agent.cmd` |

用 `KB_ARCHIVE_DATA_DIR` 可以把库挪到别处（例如 D 盘）。

## 来源目录怎么找

点目录（`.workbuddy`、`.cursor`、`.codex`、`.claude\projects`、`.gemini\antigravity`）在 Windows 上是**同样的小写点目录**，都在 `%USERPROFILE%` 下——Cursor、Codex、Claude Code 的 Windows 版就是往这里写。只有按系统惯例存数据的桌面应用会换位置：

| 来源 | macOS | Windows |
|------|-------|---------|
| Grok Bot | `~/Library/Application Support/Grok Bot` | `%APPDATA%\Grok Bot` |
| 其余 | `~/.xxx` | `%USERPROFILE%\.xxx` |

路径解析集中在 [`src/platform.mjs`](../src/platform.mjs)，不在业务代码里判断平台。

## 从 macOS 搬一个库过来

```bash
# 1. 在 Mac 上做一致性快照
npm run archive -- backup --out ~/Desktop/library.sqlite

# 2. 拷到 Windows，放进数据目录
#    %USERPROFILE%\.kb-archive\<uuid>\library.sqlite
#    （想用新目录就设 KB_ARCHIVE_DATA_DIR 指向它）
```

搬过来之后：

- **正文、检索、馆架、导出全部照常**。库是自包含的，不依赖原始文件。
- `sourcePath` 还记着 macOS 的绝对路径（`/Users/…`）。所以「打开原文 / 原文档」这类跳转会失效——这是预期行为，不是坏了。
- 来源目录会被自动改写：检测到存的是别的系统的路径，而当前平台的默认目录存在，就换成当前平台的，原路径记在 `previousPath` 里。你自己在 Windows 上指过的目录不会被改。
- Codex / 本机 Agent 的「项目」分组按记录的 `cwd` 生成，`C:\Users\你\projects\x` 和 `/Users/你/projects/x` 会归到同一个架名 `projects/x`。

## 已知限制

- **没有 Windows 安装包**。不发布 exe/msi，克隆后跑脚本即可（[ADR-015](DECISIONS.md)）。
- **桌面壳没在 Windows 上打包**。Electron 源码层已按平台分流（原生标题栏、`CommandOrControl` 快捷键），但 `npm run desktop` 在 Windows 属于实验路径，推荐浏览器。
- **Linux 未实现常驻**。`service:install` 在 Linux 上直接报错退出，用 `npm start` 或自己写 systemd unit。
- **状态标记**：Windows 这条线靠平台单元测试 + CI 的 `windows-latest` job 守着；等真机跑通一轮再摘掉「beta」。

## 排错

| 症状 | 原因 / 处理 |
|------|-------------|
| `node:sqlite` 相关报错 | Node 版本低于 24。`node -v` 确认；用 nvm-windows/fnm 切换后重开终端 |
| 服务起不来，`EADDRINUSE` | 47821 被占。`netstat -ano \| findstr 47821` 找 PID，或换 `KB_ARCHIVE_PORT` |
| 浏览器打不开页面 | 先看 `%LOCALAPPDATA%\logone\logs\server.log`；没日志就手动 `npm start` 看前台输出 |
| 脚本输出中文乱码 | 脚本开头有 `chcp 65001`；终端仍乱码就换 Windows Terminal，或把系统「区域设置 → 使用 Unicode UTF-8」打开 |
| 计划任务注册失败 | 组策略限制。安装会退回启动文件夹；也可手动 `services.msc` 看「任务计划程序」报错 |
| 来源扫描不到会话 | 目录存在但路径前缀不对。`npm run service:status` 之外，用 `npm run archive -- data-dir` 先确认库位置，再在设置页点「选择目录」手动指 |
