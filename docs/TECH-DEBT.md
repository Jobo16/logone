# 技术债与演进路线

面向「本机场景优先 → 逐步加来源/Agent/可选 TS」的清单。验收：`npm test`、`npm run test:local`、`npm run audit:debt`。

## P0 — 已处理 / 须保持绿色

| 项 | 说明 | 状态 |
|----|------|------|
| 测试污染本机数据 | MCP/同步在临时库上扫 `~/.workbuddy`；测试用 `isolateStoreSources` | 已修 |
| 升级偷偷启用新来源 | `ensureDefaultSources` 合并新 id 时 **默认 `enabled: false`**（ADR-010） | 已修 |
| `npm test` 与 package 脚本漂移 | 补 `build:mas`、`audit:debt` | 已修 |
| CI 仅部署站、不跑单测 | 增加 `.github/workflows/ci.yml` | 已加 |

## P1 — 扩展前建议做（命名与契约）

| 债 | 影响 | 建议 |
|----|------|------|
| **MemoCat 协议名** | `x-memo-extension`、`MemoCore`、`MemoCatBrowser` IndexedDB | 对外 HTTP 头可长期兼容；新代码别名 `logone` 层，大改放 major |
| **工程名 `kb-archive`** | 目录、`APP_NAME`、`.kb-archive` 数据根 | 数据路径暂不改（破坏安装）；新公开 API 用 `logone` |
| **无全仓 TypeScript** | 新适配器易写错字段 | **进行中**：`adapters.typedef.js` + `check:adapters`；下一步 CLI |
| **工作台与后端双包** | UI 在 `apps/workbench`，`npm start` 先构建 | 保持 Vite 构建；不要再加一套无打包脚本 |
| **Electron `desktop.cjs` CJS** | 与 ESM `src/` 双轨 | 迁 `electron` 启动薄壳或官方 ESM 示例 |
| **CWS 脚本** | `build-cws-assets.mjs` 仍按商店素材生成 | 不上架。脚本可留着，不要把它当下一步 |

## P2 — 产品化时再动

| 债 | 说明 |
|----|------|
| `MemoCat.icns` / `memocat.svg` | 换 logone 导出 ICNS，mas/dmg 版权已改 |
| DOM id `memocat-capture` | 改 id 需同步扩展 E2E 与 CWS 截图脚本 |
| `packages/export-obsidian` 说明陈旧 | 与 `src/export-obsidian.mjs` 对齐文档即可 |
| 全量 `npm run build:cws` | 依赖本机 Edge + GUI，不进 CI |

## P3 — 有意保留

| 项 | 原因 |
|----|------|
| MIT + [NOTICE.md](../NOTICE.md) MemoCat | 合规 |
| `memo.sqlite` → `library.sqlite` 重命名 | 旧用户迁移 |
| `MEMO_DATA_DIR` 环境变量 | [LEGACY_ENV_DATA_DIR](../src/constants.js) 只读兼容 |

## 推荐迭代顺序

1. **本机闭环**：`test:local` + 真实扩展配对（[LOCAL.md](./LOCAL.md)）  
2. **契约**：新适配器只走 `src/adapters.js` + 单测；浏览器只走 `extension/lib/core.js`  
3. **类型**：`// @ts-check` 或 JSDoc typedef on `Store` / sync payloads  
4. **TS 迁移**：见未来 ADR「允许 JS + 渐进 TS」。商店上架不在这条顺序里。