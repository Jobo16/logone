# Chrome Web Store — 不再推进

logone 不上架 Chrome / Edge 商店。扩展用 `npm run build:extension` 后在 `chrome://extensions` 本地加载。下面的草稿只留作记录，不作为当前工作。

# Chrome Web Store — logone 扩展（草稿，已搁置）

> 仓库：https://github.com/Jobo16/logone · 扩展包：`dist/logone-extension.zip`（`npm run build:extension`）。

## 扩展名称（≤45 字符）

`logone · 网页对话归档`

## 简短说明（≤132 字符）

在本机保存 ChatGPT / DeepSeek 等网页 AI 对话，一键同步到 logone 资料库（127.0.0.1，离线优先）。

## 详细说明（模板）

**logone 浏览器扩展** 在您浏览支持的网页 AI 时，将已加载的对话文字保存到 **浏览器本地 IndexedDB**，并可选择同步到运行在同一台电脑上的 **logone 桌面/本地服务**。

- 不上传对话到我们的服务器（无云端账号）。
- 同步仅通过 `http://127.0.0.1:47821` 回环地址完成配对与增量交接。
- 支持导出 Markdown、JSON 备份与恢复。
- 需用户自行启动 logone 应用或本地 Node 服务；扩展单独安装无法提供完整资料库 UI。

支持站点以 manifest 中声明的域名为准（如 ChatGPT、Claude、Gemini、DeepSeek 等）。

开源 / 问题反馈：https://github.com/Jobo16/logone/issues

## 类别

生产力工具 · Productivity

## 隐私实践（勾选说明）

- 不收集个人身份信息用于销售
- 数据不离开用户设备（除用户主动复制/导出）
- 本机同步不经过互联网

## 素材清单

| 资产 | 规格 | 生成 |
|------|------|------|
| 商店图标 | 128×128 PNG | `extension/icons/icon128.png` |
| 截图 | 1280×800 或 640×400 | `npm run build:cws` → `dist/chrome-web-store/screenshots/` |
| 宣传图（可选） | 440×280 | 同目录 `promo/` |

## 审核常见问题（预备答复）

**为何需要广泛 host 权限？**  
仅在用户打开的 AI 聊天页读取 DOM 文本以归档；不对未访问站点注入采集逻辑。

**为何需要连接 localhost？**  
将扩展内队列合并进用户本机 SQLite 资料库，供统一检索与 CLI 使用。

**与 MemoCat 关系？**  
本扩展基于 MemoCat（MIT）衍生，品牌与默认端口已改为 logone / 47821。