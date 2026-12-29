import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

// Reuse the trusted reader, never the collection, article layouts or deployment.
const files = [
  'LICENSE', 'build.mjs', 'site/app.js', 'site/anchors.mjs', 'site/art.mjs', 'site/article.mjs',
  'site/collection.mjs', 'site/export.js', 'site/figures.mjs', 'site/portable.mjs',
  'site/style.css', 'site/symbols.svg', 'site/illustrations/base.css',
  'site/illustrations/tables.css', 'site/illustrations/html.mjs', 'site/illustrations/previews.mjs',
];

export function createReader({readerRoot, outputRoot}, slug) {
  if (!readerRoot || !outputRoot) throw new Error('请指定可信的阅读器源码目录和独立的输出目录');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error('请使用小写字母、数字和短横线命名');
  const source = realpathSync(readerRoot);
  const contents = new Map();
  for (const file of files) {
    const path = join(source, file);
    if (realpathSync(path) !== path) throw new Error('阅读器源文件经过软链接，请先核对 ' + file);
    contents.set(file, readFileSync(path, 'utf8'));
  }
  // Fail on a different reader instead of silently shipping the wrong branding.
  if (!contents.get('build.mjs').includes('Claude译读-离线版.html') ||
      !contents.get('site/app.js').includes('yidu:') ||
      !contents.get('LICENSE').startsWith('MIT License'))
    throw new Error('阅读器结构或许可已变化，请核对模板后再初始化');
  for (const file of ['build.mjs', 'site/app.js']) {
    const value = contents.get(file).replaceAll('Claude译读', '双语译读')
      .replaceAll('Claude 译读', '双语译读').replaceAll('Claude <b>译读', '双语<b>译读')
      .replaceAll('yidu:', 'bilingual:' + slug + ':');
    contents.set(file, value);
  }
  contents.set('site/illustrations/index.mjs',
    readFileSync(new URL('../assets/illustrations.mjs', import.meta.url), 'utf8'));
  contents.set('site/illustrations/layouts.mjs', 'export const layouts = {};\n');
  contents.set('sources.json', '[]\n');
  contents.set('package.json', JSON.stringify({
    name: slug, private: true, engines: {node: '>=22'},
    scripts: {
      build: 'node build.mjs --complete', 'build:portable': 'node build.mjs --complete --portable',
      previews: 'node site/illustrations/previews.mjs',
    },
  }, null, 2) + '\n');

  let ancestor = outputRoot;
  while (!existsSync(ancestor) && dirname(ancestor) !== ancestor) ancestor = dirname(ancestor);
  const parent = realpathSync(ancestor);
  if (parent === source || parent.startsWith(source + sep))
    throw new Error('独立文库请放在原文库以外');
  mkdirSync(outputRoot, {recursive: true});
  const folder = join(realpathSync(outputRoot), slug);
  mkdirSync(folder, {mode: 0o700}); // Exclusive: never merge into an existing directory.
  for (const name of ['library', 'assets']) mkdirSync(join(folder, name));
  for (const [file, text] of contents) {
    const path = join(folder, file);
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, text, {flag: 'wx'});
  }
  return {folder, nextIndex: 1};
}
