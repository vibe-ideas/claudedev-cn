# Claude 译读

[在线阅读](https://yidu.bread333.fun/) · [下载离线版与源码](https://github.com/vibe-ideas/claudedev-cn/archive/refs/heads/main.zip) · [文章与来源](CONTENT.md)

中英逐段对照阅读 Boris Cherny 和 Addy Osmani 写的 16 篇文章与帖子，主题包括 Claude Code、编程智能体、测试和团队协作。可以从[《我现在怎么用 Claude Code》](https://yidu.bread333.fun/#claude-code-today)或[《如何把更大的任务交给 Claude Code》](https://yidu.bread333.fun/#bigger-work)读起。

**离线阅读**只需解压上方的 ZIP，双击根目录里的 `index.html`。换电脑时将它和同级的 `assets/` 文件夹一起复制，约 29 MiB。阅读、搜索和查看图译都无需安装软件或启动服务。

## 阅读方法

- 首页展示最新译文，目录按收录顺序排列 16 篇文章。按 `/` 搜索标题、作者、正文、图中文字和视频旁白。回车打开第一条结果，点击其他结果也能定位原段落。
- 默认每段英文下方显示简体中文。顶部可切换「双语」「中文」「EN」。点「Aa」调整字号、打印或另存为 PDF。打印时会自动展开图译和旁白。
- 长文开头有「本文目录」。往下读时，点右下角的列表图标切换章节。部分提示词支持分别复制中英文。第 16 篇的命令和 JSON 可用「复制原文」保留缩进与换行。
- 点插图放大，展开「图中文字」核对原文和翻译。点视频封面会在新标签页打开原视频或对应的 X 原帖，需要联网，X 可能要求登录。阅读页只加载封面。
- 点书签收藏文章。首页的「继续阅读」能回到上次的位置。收藏、进度、字号和外观保存在当前浏览器中，在线版和离线版分别记录，不会在设备间同步。清除浏览器数据、使用隐私模式或移动文件可能影响记录。

## 收录范围

收录 Boris Cherny 的两组 X 帖子、两篇博客和 Addy Osmani 的 12 篇 X 长文。每篇都保留了原文入口和正文链接。

- 125 张插图中，123 张附有图译，另两张是装饰性插画。第 1、7、16 篇中各有一张截图被界面遮挡，仅翻译可辨认的文字。
- 32 张视频封面中，20 张链接到视频直链，12 张链接到 X 原帖。第 5 篇里 Opus 4.5 和 5.6 的两段对比演示出自同一条帖子。
- 第 1 篇和第 14 篇保留了可搜索的双语旁白，时间标记根据 X 自动字幕整理，仅供对照。第 14 篇旁白与正文对沙箱的描述有差异，两处均保留原意。
- 原文的路径、纯命令和省略号沿用原样。第 10 篇的部分 YAML 示例缺少缩进，使用前请核对原始配置。

## 本地构建与测试

推荐使用 Node.js 24。阅读器本身没有第三方运行时依赖。构建只需要 Node.js 标准库，`npm ci` 安装的是测试所用的 jsdom 及其依赖。

```sh
git clone https://github.com/vibe-ideas/claudedev-cn.git
cd claudedev-cn
npm run build
npm ci --ignore-scripts
npm test
```

| 路径 | 用途 |
| --- | --- |
| [sources.json](sources.json) | 按收录顺序排列的原文链接 |
| [library/](library/) | 每篇文章的元数据、双语段落、图译、旁白和引用 |
| [assets/](assets/) | 插图与视频封面 |
| [site/](site/) | 内容校验、页面渲染、样式和浏览器交互 |
| [build.mjs](build.mjs) | 生成可离线打开的 `index.html` |
| [test/](test/) | 阅读器功能与静态站点验证 |
| [cloudflare/](cloudflare/) | 部署文件生成、响应头和发布脚本 |

## 纠错与贡献

欢迎[提交问题](https://github.com/vibe-ideas/claudedev-cn/issues)，附上文章链接、原句和建议译法。直接改译文时，请修改 `library/` 中对应的 JSON，运行 `npm run build` 和 `npm test`，将更新后的 `index.html` 一起提交。仅修改 HTML 会在下一次构建时被覆盖。

新增译文时先核对来源和使用许可，检查同一篇文章是否已有其他版本。在 `sources.json` 末尾追加原文链接，沿用下一个编号，更新 [文章与来源](CONTENT.md) 和相关测试。首页自动展示最后收录的一篇。保留已有文章的 `slug` 和内容块顺序，便于旧书签和阅读进度继续定位原段落。

## 部署到 Cloudflare（可选）

线上使用 Cloudflare Workers Static Assets，允许匿名访问。站点只绑定自定义域名，关闭 workers.dev 和版本预览地址，无需 R2 或 D1。`X-Robots-Tag` 请求搜索引擎不收录页面，任何知道网址的人仍可阅读。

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
