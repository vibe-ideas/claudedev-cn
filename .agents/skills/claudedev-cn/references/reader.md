# 离线阅读器与增量收录

## 选定目标

`reader.mjs plan` 只读 `sources.json` 和 `library/*.json`，不导入目标项目的代码，不联网。默认在当前目录检查，`--root` 可指定另一个阅读器目录。`SKILL_DIR` 为本技能目录，`READER` 为目标文库根目录。

```sh
node "$SKILL_DIR/scripts/reader.mjs" plan 'https://example.org/article'
node "$SKILL_DIR/scripts/reader.mjs" plan --root "$READER" 'https://example.org/article'
```

- 按输入序号看结果。`existing` 给出可复用的 `slug`，`duplicate` 指向本批先前的输入，`unmatched` 只表示未匹配。`counts` 是文稿统计，不能证明页面渲染和翻译完整。`nextIndex` 只在来源与文稿对齐时可用。
- 原始链接与页面确认的 `canonical` 都参与匹配。X 的 `/i/article/…` 与 `/作者/article/…` 可能有不同数字 ID。按字符串保留两者，不能转 JS 数值。`status`、引用帖和长文先分开，检查正文、标题、原帖跳转、发布日期后再合并别名。检查普通网址的重定向和跟踪参数，保留有意义的查询与片段。若同篇更新，先比对内容，避免覆盖既有校对。
- **已有文库**。优先复用现有模板、构建和测试。多个主题分开，保护原有文稿、编号、锚点、素材和用户尚未提交的改动。先在本地工作目录准备一篇的完整材料，确认无缺再增量写入，受阻项独立报告。
- **独立文库**。运行 `node "$SKILL_DIR/scripts/reader.mjs" init --root "$READER" --output "$PARENT" reading-slug`。将 `PARENT` 设为本项目之外的输出父目录，短名换成本批主题。新目录只复制通用阅读器代码和许可，使用独立的浏览器存储前缀。不会带入文稿、图文模板、媒体、部署或旧测试。已有目录不覆盖，续译时用 `plan --root` 核对原目录。写入首篇后在新目录构建。指定其他语言或确实缺少发布日期时，按事实适配元数据、语言标记和验证，不能补造日期或填入假中文。

## 写入兼容文库

以目标项目当前 `site/collection.mjs`、`site/article.mjs` 和同类文章为准。下面是最小文稿，配套的 `sources.json` 是按序排列的 URL 字符串数组。

```json
{
  "index": 1, "slug": "reading-notes", "author": "Example Author",
  "date": "2026-01-01", "kind": "博客", "url": "https://example.org/notes",
  "title": {"en": "Reading notes", "zh": "读书笔记"},
  "blocks": [
    {"type": "heading", "anchor": "first-draft", "en": "First draft", "zh": "初稿"},
    {"type": "p", "en": "Read the guide.", "zh": "请阅读指南。", "links": [["guide", "https://example.org/guide"]]},
    {"type": "code", "en": "npm test", "prompt": true, "verbatim": "命令保留原样"}
  ]
}
```

1. 按接受的输入顺序追加来源，`library/NN-slug.json` 的 `index` 从 1 起，`url` 严格等于 `sources[index-1]`。`slug` 只用小写字母、数字和分隔短横线。可另记已确认的 `canonical`。不要按日期重排。`#slug` 标识文章。
2. 逐块录入 `p / heading / subheading / ol / ul / quote / caption / byline / card / code / rule`。文本有 `en` 和 `zh`，纯字面量才可用 `verbatim` 说明原样保留的原因并省略译文。`prompt: true` 分组提供复制。原文 `links` 和 `em` 使用按出现顺序能匹配的精确子串。关联站内文章用已存在的 `related` 或卡片 `local`，同时保留原始外链。真实表格保留表头、行列和单位，必要时增加语义化表格渲染与测试。
3. 媒体按原位置入稿。原图和封面保存到 `assets/<slug>/`，核实文件格式、真实尺寸和分辨率，排除错误页、缩略图误用和敏感 URL。视频用 `{type:"video", poster, description, url, width, height}`，不含 `file`。已核实的字幕可用 `rows: [["00:00 · English", "中文"]]`，注明自动字幕与原文差异。当前文库视频地址只支持 HTTPS 的 X 或 video.twimg.com，其他来源用带出处的外链卡片，别为此放开校验或引入播放服务。
4. 更新项目已有的 `CONTENT.md`、`README.md` 中索引、署名、数量、限制与素材使用说明。区别软件许可和文章、图片、翻译的使用范围。临时提取、登录资料、个人偏好、部署配置与缓存留在交付物之外。

## 章节与深链接

- 给每个 `heading`、`subheading`、`figure`、`video` 写简短、同篇唯一的英文 `anchor`，字符规则同 `slug`。提取主题关键词，去掉章节序号。例如 `TLA+ specs` 对应 `tla-plus-specs`，章节链接为 `#agent-testing/tla-plus-specs`。无分节短文的段落也可单独命名。
- 独立模板允许从原文标题自动生成名称，重名时追加序号。未命名的正文按章节和类型计数，例如 `#agent-testing/tla-plus-specs/p-1`。保留已发布的 `anchor`。旧链接 `#slug-N` 按全部块从 1 编号，插入、删除或重排旧块会影响已有链接和进度，改动前核查映射。
- 新旧地址都应落在同一个正文块。用旧格式进度验证「继续阅读」还原段内位置，检查目录点击、搜索、前进和后退。发布不同篇数的版本时，对照共有文章的锚点，按各站获准的清单分别构建。

## 图文布局

1. `figure` 用 `file: "assets/reading-notes/figure-01.png"`、`src`、`width`、`height` 和 `caption` 记录出处与尺寸。按阅读顺序写 `rows: [["Source text", "中文"]]`，遮挡或不确定项放 `note`。装饰图不造 `rows`，原有图注仍独立翻译。
2. 有文字的图逐张对照原图，复现版面、相对位置、颜色、字重、边框、箭头与图例。默认展示 HTML，标签用真实文本节点，代码用 `pre/code`，表格用 `table`。线条、图形可用装饰性 SVG。混合图仅在不含文字的区域复用底图，窄屏按逻辑分区重排，超宽表格局部滚动。不靠位图烘字、透明覆字或只在图下列翻译代替排版。
3. 查看 `site/illustrations/index.mjs`，将布局模块加入 `layouts`，样式文件名加入 `styles`。独立模板的 `layouts` 导出在同目录的 `layouts.mjs`。例如 `reading-notes/01` 对应上面的文件。使用 `html.mjs` 中的 `panel`、`box`、`f.label(i)`、`pair`、`code`、`listing`、`artwork`。序号从 0 开始，保留 `f.check()` 校验所有组都编排过。拆分成多个单元格时另核对每个数字、原译、换行及复制结果。外来文字始终转义。
4. 仅在混合图需要超宽底图时运行 `npm run previews` 生成带源文件摘要的预览，按项目依赖使用 `sharp`。独立模板未安装该可选依赖。图文版保持可选择和搜索，原图与放大视图都可回看。保存按钮只在点击时生成双语 PNG，单语或原图模式下也导出双语，不预生成第二套图。

## 构建和验收

- 在目标根目录用 Node.js 22+ 运行 `npm run build` 和 `npm run build:portable`。完整构建需检查缺篇、重复、链接、媒体和图文布局。`index.html` 连同 `assets/` 可直接打开，单文件版移到无素材的目录单独验证。不要手改生成页。重新运行 `plan --root` 比对增量和清单。
- 现有文库按需要 `npm ci --ignore-scripts` 后运行 `npm test`。新增内容时检查 `test/reader.cjs`、`test/portable.mjs` 和 `test/cloudflare.mjs` 中的篇数、媒体数、末篇与相邻导航断言。用已核实的真实增量更新预期，保留对旧篇的覆盖，补新特例。独立目录若无原项目测试套件，只报告实际运行的检查。
- 断网实测目录版与单文件版，核对首尾、原图、链接、三种阅读模式、全文和图内搜索、书签及阅读位置。搜索命中图译行时应展开「图中文字」定位，命中仅在 HTML 图内出现的内容时应切回图文版。至少两个章节时，宽屏（当前阈值 1024px）验证左侧固定、滚动高亮、点击定位、收起再重开。窄屏验证顶部入口、选章自动关闭、重新打开时的高亮和横向溢出。短帖不显示空目录。
- 图文检查桌面和手机的可读性、鼠标选字、原图往返、放大、按当前语言复制、表格粘贴、代码空白、双语 PNG 导出。逐项比对布局和数字。视频只显示封面，点击才跳回来源。区分自动统计、浏览器抽查与逐图复核，不用构建成功替代内容核验。

## 仅在已授权时发布

只在用户已授权的仓库、域名及内容范围内同步。先核实来源使用条件、当前分支、远端、部署目标和已有访问设置。现有公开静态站延续免访问码，视频仍走原始链接，不新增存储、评论服务或访问层。私有资料只留本地。

沿用项目说明。包含对应发布脚本的 Cloudflare 文库先运行 `npm run build:cloudflare`，用 `wrangler dev -c .cf/wrangler.json --local --ip 127.0.0.1 --port 18783 --infer-origin-from-routes=false` 启动本地预览，运行 `npm run test:cloudflare` 后停止本次预览。检查提交清单，仅推送已授权的文稿、素材、布局、说明、测试及跟踪的生成页，不带私有配置与单文件包。核对远端提交。按现有流程执行 `node cloudflare/publish.mjs`，再用 `node --use-env-proxy test/cloudflare.mjs --online` 做完整线上检查（需支持该参数的 Node.js）。匿名打开新文章深链、原图和旧入口。分别报告本地、Git 和实际部署的结果。
