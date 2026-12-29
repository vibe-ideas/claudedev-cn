// Check the same anonymous requests against local workerd and the deployed domain.
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, loadCollection, sources } from '../site/collection.mjs';
import { esc } from '../site/article.mjs';
import { readTarget } from '../cloudflare/target.mjs';

const online=process.argv.includes('--online');
const fast=process.argv.includes('--fast');
const {assets,hostname}=JSON.parse(readFileSync(resolve(root,'.cf/manifest.json')));
assert.equal(hostname,readTarget().hostname);
const origin=online?'https://'+hostname:'http://127.0.0.1:18783';
const docs=loadCollection();
const blocks=docs.flatMap(d=>d.blocks);
const clips=blocks.filter(b=>b.type==='video');
const files=Object.entries(assets).filter(([path])=>path!=='/index.html');
const imagePaths=blocks=>new Set(blocks.flatMap(b=>[b.file,b.poster].filter(Boolean)).map(path=>'/'+path));
assert.equal(imagePaths(docs.slice(0,15).flatMap(d=>d.blocks)).size,130);
assert.equal(imagePaths(docs.find(d=>d.slug==='bigger-work').blocks).size,27);
assert.equal(imagePaths(docs.find(d=>d.slug==='claude-blender').blocks).size,22);
const translated=blocks.filter(b=>b.type==='figure'&&b.rows?.length);
const formerPngs=translated.map(b=>'/'+b.file.replace(/^assets\//,'assets/bilingual/').replace(/\.\w+$/,'.png'));
assert.equal(new Set(formerPngs).size,131);
assert.deepEqual(new Set(files.map(([path])=>path)),imagePaths(blocks));
assert.equal(files.length,179);
assert.equal(clips.length,40);
assert(files.every(([path,f])=>path.startsWith('/assets/') && f.type.startsWith('image/')));
const staged=readdirSync(resolve(root,'.cf/public'),{recursive:true,withFileTypes:true})
  .filter(e=>!e.isDirectory()).map(e=>resolve(e.parentPath,e.name));
assert.deepEqual(staged.sort(),[...Object.keys(assets),'/_headers'].map(key=>resolve(root,'.cf/public',key.slice(1))).sort());

const request=(path,method='GET')=>fetch(new URL(path,origin),{
  method,signal:AbortSignal.timeout(online?30000:10000),redirect:'manual',credentials:'omit'
});
async function verify(path,f) {
  const res=await request(path);
  assert.equal(res.status,200,path+' 应允许直接访问');
  assert.equal(res.headers.get('content-type')?.split(';')[0],f.type,path);
  assert(!res.headers.has('set-cookie'),path+' 不应设置登录 Cookie');
  assert.match(res.headers.get('x-robots-tag')||'',/\bnoindex\b/,path);
  const data=Buffer.from(await res.arrayBuffer());
  assert.equal(data.length,f.size,path+' 文件大小不一致');
  assert.equal(createHash('sha256').update(data).digest('hex'),f.sha,path+' 内容不一致');
  return data;
}

const html=(await verify('/',assets['/index.html'])).toString();
assert.doesNotMatch(html,/<(?:form|video|source|audio|iframe)\b|data-seek=|\/sign-(?:in|out)|输入访问码/);
assert.match(html,/media-src 'none'/);
assert.deepEqual(docs.map(d=>d.url),sources);
assert.deepEqual([...html.matchAll(/<article class="story" [^>]*?id="([^"]+)"/g)].map(m=>m[1]),docs.map(d=>d.slug));
assert(html.includes('<a class="primary" href="#'+docs.at(-1).slug+'">'));
assert(html.includes('id="bigger-work-135"'));
assert(html.includes('href="#agent-testing/tla-plus-specs"'));
assert.match(html,/<h2 class="unit heading" id="agent-testing\/tla-plus-specs"><span class="legacy-anchor" id="agent-testing-46"/);
assert.equal((html.match(/<time class="stamp"/g)||[]).length,33);
assert.deepEqual([...html.matchAll(/data-original="([^"]+)"/g)].map(m=>m[1]),translated.map(b=>b.file));
assert.deepEqual([...html.matchAll(/class="illustration" data-layout="([^"]+)"/g)].map(m=>m[1]),
  translated.map(b=>b.file.slice(7).replace('/figure-','/').replace(/\.\w+$/,'')));
assert.deepEqual([...html.matchAll(/class="save-image" data-filename="([^"]+)"/g)].map(m=>m[1]),
  translated.map(b=>b.file.slice(7).replace('/','-').replace(/\.\w+$/,'-zh-en.png')));
assert.equal((html.match(/class="copy-figure"/g)||[]).length,131);
assert(!html.includes('assets/bilingual/'));
const rendered=[...html.matchAll(/<a class="online-video" href="([^"]+)" target="_blank" rel="noopener noreferrer"><img src="([^"]+)"/g)];
assert.deepEqual(rendered.map(([,href,src])=>[href,src]),clips.map(b=>[esc(b.url||b.src),b.poster]));
const canonical=await request('/index.html','HEAD');
assert.equal(canonical.status,307);
assert.equal(new URL(canonical.headers.get('location'),origin).href,origin+'/');
for (const path of ['/sign-in','/sign-out']) {
  const res=await request(path,'POST');
  assert([404,405].includes(res.status),path+' 不应再有登录接口');
  assert(!res.headers.has('set-cookie'));
  await res.body?.cancel();
}

const oldClips=clips.map(b=>'/'+b.poster.replace(/poster-(\d+)\.\w+$/,'clip-$1.mp4'));
assert.equal(new Set(oldClips).size,40);
const unavailable=[
  ...fast ? [formerPngs[0],formerPngs.at(-1)] : formerPngs,
  ...fast ? [oldClips[0],oldClips[5]] : oldClips,
  '/parts/a63084c695b1a154282e4acfebbe4384141c050f3b1d06293d6416bb0b2d4f95.bin',
  '/_headers','/manifest.json','/wrangler.json','/sources.json','/cloudflare/deploy.local.json','/figures/manifest.json'
];
const images=fast ? ['/'+translated[0].file,'/'+clips[0].poster,'/'+translated[3].file,'/'+translated.at(-1).file].map(p=>[p,assets[p]]) : files;
const queue=[
  ...unavailable.map(path=>async()=>assert.equal((await request(path,'HEAD')).status,404,path+' 不能作为站点资源访问')),
  ...images.map(([path,f])=>()=>verify(path,f))
];
let checked=0;
async function consume(){
  while(queue.length) {
    await queue.shift()();
    if(++checked%50===0)console.log('已验证',checked,'项');
  }
}
await Promise.all(Array.from({length:online?4:6},consume));
console.log({origin,anonymous:true,articles:docs.length,htmlFigures:translated.length,videoLinks:clips.length,imagesVerified:images.length,unavailable:unavailable.length});
