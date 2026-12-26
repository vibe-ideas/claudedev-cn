import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = path => readFileSync(resolve(root, path), 'utf8');
export const sources = JSON.parse(read('sources.json'));
const web = /^https?:\/\/[^\s]+$/;
const types = ['p', 'ol', 'ul', 'heading', 'subheading', 'quote', 'caption', 'code', 'figure', 'video', 'card', 'rule', 'byline'];

function checkText({ en, zh, verbatim }, label) {
  assert(en?.trim(), label + ' 缺少原文');
  if (verbatim) {
    assert(!zh && typeof verbatim === 'string', label + ' 须说明原样保留的原因');
    return;
  }
  assert(zh?.trim() && /\p{Script=Han}/u.test(zh), label + ' 缺少中文译文');
  assert(!en.includes('显示更多') && !zh.includes('待翻译'), label + ' 疑似截断');
}

export function validate(article) {
  const { index, slug, title, author, date, url, kind, blocks } = article;
  assert(Number.isInteger(index) && index > 0 && index <= sources.length, slug);
  assert.equal(url, sources[index - 1], slug + ' 来源与清单不符');
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), slug);
  assert(author && kind && /^\d{4}-\d\d-\d\d$/.test(date), slug);
  checkText(title, slug);
  assert(blocks?.length, '无正文 ' + slug);
  for (const [i, b] of blocks.entries()) {
    const label = slug + ' #' + (i + 1);
    assert(types.includes(b.type), label + ' 未知类型 ' + b.type);
    for (const link of [b.src, b.url, b.original, ...(b.links || []).map(l => l[1])]) {
      if (link !== undefined) assert(web.test(link), label + ' 无效链接 ' + link);
    }
    if (['figure', 'video'].includes(b.type)) {
      assert(b.src || b.url, label + ' 缺少媒体出处');
      if (b.type === 'figure') assert(b.file, label + ' 缺少本地图');
      if (b.type === 'video') {
        assert(!b.file && b.poster && b.description?.trim(), label + ' 视频只需本地封面、描述和原视频链接');
        const href = new URL(b.url || b.src);
        assert(href.protocol === 'https:' && ['x.com', 'video.twimg.com'].includes(href.host), label + ' 请检查原视频地址');
      }
      for (const path of [b.file, b.poster].filter(Boolean)) {
        assert(/^assets\/[\w./-]+\.(?:jpe?g|png|webp|gif)$/.test(path) && !path.includes('..'), label + ' 图片路径错误');
        assert(statSync(resolve(root, path)).size > 0, label + ' 媒体文件为空');
      }
      for (const [en, zh] of b.rows || []) checkText({ en, zh }, label + ' 图译');
    } else if (b.type !== 'rule') {
      checkText(b, label);
      if (b.type === 'card') assert(b.url, label + ' 卡片没有目标链接');
      let start = 0;
      for (const [part] of b.links || []) {
        const at = b.en.indexOf(part, start);
        assert(part && at > -1, label + ' 链接文本不匹配 ' + part);
        start = at + part.length;
      }
    }
  }
}

export function loadCollection() {
  const docs = readdirSync(resolve(root, 'library'))
    .filter(file => file.endsWith('.json'))
    .map(file => JSON.parse(read('library/' + file)))
    .sort((a, b) => a.index - b.index);
  for (const d of docs) validate(d);
  for (const key of ['index', 'slug', 'url']) {
    assert.equal(new Set(docs.map(d => d[key])).size, docs.length, key + ' 重复');
  }
  assert.equal(new Set(sources).size, sources.length, '来源重复');
  return docs;
}
