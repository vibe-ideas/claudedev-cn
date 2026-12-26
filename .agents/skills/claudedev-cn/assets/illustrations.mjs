import assert from 'node:assert/strict';
import { background, layoutKey } from '../figures.mjs';
import { labels, escape } from './html.mjs';
import { layouts } from './layouts.mjs';

export const styles = ['base', 'tables'];

export function illustrationBody(block) {
  const key = layoutKey(block);
  const layout = layouts[key];
  assert(layout, '缺少 HTML 图文布局 ' + key);
  const f = labels(block);
  const body = layout(f, key.split('/')[0]);
  assert(body, '图文布局为空 ' + key);
  f.check();
  return body;
}

export const usesArtwork = body => body.includes('class="ink-photo ');

export function illustration(block) {
  const body = illustrationBody(block);
  const art = usesArtwork(body) ? background(block) : '';
  return '<div class="illustration" data-layout="' + escape(layoutKey(block)) +
    '" role="group" aria-label="' + escape(block.caption) + '"' + art + '>' + body + '</div>';
}
