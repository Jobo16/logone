# logone 静态站点

GitHub Pages / 任意静态托管。发布前：

1. 注册域名后更新 `CNAME`（当前示例为 `logone.win`，以你 WHOIS 结果为准）。
2. 源码：https://github.com/Jobo16/logone（安装说明在首页 `#install`）。
3. 首页已改为黑白灰和本机启动说明。`assets/workbench-*.png` 仍是旧界面，首页不再展示它们。

本地预览（无需 Jekyll）：

```bash
cd docs/site && python3 -m http.server 8080
```

验收：`npm run test:site`（自仓库根目录）。