# 翻墙第一站

面向中文用户的海外网站导航。直接打开 `public/index.html` 即可预览，无需安装依赖或构建。下文的网站文件路径均相对于 `public/`。

## Cloudflare Workers 部署

推送到 GitHub 的 `main` 分支后，Workers Builds 在仓库根目录执行 `npx wrangler deploy`，构建命令留空。根目录的 `wrangler.jsonc` 指定 Worker 名称为 `wild-hall-9005`，仅发布 `public/` 内的静态文件。该目录对应网站根路径，例如 `public/sw.js` 发布后位于 `/sw.js`。

## 维护目录

- 目录数据在 `index.html` 的 `#catalog` 中。复制同类网站的 `article`，替换网址、图标、名称、说明和可选的 `data-keywords`。每个网址只保留一张卡片。旧称、简称、中文名和关联分类可写进关键词。
- 新增分类时，同步添加侧栏锚点与对应的 `section`。旧版锚点兼容逻辑在 `app.js` 的 `aliases` 中。
- 搜索、收藏和访问记录从静态卡片读取。浏览器的本地存储使用 `gateway:` 前缀，访问记录只保留最近打开的 32 个不同网址。修改链接地址后，旧地址对应的收藏不会自动迁移。
- 更新主要内容后，检查 `sitemap.xml` 的修改日期。推广链接使用 `rel="sponsored noopener noreferrer"` 并显示推广字样。

## Monetag 广告

[站点广告位管理](https://publishers.monetag.com/sites/3222565) 中有 14 个广告位，本站使用其中 5 个独立广告位。两个 MultiTag 组合未加载，以免与单独投放的广告重复。

| 类型 | 广告位 ID | 位置 |
| --- | --- | --- |
| In-Page Push | 10693855 | `ads.js` |
| Vignette Banner | 10582386 | `ads.js` |
| Push Notifications | 10582389 | `ads.js` 和根目录 `sw.js` |
| Direct Link | 10582382 | `index.html` 的 AI 工具区后 |
| Direct Link | 10582375 | `index.html` 的邮箱办公区后 |

自动广告脚本只在 `hao123.best` 和 `www.hao123.best` 加载。替换推送广告位时同时替换后台提供的脚本和根目录 `sw.js`。两条推广链接仅通过“查看推广”按钮打开，本地预览也会显示，测试时请勿自行点击。发布后可从后台的 Installation check 和统计核对投放。

## 素材

首屏插画为本项目生成，发布文件为 `assets/orbit.webp`。界面图标来自 [Lucide](https://lucide.dev/)，见 [许可文件](public/assets/LICENSE-lucide.txt)。品牌图标主要来自 [SVG Logos](https://github.com/gilbarbara/logos) 与 [Simple Icons](https://simpleicons.org/)，经 Iconify 图标集导出。品牌名称及商标归各权利人所有。
