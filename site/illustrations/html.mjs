import assert from 'node:assert/strict';

export const escape = (s = '') => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

// All words live in real text nodes. Decorations never enter the clipboard,
// search index or reading order. Language-neutral tokens survive both modes.
export function pair(en, zh, cls = '') {
  assert(en?.trim(), '插图缺少原文');
  const english = escape(en).replace(/\[\[(.+?)\]\]/g,'<em>$1</em>');
  if (!zh || en === zh) return `<span class="ink keep ${cls}">${english}</span>`;
  return `<span class="ink ${cls}"><span lang="en">${english}</span><span lang="zh-CN">${escape(zh)}</span></span>`;
}

export const translation = zh => `<span class="ink translation-note"><span lang="zh-CN">${escape(zh)}</span></span>`;
export const fixed = (s, cls) => pair(s, null, cls);
export const box = (cls, body) => `<div class="${cls}">${body}</div>`;
export const repeat = (count, make) => Array.from({length:count}, (_,i)=>make(i)).join('');
export const drawing = (w, h, body, cls='') => `<svg class="ink-art ${cls}" aria-hidden="true" ${cls==='board-branches'||cls==='ship-wires'?'preserveAspectRatio="none" ':''}viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const path = (d, attrs='') => `<path d="${d}" ${attrs}/>`;
export const dot = (x, y, r, color='currentColor') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
export const decoration = (cls, body='') => `<div aria-hidden="true" class="${cls}">${body}</div>`;
export const arrow = (cls='') => decoration('ink-arrow '+cls);
export const panel = (name, content) => box('sheet '+name,content);

// A group may be split across several labels, controls or table cells.
// Fail a build when the source grows without updating its layout.
export function labels(block) {
  const seen = new Set();
  function row(i) {
    assert(block.rows[i], block.file+' 缺少第 '+(i+1)+' 组图译');
    seen.add(i);
    return block.rows[i];
  }
  return {
    block, row,
    en: i => row(i)[0], zh: i => row(i)[1],
    label: (i, cls, english, chinese) => {
      const [en,zh] = row(i);
      return pair(english ?? en, chinese ?? zh, cls);
    },
    check() {
      assert.equal(seen.size,block.rows.length,block.file+' 未编排的图译序号 '+
        block.rows.map((_,i)=>i).filter(i=>!seen.has(i)).join(', '));
    }
  };
}

// A code block is separate from translated explanations. No line numbers,
// prompts or rulers become part of the copied command.
export function code(source, cls='') {
  return box('ink-snippet '+cls,`<button type="button" class="copy-code" aria-label="复制这段代码">复制代码</button><pre class="ink keep"><code>${escape(source)}</code></pre>`);
}

// Use an unlabelled part of the original artwork (a photograph, for instance)
// as a CSS viewport. Never flatten the HTML type into a bitmap.
export function artwork(b, x, y, w, h, cls='') {
  const percent = n => +((n*100).toFixed(4))+'%';
  const pos = (start, size, length) => size===length ? '0%' : percent(start/(length-size));
  return `<div class="ink-photo ${cls}" aria-hidden="true" style="aspect-ratio:${w}/${h};background-size:${percent(b.width/w)} auto;background-position:${pos(x,w,b.width)} ${pos(y,h,b.height)}"></div>`;
}

// Explicit line groups keep the source's indentation and diff colours.
// A selection across two groups includes exactly one newline.
export function listing(groups, cls='', copy=true) {
  const lines=groups.map(([kind,s])=>`<span class="syntax-${kind}">${escape(s)}</span>`).join('\n');
  return box('ink-snippet listing '+cls,
    (copy?'<button type="button" class="copy-code" aria-label="复制这段代码">复制代码</button>':'')+
    `<pre class="ink keep"><code>${lines}</code></pre>`);
}
