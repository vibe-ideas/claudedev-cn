// Optional maintenance command. Normal builds use only Node's standard library.
import {mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import sharp from 'sharp';
import {loadCollection, root} from '../collection.mjs';
import {hasText, previewPath} from '../figures.mjs';
import {illustrationBody, usesArtwork} from './index.mjs';

for (const b of loadCollection().flatMap(d=>d.blocks).filter(hasText)) {
  if (b.width<=2400 || !usesArtwork(illustrationBody(b))) continue;
  const out=previewPath(b.file);
  mkdirSync(dirname(resolve(root,out)),{recursive:true});
  await sharp(resolve(root,b.file)).resize(2100).webp({quality:93,effort:5}).toFile(resolve(root,out));
  console.log(out);
}
