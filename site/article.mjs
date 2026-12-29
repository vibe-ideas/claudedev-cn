import { downloadName, hasText } from './figures.mjs';
import { blockAnchors } from './anchors.mjs';
import { escape as esc } from './illustrations/html.mjs';
import { illustration } from './illustrations/index.mjs';
export { esc };

export function icon(name) {
  return `<svg class="icon i-${name}" aria-hidden="true"><use href="#${name}"/></svg>`;
}

export function external(url, text, cls = '') {
  return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
}

export const serial = n => String(n).padStart(2, '0');
export const dateLabel = date => date.replaceAll('-', '.');
export const bookmark = slug => `<button type="button" class="save-btn plain" data-save="${slug}" aria-label="收藏文章" title="收藏文章" aria-pressed="false">${icon('save')}</button>`;

// Keep a source link intact even when only part of its label is emphasized.
function rich({ en, em = [], links = [] }) {
  if (!em.length && !links.length) return esc(en);
  const marks = [];
  let from = 0;
  for (const [tag, part] of em) {
    if (!part) continue;
    const start = en.indexOf(part, from);
    if (start === -1) continue;
    from = start + part.length;
    marks.push({ start, end: from, tag: ({ B: 'strong', STRONG: 'strong', CODE: 'code', S: 's' })[tag] || 'em' });
  }
  function format(start, end) {
    let result = '';
    for (const mark of marks) {
      if (mark.end <= start || mark.start >= end) continue;
      const left = Math.max(start, mark.start);
      const right = Math.min(end, mark.end);
      result += esc(en.slice(start,left)) + `<${mark.tag}>${esc(en.slice(left,right))}</${mark.tag}>`;
      start = right;
    }
    return result + esc(en.slice(start,end));
  }
  let cursor = 0, html = '';
  for (const [part, url] of links) {
    const start = en.indexOf(part, cursor);
    html += format(cursor,start) + external(url,format(start,start+part.length));
    cursor = start + part.length;
  }
  return html + format(cursor,en.length);
}

function textPair(b) {
  const notes = (b.links || []).map(([label, url], i) =>
    external(url, `<span title="${esc(label)}">[${i+1}]</span>`)
  ).join(' ');
  const original = b.type === 'code' ? `<code>${rich({...b, em:b.em?.filter(([tag]) => tag !== 'CODE')})}</code>` : rich(b);
  const cnLinks = notes ? `<span class="linknotes"> ${notes}</span>` : '';
  // Keep source line endings intact without writing trailing spaces in generated HTML.
  return `<span lang="en" class="${b.verbatim ? 'literal' : 'en'}">${original.replace(/ (?=\n)/g,'&#32;')}</span>` +
    (b.zh ? `<span lang="zh-CN" class="zh">${esc(b.zh)}${cnLinks}</span>` : '');
}

function transcriptRow(en, zh, video) {
  const stamp = video && /^(\d\d):(\d\d) · (.+)$/s.exec(en);
  let original = esc(en);
  if (stamp) {
    const time = stamp[1] + ':' + stamp[2];
    const seconds = Number(stamp[1])*60 + Number(stamp[2]);
    original = `<time class="stamp" datetime="PT${seconds}S">${time}</time><span> · ${esc(stamp[3])}</span>`;
  }
  return `<div><dt lang="en">${original}</dt><dd lang="zh-CN">${esc(zh)}</dd></div>`;
}

function media(b, n) {
  const video = b.type === 'video';
  const text = b.description || b.caption || b.alt || '插图 ' + n;
  const typeset = hasText(b);
  const dims = b.width && b.height ? ` width="${b.width}" height="${b.height}"` : '';
  const href = b.url || b.src;
  const src = typeset ? '' : ` src="${esc(video ? b.poster : b.file)}"`;
  const image = `<img${src} alt="${esc(text)}" loading="lazy"${dims}>`;
  const tools = typeset ? `<div class="figure-tools">
    <div class="figure-switch" role="group" aria-label="插图版本">
      <button type="button" data-image="text" aria-pressed="true">图文版</button>
      <button type="button" data-image="original" data-original="${esc(b.file)}" aria-pressed="false">原图</button>
    </div>
    <button type="button" class="copy-figure" title="按当前阅读语言复制图中文字" aria-label="复制图中文字 · ${esc(text)}">${icon('copy')}复制<span>文字</span></button>
    <button type="button" class="open-image" aria-label="放大查看 · ${esc(text)}">${icon('expand')}放大</button>
    <button type="button" class="save-image" data-filename="${esc(downloadName(b))}" aria-label="保存双语图 PNG · ${esc(text)}">${icon('download')}保存<span>双语图</span></button>
  </div>` : '';
  const action = href.startsWith('https://x.com/') ? '在 X 看原视频' : '查看原视频';
  const label = b.postLabel ? esc(b.postLabel) + ' · ' + action : action;
  const body = video
    ? external(href, image + `<span class="watch">${icon('play')}${label}${icon('external')}</span>`, 'online-video')
    : (typeset ? illustration(b) : '') +
      `<button class="zoom"${typeset?' hidden':''} aria-label="放大图片 · ${esc(text)}">${image}${icon('expand')}</button>`;
  const details = b.rows?.length ? `<details class="translation"><summary>${video ? '双语旁白' : '图中文字'} · ${esc(video ? text : b.caption)}</summary>
    <dl>${b.rows.map(([en,zh]) => transcriptRow(en,zh,video)).join('')}</dl>
    ${b.note ? `<p>${esc(b.note)}</p>` : ''}</details>` : '';
  const source = video ? '' : external(href, (typeset ? '图片来源' : '原图') + icon('external'), 'media-source');
  const caption = (details || (b.note ? `<span>${esc(b.note)}</span>` : '')) + source;
  return tools + body + (caption ? `<figcaption>${caption}</figcaption>` : '');
}

function renderBlocks(d, bySlug) {
  let list = '', visualCount = 0;
  const out = [];
  const chapters = [];
  const anchors = blockAnchors(d);
  for (const [i,b] of d.blocks.entries()) {
    const id = anchors[i];
    const type = b.type;
    const requested = ['ol','ul'].includes(type) ? type : '';
    if (requested !== list || b.restart) {
      if (list) out.push(`</${list}>`);
      list = requested;
      if (list) out.push(`<${list}${list === 'ol' && b.start ? ` start="${Number(b.start)}"` : ''}>`);
    }
    if (type === 'rule') {
      out.push('<hr>');
      continue;
    }
    if (b.prompt && !d.blocks[i-1]?.prompt) {
      const literal = b.type === 'code' && b.verbatim && !d.blocks[i+1]?.prompt;
      const controls = literal
        ? '<button data-copy="literal">复制原文</button>'
        : '<button data-copy="en">复制英文</button><button data-copy="zh">复制中文</button>';
      const label = b.language ? '原帖标注 · ' + esc(b.language) : esc(b.copyLabel || 'PROMPT');
      out.push(`<section class="prompt-set"><div class="copy-tools"><span>${label}</span>
        ${controls}</div>`);
    }
    const tag = ({ heading: 'h2', subheading: 'h3', ol: 'li', ul: 'li', quote: 'blockquote', figure: 'figure', video: 'figure', code: 'pre', card: 'div' })[type] || 'p';
    let content;
    if (type === 'figure' || type === 'video') content = media(b, ++visualCount);
    else if (type === 'card') content = external(b.url, textPair(b) + icon('external'), 'link-card') +
      (b.local ? `<a class="local-version" href="#${esc(b.local)}">阅读站内译文 ${icon('arrow')}</a>` : '');
    else content = (b.by ? `<span class="byline">@${esc(b.by)}</span>` : '') + textPair(b) +
      (b.url ? external(b.url, '原帖' + icon('external'),'post-ref') : '');
    for (const ref of b.related || []) {
      const other = bySlug.get(ref);
      if (!other) throw new Error(id + ' 缺少关联文章 ' + ref);
      content += `<a class="local-version" href="#${other.slug}">站内相关 · ${esc(other.title.zh)} ${icon('arrow')}</a>`;
    }
    // Native fragment targets keep old bookmarks working even without JavaScript.
    const legacy = `<span class="legacy-anchor" id="${d.slug}-${i+1}" aria-hidden="true"></span>`;
    out.push(`<${tag} class="unit ${type}${b.promptTitle ? ' prompt-title' : ''}" id="${id}">${legacy}${content}</${tag}>`);
    if (b.prompt && !d.blocks[i+1]?.prompt) out.push('</section>');
    if (type === 'heading' || type === 'subheading') {
      chapters.push(`<a href="#${id}" class="${type}">${textPair({en:b.en,zh:b.zh,verbatim:b.verbatim})}</a>`);
    }
  }
  if (list) out.push(`</${list}>`);
  const toc = chapters.length > 1 ? `<details class="toc" id="${d.slug}-toc">
    <summary>${icon('chapters')} 本文目录 <span>${chapters.length}</span></summary>
    <nav aria-label="本文目录">
      <button type="button" data-action="beginning"><span class="zh">文首</span><span class="en" lang="en">Beginning</span></button>
      ${chapters.join('')}
    </nav>
  </details>` : '';
  return toc + '<div class="body">' + out.join('\n') + '</div>';
}

export function renderArticle(d, prev, next, bySlug) {
  const crossLink = (doc, direction) => {
    const target = doc ? `href="#${doc.slug}"` : 'hidden';
    return `<a ${target}><small>${direction}</small><span>${doc ? esc(doc.title.zh || doc.title.en) : ''}</span></a>`;
  };
  return `<article class="story" data-index="${d.index}" data-kind="${esc(d.kind)}" id="${d.slug}" tabindex="-1">
    <header>
      <div class="eyebrow"><span>№ ${serial(d.index)}</span> ${esc(d.kind)}</div>
      <h1>${textPair(d.title)}</h1>
      <div class="metadata"><b>${esc(d.author)}</b><time datetime="${d.date}">${dateLabel(d.date)}</time>
        ${external(d.url, '查看原文' + icon('external'), 'source')}</div>
      ${d.note ? `<aside class="editor-note">${esc(d.note)}</aside>` : ''}
    </header>
    ${renderBlocks(d, bySlug)}
    <footer>
      <div class="endmark" aria-hidden="true">✳</div>
      <nav class="neighbors">${crossLink(prev,'上一篇')}${crossLink(next,'下一篇')}</nav>
      <a href="#library" class="back">${icon('arrow')} 返回文章目录</a>
    </footer>
  </article>`;
}
