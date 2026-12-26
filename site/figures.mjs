import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {root} from './collection.mjs';

export const hasText = b => b.type==='figure' && !!b.rows?.length;
export const downloadName = b => b.file.slice('assets/'.length).replaceAll('/','-').replace(/\.\w+$/,'-zh-en.png');
export const layoutKey = b => b.file.slice('assets/'.length).replace('/figure-','/').replace(/\.\w+$/,'');
export const imageFiles = blocks => new Set(blocks.flatMap(b=>[b.file,b.poster].filter(Boolean)));
export const imageType = path => ({jpg:'jpeg',jpeg:'jpeg',png:'png',webp:'webp',gif:'gif'})[path.split('.').pop()];

export function dataUrl(file) {
  const type=imageType(file);
  assert(type,file);
  return 'data:image/'+type+';base64,'+readFileSync(resolve(root,file),'base64');
}

// The large blog illustrations have reading-size copies, with no translated
// text baked in. A changed source cannot silently reuse an old preview.
export function previewPath(file) {
  const source=readFileSync(resolve(root,file));
  const id=createHash('sha256').update(source).digest('hex').slice(0,12);
  return 'site/illustrations/art/'+layoutKey({file}).replaceAll('/','-')+'-'+id+'.webp';
}

// Inline just the artwork needed by mixed illustrations. This keeps the
// HTML usable without JS and canvas exports origin-clean even from file://.
export function background(b) {
  const file=b.width>2400?previewPath(b.file):b.file;
  assert(existsSync(resolve(root,file)),b.file+' 缺少背景预览，请运行 npm run previews');
  return ' style="--art:url('+dataUrl(file)+')"';
}
