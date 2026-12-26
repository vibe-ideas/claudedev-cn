import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createReader } from './standalone.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));

// Use both the submitted URL and confirmed canonical link. On X those IDs
// may differ. Keep all digits and never infer that a post is an article.
function key(value) {
  if (typeof value !== 'string' || !/^https?:\/\/\S+$/i.test(value))
    throw new Error('仅接受 HTTP(S) 文章链接');
  const url = new URL(value);
  if (url.username || url.password) throw new Error('请使用不含凭证的有效链接');
  if (/^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/.test(url.host)) {
    const match = /^\/(?:\w+|i\/web)\/(article|status)\/(\d+)\/?$/.exec(url.pathname);
    if (match) return 'x/' + match[1] + '/' + match[2];
  }
  // Fragments and query parameters can identify different articles on other sites.
  return url.href;
}

function inventory(root) {
  const sources = read(join(root, 'sources.json'));
  const library = join(root, 'library');
  const docs = readdirSync(library).filter(name => name.endsWith('.json'))
    .map(name => read(join(library, name))).sort((a, b) => a.index - b.index);
  if (!Array.isArray(sources) || sources.length !== docs.length)
    throw new Error('来源与文稿数量不一致，请先核对缺篇或未完成的批次');
  const known = new Map();
  const slugs = new Set();
  for (const [i, doc] of docs.entries()) {
    if (doc.index !== i + 1 || doc.url !== sources[i] || !doc.slug || slugs.has(doc.slug)
      || !Array.isArray(doc.blocks) || !doc.blocks.length)
      throw new Error('请核对第 ' + (i + 1) + ' 篇的编号、来源、slug 和正文');
    slugs.add(doc.slug);
    for (const url of new Set([doc.url, doc.canonical || doc.url])) {
      const id = key(url);
      const other = known.get(id);
      if (other && other.index !== doc.index)
        throw new Error('来源别名冲突，请核对第 ' + other.index + '、' + doc.index + ' 篇');
      known.set(id, {index: doc.index, slug: doc.slug});
    }
  }
  const blocks = docs.flatMap(doc => doc.blocks);
  const figures = blocks.filter(b => b.type === 'figure');
  const videos = blocks.filter(b => b.type === 'video');
  const rows = items => items.reduce((n, b) => n + (b.rows?.length || 0), 0);
  return {
    known, nextIndex: docs.length + 1,
    counts: {
      articles: docs.length, blocks: blocks.length, figures: figures.length,
      figuresWithText: figures.filter(b => b.rows?.length).length, figureRows: rows(figures),
      videos: videos.length, transcriptRows: rows(videos),
    }
  };
}

function plan(root, urls) {
  const {known, nextIndex, counts} = inventory(root);
  const seen = new Map();
  const inputs = urls.map((url, i) => {
    const input = i + 1;
    const id = key(url);
    const entry = known.get(id);
    if (entry) return {input, status: 'existing', ...entry};
    if (seen.has(id)) return {input, status: 'duplicate', firstInput: seen.get(id)};
    seen.set(id, input);
    return {input, status: 'unmatched'};
  });
  return {counts, nextIndex, inputs};
}

try {
  const {values, positionals: [command, ...args]} = parseArgs({
    allowPositionals: true, options: {root: {type: 'string'}, output: {type: 'string'}}
  });
  const root = resolve(values.root || '.');
  let result;
  if (command === 'plan' && !values.output) result = plan(root, args);
  else if (command === 'init' && args.length === 1 && values.output) {
    result = createReader({readerRoot: root, outputRoot: resolve(values.output)}, args[0]);
  } else throw new Error('reader.mjs plan [--root DIR] [URL ...] | init [--root DIR] --output DIR SLUG');
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
