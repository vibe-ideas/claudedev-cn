import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { strict as assert } from 'node:assert';
import { root, loadCollection, sources } from '../site/collection.mjs';
import { downloadName, hasText, imageFiles, layoutKey } from '../site/figures.mjs';
import { readTarget } from './target.mjs';

assert.equal(process.argv.length,2,'请直接运行 node cloudflare/prepare.mjs');
const { name, hostname } = readTarget();
const stage = resolve(root,'.cf');
const target = resolve(stage,'public');
const marker = resolve(stage,'generated-by-claudedev-cn');
if (existsSync(target) && !existsSync(marker)) throw new Error('输出位置已被使用');
mkdirSync(stage,{recursive:true,mode:0o700});
writeFileSync(marker,'generated\n');
rmSync(target,{recursive:true,force:true});
mkdirSync(target,{mode:0o700});

// Stage only the reader and the local illustrations and posters it actually uses.
const docs = loadCollection();
assert.deepEqual(docs.map(d=>d.url),sources);
const blocks = docs.flatMap(d=>d.blocks);
const images = imageFiles(blocks);
let html = readFileSync(resolve(root,'index.html'),'utf8');
const paths = pattern => [...html.matchAll(pattern)].map(m=>m[1]);
const translated = blocks.filter(hasText);
assert.deepEqual(paths(/data-original="([^"]+)"/g),translated.map(b=>b.file));
assert.deepEqual(paths(/class="illustration" data-layout="([^"]+)"/g),translated.map(layoutKey));
assert.deepEqual(paths(/class="save-image" data-filename="([^"]+)"/g),translated.map(downloadName));
assert.deepEqual(new Set([...paths(/<img [^>]*?src="([^"]+)"/g),...translated.map(b=>b.file)]),images);
assert(!html.includes('assets/bilingual/'));
assert(!/<(?:video|audio|source|form|iframe)\b|data-seek=|\/sign-(?:in|out)\b/i.test(html));
assert(html.includes("media-src 'none'") && html.includes("form-action 'none'"));
const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([,s])=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'");
assert.equal(hashes.length,2);
html = html.replace("img-src 'self' data: file:","img-src 'self' data:")
  .replace("script-src 'unsafe-inline'",'script-src '+hashes.join(' '));
assert(!html.includes("script-src 'unsafe-inline'") && !html.includes("data: file:"));

const assets = {};
const types = {webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif'};
function record(file,type) {
  const bytes = readFileSync(resolve(target,file));
  assert(type && bytes.length && bytes.length<=25*1024*1024,file);
  assets['/'+file] = {type,size:bytes.length,sha:createHash('sha256').update(bytes).digest('hex')};
}
writeFileSync(resolve(target,'index.html'),html);
record('index.html','text/html');
for (const file of images) {
  const type = types[file.split('.').pop()];
  assert(file.startsWith('assets/') && !file.includes('..') && type?.startsWith('image/'),file);
  const dest = resolve(target,file);
  mkdirSync(dirname(dest),{recursive:true});
  copyFileSync(resolve(root,file),dest,constants.COPYFILE_FICLONE);
  record(file,type);
}
copyFileSync(resolve(root,'cloudflare/_headers'),resolve(target,'_headers'));
const config = {
  name, compatibility_date:'2026-01-15', workers_dev:false, preview_urls:false,
  routes:[{pattern:hostname,custom_domain:true}],
  assets:{directory:'./public',html_handling:'auto-trailing-slash',not_found_handling:'none'},
  observability:{enabled:false}
};
writeFileSync(resolve(stage,'manifest.json'),JSON.stringify({hostname,assets},null,2)+'\n');
writeFileSync(resolve(stage,'wrangler.json'),JSON.stringify(config,null,2)+'\n');
console.log({articles:docs.length,images:images.size,htmlFigures:translated.length,videoLinks:blocks.filter(b=>b.type==='video').length,
  totalBytes:Object.values(assets).reduce((n,f)=>n+f.size,0)});
