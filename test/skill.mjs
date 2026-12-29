import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { loadCollection, root } from '../site/collection.mjs';
import { blockAnchors } from '../site/anchors.mjs';

const cli = join(root, '.agents/skills/claudedev-cn/scripts/reader.mjs');
const run = (cwd, ...args) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8'});
function ok(result) {
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
const invoke = (cwd, ...args) => JSON.parse(ok(run(cwd, cli, ...args)));
function reject(result, reason) {
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, reason);
}
function workspace(t) {
  const work = join(root, '.work');
  mkdirSync(work, {recursive: true});
  const dir = mkdtempSync(join(work, 'skill-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  return dir;
}

test('查重匹配现有文稿的来源和规范地址，统计与文库一致', () => {
  const docs = loadCollection();
  const aliases = docs.flatMap(d => [...new Set([d.url, d.canonical].filter(Boolean))].map(url => ({d, url})));
  const plan = invoke(root, 'plan', ...aliases.map(a => a.url));
  assert.deepEqual(plan.inputs, aliases.map(({d}, i) =>
    ({input: i + 1, status: 'existing', index: d.index, slug: d.slug})));
  assert.equal(plan.nextIndex, docs.length + 1);
  const blocks = docs.flatMap(d => d.blocks);
  const images = blocks.filter(b => b.file);
  const videos = blocks.filter(b => b.poster);
  assert.deepEqual(plan.counts, {
    articles: docs.length, blocks: blocks.length, figures: images.length,
    figuresWithText: images.filter(b => b.rows?.length).length,
    figureRows: images.flatMap(b => b.rows || []).length,
    videos: videos.length, transcriptRows: videos.flatMap(b => b.rows || []).length
  });
});

test('相邻长 ID 不丢精度，同篇链接去重，短帖与不同文章路由保持独立', t => {
  const dir = workspace(t);
  const id = '2130000000000000001';
  const other = '2130000000000000002';
  mkdirSync(join(dir, 'library'));
  writeFileSync(join(dir, 'sources.json'), '[]');
  const plan = invoke(root, 'plan', '--root', dir,
    'https://x.com/i/article/' + id, 'https://x.com/writer/article/' + id + '?s=12',
    'https://x.com/writer/article/' + other, 'https://x.com/writer/status/' + id,
    'https://twitter.com/i/web/status/' + id, 'https://example.org/#a', 'https://example.org/#b');
  assert.deepEqual(plan.inputs, [
    {input: 1, status: 'unmatched'}, {input: 2, status: 'duplicate', firstInput: 1},
    {input: 3, status: 'unmatched'}, {input: 4, status: 'unmatched'},
    {input: 5, status: 'duplicate', firstInput: 4},
    {input: 6, status: 'unmatched'}, {input: 7, status: 'unmatched'}
  ]);
  reject(run(dir, cli, 'plan', 'file:///not-a-web-url'), /HTTP/);
  reject(run(dir, cli, 'plan', 'https://user@example.org/post'), /凭证/);
});

test('来源缺篇和跨篇别名冲突时停止分配编号', t => {
  const dir = workspace(t);
  const urls = ['https://x.com/i/article/101', 'https://x.com/author/article/102'];
  mkdirSync(join(dir, 'library'));
  writeFileSync(join(dir, 'sources.json'), JSON.stringify(urls));
  reject(run(dir, cli, 'plan'), /来源与文稿数量不一致/);
  urls.forEach((url, i) => writeFileSync(join(dir, 'library', i + '.json'), JSON.stringify({
    url, index: i + 1, slug: 'test-' + i, blocks: [{type: 'rule'}],
    canonical: i ? 'https://x.com/author/article/101' : url,
  })));
  reject(run(dir, cli, 'plan'), /来源别名冲突/);
});

test('章节自动命名处理编号、技术名词和重名，保留指定短名及章节内位置', () => {
  const links = (...blocks) => blockAnchors({slug:'example-5-6', blocks});
  const heading = {type:'heading',en:'1. TLA+ specs'};
  const paragraph = {type:'p',en:'One'};
  const pinned = {type:'subheading',anchor:'tla-plus-specs',en:'New title'};
  assert.deepEqual(links(heading, paragraph, {...heading,en:'2/ TLA+ specs!'}, pinned,
    {type:'rule'}, paragraph, {type:'figure'}, paragraph, {type:'heading',en:'Opus 5.6 & Café’s API'}), [
    'example-5-6/tla-plus-specs-2', 'example-5-6/tla-plus-specs-2/p-1',
    'example-5-6/tla-plus-specs-3', 'example-5-6/tla-plus-specs', null,
    'example-5-6/tla-plus-specs/p-1', 'example-5-6/tla-plus-specs/figure-1',
    'example-5-6/tla-plus-specs/p-2', 'example-5-6/opus-5-6-and-cafes-api'
  ]);
  assert.deepEqual(links(pinned,paragraph),links(paragraph,heading,paragraph,pinned,paragraph).slice(-2));
  assert.throws(()=>links(pinned,{type:'figure',anchor:pinned.anchor}),/重复锚点/);
  for (const anchor of ['','not/a-slug','#abc','x--y','X',42]) {
    assert.throws(()=>links({...heading,anchor}),/无效锚点/);
  }
});

test('独立文库从空目录构建到离线图文，拒绝覆盖和混入旧内容', t => {
  const dir = workspace(t);
  const source = join(dir, 'template');
  mkdirSync(source);
  for (const file of ['LICENSE', 'build.mjs', 'site']) {
    cpSync(join(root, file), join(source, file), {recursive: true, filter: p => p !== join(root, 'site/illustrations/art')});
  }
  for (const folder of ['library', 'assets', 'cloudflare']) {
    mkdirSync(join(source, folder));
    writeFileSync(join(source, folder, 'excluded.json'), 'should stay in source');
  }
  writeFileSync(join(source, 'sources.json'), '["https://example.org/old"]');
  const target = join(dir, 'new-reader');
  const init = (name, output = dir) => run(source, cli, 'init', '--output', output, name);
  reject(init('../outside'), /短横线/);
  reject(init('inside', join(source, 'unwanted')), /原文库以外/);
  assert(!existsSync(join(source, 'unwanted')));
  assert.equal(JSON.parse(ok(init('new-reader'))).folder, target);
  const file = name => join(target, name);
  const read = name => readFileSync(file(name), 'utf8');
  assert.deepEqual(readdirSync(target).sort(), ['LICENSE', 'assets', 'build.mjs', 'library', 'package.json', 'site', 'sources.json']);
  for (const folder of ['library', 'assets']) assert.deepEqual(readdirSync(file(folder)), []);
  assert.equal(invoke(target, 'plan').nextIndex, 1);
  assert.equal(read('LICENSE'), readFileSync(join(source, 'LICENSE'), 'utf8'));
  assert.deepEqual(readdirSync(file('site/illustrations')).sort(),
    ['base.css', 'html.mjs', 'index.mjs', 'layouts.mjs', 'previews.mjs', 'tables.css']);
  const img = 'assets/notes/figure-01.gif';
  const doc = {
    index: 1, slug: 'notes', url: 'https://example.org/notes', date: '2026-01-01',
    author: 'Example', kind: '博客', title: {en: 'Notes', zh: '笔记'},
    blocks: [
      {type: 'heading', en: 'Plan', zh: '计划'},
      {type: 'figure', src: 'https://example.org/figure.gif', file: img, caption: '标记',
        rows: [['A & B', '甲和乙'], ['Next', '下一步']]},
      {type: 'subheading', en: 'Result', zh: '结果'},
      {type: 'code', en: 'one\n  two', prompt: true, verbatim: '保留缩进'},
    ],
  };
  mkdirSync(file('assets/notes'));
  const pixel = 'R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
  writeFileSync(file(img), Buffer.from(pixel, 'base64'));
  writeFileSync(file('sources.json'), JSON.stringify([doc.url]));
  writeFileSync(file('library/01-notes.json'), JSON.stringify(doc));
  reject(init('new-reader'), /EEXIST/);
  assert.deepEqual(JSON.parse(read('library/01-notes.json')), doc);
  const build = (...flags) => run(target, 'build.mjs', '--complete', ...flags);
  reject(build(), /缺少 HTML 图文布局/);
  const layout = body => writeFileSync(file('site/illustrations/layouts.mjs'),
    "export const layouts = { 'notes/01': f => " + body + " };\n");
  layout('f.label(0)');
  reject(build(), /未编排的图译序号/);
  layout('f.label(0) + f.label(1)');
  ok(build());
  ok(build('--portable'));
  const normal = read('index.html');
  const portable = read('双语译读-离线版.html');
  assert(normal.includes('data-original="' + img + '"'));
  assert(!portable.includes('data-original="assets/'));
  assert(!portable.includes('Claude 译读') && !portable.includes('yidu:'));
  assert(portable.includes('bilingual:new-reader:'));
  const dom = new JSDOM(portable);
  t.after(() => dom.window.close());
  const html = dom.window.document;
  assert.equal(html.querySelectorAll('article.story').length, 1);
  assert.equal(html.querySelectorAll('#notes-toc nav a').length, 2);
  assert.deepEqual([...html.querySelectorAll('#notes-toc nav a')].map(a=>a.hash),['#notes/plan','#notes/result']);
  assert.equal(html.getElementById('notes-2').parentElement,html.getElementById('notes/plan/figure-1'));
  assert.equal(html.querySelector('[data-original]').dataset.original, 'data:image/gif;base64,' + pixel);
  assert.deepEqual([...html.querySelectorAll('.illustration [lang]')].map(el => el.textContent),
    ['A & B', '甲和乙', 'Next', '下一步']);
  assert.equal(html.querySelector('pre code').textContent, doc.blocks.at(-1).en);
});
