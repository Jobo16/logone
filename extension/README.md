# logone 浏览器扩展

Chrome / Edge Manifest V3 扩展：在网页 AI 站点采集对话，存入扩展 IndexedDB，并可 **一对一同步** 到本机 logone 资料库。

产物目录：`dist/logone-extension`（`npm run build:extension` → `dist/logone-extension.zip`）。

## 能力

- 支持 ChatGPT、Claude、Gemini、DeepSeek 等（见 `manifest.json` 的 `host_permissions`）。
- 本页保存 / 自动保存、侧边栏工作台、Markdown 导出、JSON 备份恢复。
- **与本机 logone 同步**：仅 `127.0.0.1` 回环；自动配对扩展 ID 与 256 位连接密钥；CAS / 序列号防旧写覆盖。

## 使用

1. 启动 **logone** 桌面版或 `npm start`（默认 `http://127.0.0.1:47821`）。
2. 在 Chrome / Edge 加载已解压扩展：`dist/logone-extension`。
3. 打开受支持的 AI 网站，保存对话；在扩展中点击 **「一键连接 logone 并同步」**。
4. 回到工作台 **网页 AI** 馆查看 `browser-*` 来源会话。

若曾使用 MemoCat **3792** 端口或重置过连接密钥，需重新点击连接。

## 构建

```bash
npm run build:extension
# Chrome Web Store 素材（需本机 Edge + 运行中的服务）：
npm run build:cws
```

商店文案模板见 [docs/STORE-LISTING.md](../docs/STORE-LISTING.md)。

## 许可

MIT（衍生自 [MemoCat](https://github.com/qiwihui/MemoCat)，见仓库根目录 [NOTICE.md](../NOTICE.md)）。