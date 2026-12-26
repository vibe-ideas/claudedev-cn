import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {root} from './collection.mjs';

export const needsPlate = b => b.type==='figure' && !!b.rows?.length;
export const plateFile = b => b.file.replace(/^assets\//,'assets/bilingual/').replace(/\.\w+$/,'.png');
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function inputHash(b) {
  const source=readFileSync(resolve(root,b.file));
  return createHash('sha256').update(source).update(JSON.stringify([b.caption,b.rows,b.note])).digest('hex');
}

export function imageFiles(blocks) {
  return new Set(blocks.flatMap(b=>[b.file,b.poster,needsPlate(b)&&plateFile(b)].filter(Boolean)));
}

// Verify the source and the exported file without needing fonts or native drawing tools.
export function attachPlates(docs) {
  const manifest=JSON.parse(readFileSync(resolve(root,'figures/manifest.json'),'utf8'));
  const seen=new Set();
  for (const d of docs) for (const b of d.blocks.filter(needsPlate)) {
    const record=manifest[b.file];
    const file=plateFile(b);
    const message=b.file+' 双语图需要更新，请运行 npm run figures -- '+d.slug;
    assert(!seen.has(file),file+' 双语图文件名冲突');
    assert(record && record.input===inputHash(b),message);
    const png=readFileSync(resolve(root,file));
    assert(png.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) &&
      png.readUInt32BE(16)===record.width && png.readUInt32BE(20)===record.height &&
      record.png===digest(png),message);
    seen.add(file);
    b.plate={file,width:record.width,height:record.height};
  }
}
