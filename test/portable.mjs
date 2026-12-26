import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { root, read, loadCollection } from '../site/collection.mjs';
import { portablePage } from '../site/portable.mjs';

test('单文件版内嵌全部原图、封面和下载文件，按原文顺序逐字节核对',()=>{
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
      const png=b.file.replace('assets/','assets/bilingual/').replace(/\.\w+$/,'.png');
      expected.push(['data-original',b.file],['href',png]);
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
  assert.equal(seen.size,280);
});
