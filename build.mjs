import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadCollection, sources, root, read } from './site/collection.mjs';
import { styles } from './site/illustrations/index.mjs';
import { portablePage } from './site/portable.mjs';
import { renderArticle, esc, icon, bookmark, serial, dateLabel, external } from './site/article.mjs';
import { plate, brand } from './site/art.mjs';

const docs = loadCollection();
const bySlug = new Map(docs.map(doc => [doc.slug,doc]));
// The newest translation is appended so existing numbers and reading links stay stable.
const featured = docs.at(-1);
const categories = [...new Set(docs.map(d => d.kind))];
const pending = sources.flatMap((url,i) => docs.some(d => d.index === i+1) ? [] : [{index:i+1,url}]);
if (pending.length && process.argv.includes('--complete')) {
  throw new Error('缺少来源 ' + pending.map(p => p.index).join(', '));
}
const listRow = d => `<li class="entry" data-entry="${d.slug}" data-kind="${esc(d.kind)}">
  <a class="entry-main" href="#${d.slug}">
    <span class="num">${serial(d.index)}</span>
    <div class="entry-text"><h3>${esc(d.title.zh || d.title.en)}</h3><div class="subtitle" lang="en">${esc(d.title.en)}</div>
      <div class="snippet" hidden></div></div>
    <span class="author">${esc(d.author)}</span>
    <span class="kind">${esc(d.kind)}</span>
    <time datetime="${d.date}">${dateLabel(d.date)}</time>
    <span class="read-state" hidden></span>
  </a>${bookmark(d.slug)}
</li>`;
const modes = [['both','双语'],['zh','中文'],['en','EN']];
const button = (name, label, action) => `<button class="plain" data-action="${action}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
const html = `<!DOCTYPE html>
<html lang="zh-CN" data-mode="both">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; media-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'">
<title>Claude 译读 · 中英双语文库</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(brand.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('currentColor','#d34e28'))}">
<style>${read('site/style.css')}</style>
<style id="illustration-styles">${styles.map(name=>read('site/illustrations/'+name+'.css')).join('\n')}</style>
<script>document.documentElement.classList.add('js');try{const theme=localStorage.getItem('yidu:theme'); if(theme) document.documentElement.dataset.theme=theme;}catch{}</script>
</head>
<body>
${read('site/symbols.svg')}
<header class="masthead">
  <div class="wrap bar">
    <a class="brand" href="#home" aria-label="Claude 译读首页">${brand}<span>Claude <b>译读</b></span></a>
    <div class="library-tools tools">
      <a href="#library" class="navlink">文章目录</a>
      <button class="plain saved" data-action="saved" aria-pressed="false">${icon('save')} <span>我的收藏</span></button>
    </div>
    <div class="reading-tools tools">
      <a href="#library" class="back" aria-label="返回文章目录">${icon('arrow')} <span>文章列表</span></a>
      <button type="button" data-action="chapters" aria-label="本文目录" title="本文目录" hidden>${icon('chapters')}<span>目录</span></button>
      <div class="modes" role="group" aria-label="阅读语言">${modes.map(([mode,name])=> `<button data-mode="${mode}" aria-pressed="${mode==='both'}">${name}</button>`).join('')}</div>
      <div class="type-tools">
        <button class="plain" data-action="typography" aria-expanded="false" aria-controls="type-panel" title="排版与打印" aria-label="排版与打印">Aa</button>
        <div id="type-panel" hidden>
          <div>字号 ${button('minus','缩小字号','smaller')}<output id="size">19</output>${button('plus','放大字号','larger')}</div>
          <button class="plain" data-action="print">${icon('print')} 打印或存为 PDF</button>
        </div>
      </div>
      ${bookmark('current')}
    </div>
    <button class="plain theme" data-action="theme" aria-label="切换明暗主题" title="切换明暗主题">${icon('moon')}${icon('sun')}</button>
  </div>
  <div id="progress"></div>
</header>
<main>
  <div id="home" class="wrap">
    <section class="hero" aria-label="选读">
      <div class="hero-text">
        <div class="eyebrow"><span>最新译文</span><i></i>LATEST TRANSLATION</div>
        <h1><a href="#${featured.slug}">${esc(featured.title.zh)}</a></h1>
        <p lang="en">${esc(featured.title.en)}</p>
        <div class="by">${esc(featured.author)} <i></i> ${dateLabel(featured.date)}</div>
        <a class="primary" href="#${featured.slug}">开始阅读 ${icon('arrow')}</a>
      </div>
      <a href="#${featured.slug}" class="art" aria-label="阅读《${esc(featured.title.zh)}》" tabindex="-1">${plate()}</a>
    </section>
    <section id="library" aria-label="文章目录">
      <div class="resume" hidden><a href="#"><span>继续阅读</span><b></b><small></small>${icon('arrow')}</a></div>
      <div class="lib-heading">
        <h2>文章目录 <span id="count" aria-live="polite">${docs.length} 篇</span></h2>
        <div class="filters" role="group" aria-label="按来源筛选"><button data-filter="" aria-pressed="true">全部</button>
          ${categories.length > 1 ? categories.map(c=>`<button data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('') : ''}
        </div>
        <label class="sort" title="按收录顺序或原文发布日期排序">${icon('sort')}
          <select id="sort-order" aria-label="文章排序" autocomplete="off">
            <option value="collection">收录顺序</option>
            <option value="newest">日期从新到旧</option>
            <option value="oldest">日期从旧到新</option>
          </select>
        </label>
        <div class="search">${icon('search')}<input id="query" type="search" aria-label="搜索标题、作者和全文" placeholder="搜索标题、作者和全文" autocomplete="off"><kbd>/</kbd></div>
      </div>
      <ol class="entries">${docs.map(listRow).join('\n')}</ol>
      <div id="empty" hidden><p></p><button data-action="clear">查看全部文章</button></div>
    </section>
    ${pending.length ? `<details class="pending"><summary>尚未收录的原文 · ${pending.length} 个链接</summary>
      ${pending.map(p=>external(p.url, serial(p.index) + '　' + esc(p.url) + icon('external'))).join('')}</details>` : ''}
    <footer class="imprint"><span>Claude 译读 <i>/</i> 中英对照</span><span>原文及配图版权归原作者所有 · 仅供个人阅读</span></footer>
  </div>
  <div id="reader">
    ${docs.map((d,i)=>renderArticle(d,docs[i-1],docs[i+1],bySlug)).join('\n')}
    ${button('top','回到文首','top')}
  </div>
</main>
<dialog id="outline" class="popup toc" aria-labelledby="outline-label">
  <header><b id="outline-label">本文目录</b>${button('close','关闭本文目录','dismiss')}</header>
  <nav></nav>
</dialog>
<dialog id="manual-copy" class="popup" aria-labelledby="copy-label">
  <header><b id="copy-label">请手动复制选中的文字</b>${button('close','关闭','dismiss')}</header>
  <textarea readonly aria-label="待复制的文字"></textarea>
</dialog>
<dialog id="viewer" aria-label="查看插图">
  <div class="viewer-tools"><span class="viewer-title"></span><div class="viewer-options"></div>
    <button data-action="zoom">原始尺寸</button>${button('close','关闭图片','close')}</div>
  <div class="viewer-status" role="status" aria-live="polite"></div>
  <div class="stage"></div>
</dialog>
<div role="status" id="feedback" aria-live="polite"></div>
<script>${read('site/export.js')}
${read('site/app.js')}</script>
</body>
</html>
`;

const portable = process.argv.includes('--portable');
const filename = portable ? 'Claude译读-离线版.html' : 'index.html';
writeFileSync(resolve(root, filename), portable ? portablePage(html, docs) : html);
console.log(filename);
console.log(`已构建 ${docs.length}/${sources.length} 篇 · ${docs.flatMap(d => d.blocks).length} 个正文与媒体块`);
