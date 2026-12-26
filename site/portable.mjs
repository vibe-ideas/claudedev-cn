import assert from 'node:assert/strict';
import { dataUrl, imageFiles } from './figures.mjs';

// Include the original images and video posters. Translated figures, their
// backgrounds and the PNG exporter are already part of the reader.
export function portablePage(html, docs) {
  const files = imageFiles(docs.flatMap(d=>d.blocks));
  const included = new Set();
  const page = html.replace("img-src 'self' data: file:",'img-src data:')
    .replace(/ (src|data-original)="(assets\/[^"]+)"/g,(_,attr,path)=>{
      assert(files.has(path) && !included.has(path),path);
      included.add(path);
      return ' '+attr+'="'+dataUrl(path)+'"';
    });
  assert.deepEqual(included,files);
  return page;
}
