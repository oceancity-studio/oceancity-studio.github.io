# OceanCity Studio 主页

组织主页 <https://oceancity-studio.github.io>，纯静态单页（HTML + CSS + 原生 JS）。零构建、零运行时依赖、无统计脚本。GitHub Pages 直接发布仓库根目录：**合并到 `main` 即上线**，提交进仓库的文件都是公开的（`tests/node_modules` 已忽略）。

## 当前状态

- 2026-12-12 主页重设计（下潜式海图）已上线，经 PR [#1](https://github.com/oceancity-studio/oceancity-studio.github.io/pull/1) 合并到 `main`。
- 2026-12-13 `vulcan-lcd` 与 `vulcan-fishtank`（均 v0.1.0、MIT）发布，已作为前两行加入主页 Projects 区，经 PR [#2](https://github.com/oceancity-studio/oceancity-studio.github.io/pull/2) 合并。
- 2026-12-13 主页双语：`/` 英文（默认）、`/zh/` 中文，顶栏互跳；中文巨字用按用字子集的 Noto Sans SC 黑体（35.9KB）。经 PR [#3](https://github.com/oceancity-studio/oceancity-studio.github.io/pull/3) 合并前待作者预览确认。
- 成员：@wushengjie、@scottypenguin、@David-185（GitHub 上的规范写法是大写 D）。

## 约定

- 视觉规则、配色对比度、字号拟合公式都在 `docs/design.md`。那是一套规则而不是参考，改外观前必读。
- 改了配色令牌、标题文字、联系区布局或成员链接之后必须跑全量测试：这些约束是被测试固化的。
- **Playwright 相关命令用 Node 运行**（`npm test`、`node shoot.mjs`、`node social.mjs`）。Bun 1.3.14 在 Windows 上无法把 stdio 管道交给 Chromium，浏览器启动会挂死（2026-12-12 实测：Node 128ms 启动成功，Bun 20 秒超时）。Bun 只用于装依赖和跑静态服务器。
- 测试配置里的 `workers: 4` 和 `trace: 'on-first-retry'` 是有意的：页面画布持续动画，无头 Chromium 用软件渲染，worker 开满或全程录 trace 会让整轮测试集体超时。
- 代码注释和 commit message 用英文，遵循 Conventional Commits。
- 不引入框架、字体 CDN、图标字体、统计脚本；不往页面里放编造的数据。
- 中文文案改动后必须重跑 `tests/subset-zh.mjs`（子集字体只含页面用字），并跑双语测试。

## 文档地图（动手前先按此表定位）

| 文档 | 内容 | 何时读 |
|---|---|---|
| `README.md` | 仓库结构、本地预览、测试与工具命令、字体子集重建方法 | 第一次接手、要把站点跑起来时 |
| `docs/design.md` | 设计规范：分区与配色（含实测对比度）、字体与尺寸拟合、三个签名交互的不变量、动效与无障碍、反 AI 味清单、常见改动的入口 | 改 `styles.css`、`main.js` 或页面文案前必读 |
