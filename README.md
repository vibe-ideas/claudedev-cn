# Claude 译读

[在线阅读（Surge，17 篇）](https://claudedev-cn.surge.sh/) · [原站（Cloudflare，16 篇）](https://yidu.bread333.fun/) · [下载离线版与源码（17 篇）](https://github.com/vibe-ideas/claudedev-cn/archive/refs/heads/main.zip) · [文章与来源](CONTENT.md)

文库收录 Boris Cherny、Addy Osmani 和 Dither 的 17 篇文章与帖子，提供中英逐段对照。第 17 篇[《Claude + Blender：Opus 5.6 与 Sonnet 5.6 的 3D 创作完整指南》](https://claudedev-cn.surge.sh/#claude-blender)可在 Surge、本地文库和单文件离线版中阅读。收藏和进度保存在浏览器中，不同域名之间不会自动同步。

**离线阅读**只需解压上方的 ZIP，双击根目录里的 `index.html`。换电脑时将它和同级的 `assets/` 文件夹一起复制，17 篇合计约 40 MiB。阅读、搜索和查看原图都无需安装软件或启动服务。

## 在插图里选字

所有含文字的插图默认显示「图文版」。直接拖选或长按，就能复制图里的句子、命令和表格内容。阅读时切换「双语」「中文」「EN」，图中文字会一起切换，代码和文件名保留原样。

| 试一试 | 操作 |
| --- | --- |
| [五项任务和验收结果](https://yidu.bread333.fun/#bigger-work/task-checklist) | 选中流程图中的「减小图片体积」，再点「原图」对照布局 |
| [棋局胜负统计](https://yidu.bread333.fun/#opus-5-6/chess-results) | 点「复制文字」，粘贴到电子表格，列之间用制表符分隔 |
| [Stop 钩子的 JSON](https://yidu.bread333.fun/#bigger-work/stop-hook-config) | 点「复制代码」，保留缩进和换行 |
| [测试金字塔](https://yidu.bread333.fun/#agent-testing/testing-pyramid) | 点「放大」查看各层，放大后仍能选字 |
| [收录机尺寸图](https://claudedev-cn.surge.sh/#claude-blender/boombox-dimensions) | 在宽屏上沿引线查看零件尺寸，窄屏上按编号查找同一零件 |

「复制文字」按当前语言复制整张图。遇到浏览器限制剪贴板时，弹窗会选好文字供手动复制。窄屏上的密集截图按区域重排，宽表格和散点图可以横向滑动。「图中文字」保留逐组对照和原图遮挡说明。

点「保存双语图」时，浏览器会在本机排出中英双语 PNG。即使正在看原图或只读中文，保存的仍是双语。导出依赖浏览器的 SVG 和画布支持，字体、折行和下载行为会随设备变化。之前发布的固定版 PNG 可在[旧版本](https://github.com/vibe-ideas/claudedev-cn/tree/6478eaf014b77cea9213a2687ca4e24022d6e3b1/assets/bilingual)中查看。

## 阅读方法

- 首页展示最新收录的译文。文章目录默认按收录顺序排列，也可按原文发布日期选择「日期从新到旧」或「日期从旧到新」。同日文章保留收录顺序，原编号不变。浏览器会记住排序，文末的「上一篇」「下一篇」按所选顺序在整本文库中跳转。
- 按 `/` 搜索标题、作者、正文、图中文字和视频旁白。搜索结果、来源筛选和收藏沿用目录排序。回车打开第一条结果，点击其他结果也能定位原段落。
- 默认每段英文下方显示简体中文。顶部可切换「双语」「中文」「EN」。点「Aa」调整字号、打印或另存为 PDF。打印时会自动展开图译和旁白。
- 长文的「本文目录」固定在左侧，随阅读位置标出当前章节。点顶部的目录按钮可收起或展开侧栏，浏览器会记住选择。窗口窄于 1024 像素时，点顶部的列表图标打开目录，选中章节后自动关闭。
- 分享某一节时，右键或长按目录里的标题复制链接。比如[「TLA+ 规格说明」](https://yidu.bread333.fun/#agent-testing/tla-plus-specs)对应 `#agent-testing/tla-plus-specs`。搜索还能直接定位到[这一节的第一段](https://yidu.bread333.fun/#agent-testing/tla-plus-specs/p-1)。旧书签 `#agent-testing-46` 仍然有效，打开后地址栏会换成新链接。
- 部分提示词支持分别复制中英文。第 17 篇包含 8 条双语提示词，另有模型切换说明和 `CLAUDE.md` 示例。第 16、17 篇的命令、JSON 和 Python 脚本可用「复制原文」保留缩进与换行。
- 点视频封面会在新标签页打开原视频或对应的 X 原帖，需要联网，X 可能要求登录。阅读页只加载封面。
- 点书签收藏文章。首页的「继续阅读」能回到上次的位置。收藏、进度、字号和外观保存在当前浏览器中，在线版和离线版分别记录，不会在设备间同步。清除浏览器数据、使用隐私模式或移动文件可能影响记录。

## 收录范围

收录 Boris Cherny 的两组 X 帖子、两篇博客，Addy Osmani 的 12 篇 X 长文，以及 Dither 的一篇 X 长文。每篇都保留了原文入口和正文链接。

- 139 张插图中，131 张使用可选中文字的 HTML 排版，保留了 807 组可搜索的图中文字。另有两张装饰性插画和 6 张赛车渲染特写。第 1、7、16 篇中各有一张截图被界面遮挡，仅翻译可辨认的文字。
- 40 张视频封面中，20 张链接到视频直链，20 张链接到 X 原帖。第 5 篇里 Opus 4.5 和 5.6 的两段对比演示出自同一条帖子。
- 第 1 篇和第 14 篇保留了可搜索的双语旁白，时间标记根据 X 自动字幕整理，仅供对照。第 14 篇旁白与正文对沙箱的描述有差异，两处均保留原意。
- 原文的路径、纯命令和省略号沿用原样。第 10 篇的部分 YAML 示例缺少缩进，使用前请核对原始配置。

## 用项目 Skill 维护译读

仓库自带 [`claudedev-cn` Skill](.agents/skills/claudedev-cn/SKILL.md)，可用于收录新文章、修订图文、构建离线版和检查发布结果。支持项目技能的工具可在仓库内直接使用 `$claudedev-cn`，也可按 [文稿与验收步骤](.agents/skills/claudedev-cn/references/reader.md) 手动操作。

在项目根目录运行下列命令可以查看文稿统计，或核对链接是否已经收录。查重只读本地文件，原始地址和已记录的规范地址都能匹配。未命中时仍需核对原文。

```sh
node .agents/skills/claudedev-cn/scripts/reader.mjs plan
node .agents/skills/claudedev-cn/scripts/reader.mjs plan 'https://x.com/addyosmani/article/2136723307953262903'
```

其他主题可运行 `node .agents/skills/claudedev-cn/scripts/reader.mjs init --output ../readers reading-notes`，在仓库外新建 `reading-notes`。模板包含阅读器和许可，文稿、素材与部署配置留在原项目。写入首篇后，在新目录运行 `npm run build` 和 `npm run build:portable`。

## 本地构建与测试

推荐使用 Node.js 24。网页没有第三方运行时依赖。构建网页和单文件离线版只用 Node.js 标准库。`npm ci` 会安装测试和更新背景预览用的开发依赖。

```sh
git clone https://github.com/vibe-ideas/claudedev-cn.git
cd claudedev-cn
npm run build
npm ci --ignore-scripts
npm test
```

如果想只带走一个文件，运行 `npm run build:portable` 生成 `Claude译读-离线版.html`，约 50 MiB。原图、图文版和视频封面都内嵌在文件里，可以断网阅读和一键保存双语 PNG。这个文件无需提交，也不会上传到 Cloudflare。

### 更新图译

图文版在构建时写进 HTML。英文和中文都用文本节点，表格用 `table`，代码用 `pre` 和 `code`。连线、图标和形状用 CSS 或装饰性 SVG 绘制。14 张混合插图用本地底图保留原始散点、画作、游戏场景或 3D 渲染，图例、界面和说明文字另行排版。

1. 修改 `library/*.json` 中的 `rows`。在[布局入口](site/illustrations/index.mjs)中按文件名找到对应模板。模板用 `f.label(i)` 等方法读第 `i` 组文字，序号从 0 开始。若一组对应多个控件或单元格，需同步核对模板中拆开的词句、数值和代码。
2. 新增插图时，为含文字的图片登记布局和样式。构建会检查缺失的布局、越界的序号和没有编排的图译。更换宽度超过 2400 像素的混合插图后，运行 `npm run previews` 更新带有源文件摘要的 WebP 背景预览，移除不再引用的旧预览。常规修改译文无需运行这一步。
3. 运行 `npm run build` 和 `npm test`。在浏览器中对照原图检查宽屏和窄屏、三种语言、复制与 PNG 导出，再提交文稿、模板、用到的素材及 `index.html`。

| 路径 | 用途 |
| --- | --- |
| [sources.json](sources.json) | 按收录顺序排列的原文链接 |
| [library/](library/) | 每篇文章的元数据、双语段落、图译、旁白和引用 |
| [assets/](assets/) | 原图与视频封面 |
| [site/illustrations/](site/illustrations/) | 图文模板、响应式样式和背景预览 |
| [site/export.js](site/export.js) | 在浏览器中按需导出 PNG |
| [site/anchors.mjs](site/anchors.mjs) | 生成章节、段落与插图的可分享链接 |
| [site/](site/) | 内容校验、页面渲染、样式和浏览器交互 |
| [build.mjs](build.mjs) | 生成可离线打开的 `index.html` |
| [test/](test/) | 阅读器功能与静态站点验证 |
| [cloudflare/](cloudflare/) | 部署文件生成、响应头和发布脚本 |

## 纠错与贡献

欢迎[提交问题](https://github.com/vibe-ideas/claudedev-cn/issues)，附上文章链接、原句和建议译法。直接改译文时，请修改 `library/` 中对应的 JSON，运行 `npm run build` 和 `npm test`，将更新后的 `index.html` 一起提交。仅修改 HTML 会在下一次构建时被覆盖。

新增译文时先核对来源和使用许可，检查同一篇文章是否已有其他版本。在 `sources.json` 末尾追加原文链接，沿用下一个编号，更新 [文章与来源](CONTENT.md) 和相关测试。首页自动展示最后收录的一篇。

为章节、小节、插图和视频指定同篇唯一的 `anchor`，例如 `"anchor": "tla-plus-specs"`。改标题或修订译文时保留原有的 `slug`、`anchor` 和块顺序。未单独命名的段落按所在小节编号，旧式链接仍按全文块序号定位。

## 部署到 Cloudflare（可选）

原站使用 Cloudflare Workers Static Assets，允许匿名访问。站点只绑定自定义域名，关闭 workers.dev 和版本预览地址，无需 R2 或 D1。`X-Robots-Tag` 请求搜索引擎不收录页面，任何知道网址的人仍可阅读。

发布脚本会包含工作目录里的全部文章。维护现有两个站点时，先在独立目录准备好 Cloudflare 的前 16 篇，核对来源和素材清单。Surge 使用完整的 17 篇。

本地预览使用 Node.js 24 和 Wrangler 4，无需登录。在项目根目录运行以下命令，在另一个终端执行 `npm run test:cloudflare`，结束后用 Ctrl+C 停止本地服务。

```sh
npm run build:cloudflare
wrangler dev -c .cf/wrangler.json --local --ip 127.0.0.1 --port 18783 --infer-origin-from-routes=false
```

要发布自己的副本，将 [deploy.example.json](cloudflare/deploy.example.json) 复制为 `cloudflare/deploy.local.json`，填入自己的 Cloudflare 账号 ID、Worker 名和自定义域名。该文件由 Git 忽略。用 Wrangler 登录对应账号，令牌和密码不要写入项目文件。

```sh
node cloudflare/publish.mjs
```

脚本会重新构建网页，核对账号、项目名和域名，仅发布 `.cf/public/` 内的首页、插图、视频封面和响应头配置，并抽查部署结果。缺少本机配置时，发布脚本会停止。`.cf/` 可随时重新生成。

执行 `npm run build:cloudflare` 后，可用 `node --use-env-proxy test/cloudflare.mjs --online` 逐个比对线上首页和图片。未配置自定义域名时，检查对象为 [线上文库](https://yidu.bread333.fun/)。

## 许可

本项目原创的阅读器、构建工具、部署脚本和测试采用 [MIT 许可](LICENSE)。文库中的文章、译文、插图、视频封面和字幕等内容不在该许可范围内，详见[内容来源与使用说明](CONTENT.md)。本项目由社区维护，与原作者及 Anthropic 无官方隶属关系。
