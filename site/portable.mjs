import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './collection.mjs';
import { imageFiles } from './figures.mjs';

// Embed each asset once. The normal reader mounts the selected version of each
// translated illustration from its download link when the chapter opens.
export function portablePage(html, docs) {
  const files = imageFiles(docs.flatMap(d=>d.blocks));
  const included = new Set();
  const types = {jpg:'jpeg',jpeg:'jpeg',png:'png',webp:'webp',gif:'gif'};
  const page = html.replace("img-src 'self' data: file:",'img-src data:')
    .replace(/<noscript><img src="assets\/bilingual\/[^"]+" [^>]*><\/noscript>/g,'')
    .replace(/ (src|data-original|href)="(assets\/[^"]+)"/g,(_,attr,path)=>{
      assert(files.has(path),path);
      const type = types[path.split('.').pop()];
      assert(type && !included.has(path),path);
      included.add(path);
      return ' '+attr+'="data:image/'+type+';base64,'+readFileSync(resolve(root,path),'base64')+'"';
    });
  assert.deepEqual(included,files);
  return page;
}
