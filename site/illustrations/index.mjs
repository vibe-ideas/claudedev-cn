import { blender } from './blender.mjs';
import { consoles } from './console.mjs';
import { playtest } from './playtest.mjs';
import { snow } from './snow.mjs';
import { singularity } from './singularity.mjs';
import { today } from './today.mjs';
import { diagrams } from './diagrams.mjs';
import { sketches } from './sketches.mjs';
import { shipping } from './shipping.mjs';
import { sessions } from './sessions.mjs';
import { boards } from './boards.mjs';
import { opus } from './opus.mjs';
import { tests } from './testing.mjs';
import assert from 'node:assert/strict';
import { background, layoutKey } from '../figures.mjs';
import { labels, escape } from './html.mjs';
import { cover, covers, pangram } from './covers.mjs';
import { grids } from './tables.mjs';

export const styles = ['base','covers','tables','testing','opus','boards','sessions','shipping','sketches','diagrams','today','singularity','snow','playtest','console','blender'];

const layouts = { ...blender, ...consoles, ...playtest, ...snow, ...singularity, ...today, ...diagrams, ...sketches, ...shipping, ...sessions, ...boards, ...opus, ...tests, ...grids };
export function illustrationBody(block) {
  const key=layoutKey(block);
  const [slug,number]=key.split('/');
  const f=labels(block);
  const layout=number==='01' && covers[slug] ? cover :
    block.caption?.includes('Pangram') ? pangram : layouts[key];
  assert(layout,block.file+' 缺少 HTML 插图排版');
  const body=layout(f,slug);
  assert(body,block.file+' 缺少插图内容');
  f.check();
  return body;
}

export const usesArtwork = body => body.includes('class="ink-photo ');

export function illustration(block) {
  const body=illustrationBody(block);
  const art=usesArtwork(body) ? background(block) : '';
  return `<div class="illustration" data-layout="${escape(layoutKey(block))}" role="group" aria-label="${escape(block.caption)}"${art}>${body}</div>`;
}
