import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { root, read, loadCollection } from '../site/collection.mjs';
import { portablePage } from '../site/portable.mjs';
import { previewPath } from '../site/figures.mjs';

test('单文件版内嵌全部原图、封面和 HTML 图文，按原文顺序逐字节核对',()=>{
  const docs=loadCollection();
  const page=portablePage(read('index.html'),docs);
  assert(!/\b(?:href|src|data-original)="assets\//.test(page));
  assert(page.includes("img-src data:; media-src 'none'"));
  assert(!/<(?:video|source|audio|iframe)\b/.test(page));
  const expected=[];
  for(const d of docs)for(const b of d.blocks){
    if(b.poster) expected.push(['src',b.poster]);
    if(b.type!=='figure') continue;
    if(b.rows?.length) {
      expected.push(['data-original',b.file]);
    } else {
      expected.push(['src',b.file]);
    }
  }
  const seen=new Set();
  let index=0;
  for(const [,attr,type,encoded] of page.matchAll(/ (src|href|data-original)="data:image\/(jpeg|png|webp|gif);base64,([^"]+)"/g)){
    const [name,path]=expected[index++];
    assert.equal(attr,name,path);
    assert.equal(type,path.split('.').pop().replace(/^jpg$/,'jpeg'),path);
    const file=readFileSync(resolve(root,path));
    assert(Buffer.from(encoded,'base64').equals(file),path);
    seen.add(path);
  }
  assert.equal(index,expected.length);
  assert.equal(seen.size,179);
  assert.equal((page.match(/class="illustration" data-layout=/g)||[]).length,131);
  assert.equal((page.match(/class="save-image" data-filename=/g)||[]).length,131);
  assert(!page.includes('assets/bilingual/'));
});

test('图文版的散点、插画和游戏场景使用本地内嵌的底图，切换原图仍可查看原始分辨率',()=>{
  const html=read('index.html');
  const bg=[
    ...['dots','planets','leverage'].map(name=>previewPath('assets/software-singularity/'+name+'.png')),
    ...['02','04','07','11'].map(n=>'assets/building-apps/figure-'+n+'.jpg'),
    previewPath('assets/claude-blender/figure-01.jpg'),
    ...['02','03','05','06','07','14'].map(n=>'assets/claude-blender/figure-'+n+'.jpg')
  ];
  const matches=[...html.matchAll(/ style="--art:url\(data:image\/(\w+);base64,([A-Za-z0-9+/=]+)\)"/g)];
  assert.equal(matches.length,bg.length);
  for(const [index,path] of bg.entries()){
    const [,type,encoded]=matches[index];
    assert.equal(type,path.endsWith('.webp')?'webp':'jpeg',path);
    assert(Buffer.from(encoded,'base64').equals(readFileSync(resolve(root,path))),path);
  }
  assert(!/url\(['"]?(?:assets\/|https?:)/.test(html));
});
