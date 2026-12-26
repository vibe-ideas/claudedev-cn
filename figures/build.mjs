import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, writeFileSync, renameSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {loadImage} from '@napi-rs/canvas';
import sharp from 'sharp';
import {root, loadCollection} from '../site/collection.mjs';
import {needsPlate, plateFile, digest, inputHash} from '../site/figures.mjs';
import {layoutFor} from './recipes.mjs';
import {Sheet} from './sheet.mjs';
import {originalNote} from './regions.mjs';

const manifest=resolve(root,'figures/manifest.json');
const slugs=process.argv.slice(2);
const collection=loadCollection();
for(const slug of slugs) assert(collection.some(d=>d.slug===slug),'没有这篇文章 '+slug);
const old=slugs.length?JSON.parse(readFileSync(manifest,'utf8')):{};
const next={};
const jobs=[];
for(const d of collection) for (const b of d.blocks.filter(needsPlate)) {
  if(slugs.length && !slugs.includes(d.slug)) {
    assert(old[b.file], '请先运行 npm run figures 生成全部双语图');
    next[b.file]=old[b.file];
    continue;
  }
  const layout=layoutFor(b);
  assert(layout,'缺少排版规则，请在 figures/recipes.mjs 注册 '+b.file);
  next[b.file]=null;
  jobs.push({b,layout});
}

let total=0,done=0;
async function processImages() {
  while(jobs.length) {
    const {b,layout}=jobs.shift();
    const image=await loadImage(resolve(root,b.file));
    assert.equal(image.width,b.width,b.file);
    assert.equal(image.height,b.height,b.file);
    const sheet=new Sheet(b,image);
    const bottom=originalNote(sheet,layout(sheet));
    const canvas=sheet.render(bottom,b.width>1600?2200:1600);
    const {width,height}=canvas;
    const png=await sharp(canvas.data(),{raw:{width,height,channels:4}})
      .png({palette:true,quality:96,effort:4,dither:0.25,compressionLevel:9}).toBuffer();
    const file=resolve(root,plateFile(b));
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file+'.new',png);
    renameSync(file+'.new',file);
    next[b.file]={input:inputHash(b),png:digest(png),width,height};
    total+=png.length;
    if(++done%20===0)console.log('已排版',done,'张');
  }
}
await Promise.all([processImages(),processImages()]);
writeFileSync(manifest,JSON.stringify(next,null,2)+'\n');
console.log('已生成 '+done+' 张双语 PNG，共 '+(total/1024/1024).toFixed(1)+' MiB');
