// Public fragments belong to the article. A pinned name survives changes to
// the heading, its translation, the order of other sections and the UI language.
function headingName(text) {
  return text.normalize('NFKD').toLowerCase()
    .replace(/\p{Mark}/gu, '').replace(/^\s*\d+(?:[.)/](?!\d)|\s*[:：])\s*/, '')
    .replace(/['’]/g, '').replaceAll('+', ' plus ').replaceAll('&', ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
}

export function blockAnchors({slug, blocks}) {
  const names = new Set();
  // Reserve explicit names before deriving any, including those later in the text.
  for (const {type, anchor} of blocks) {
    if (anchor === undefined) continue;
    if (type === 'rule' || typeof anchor !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(anchor)) {
      throw new Error(slug + ' 无效锚点 ' + anchor);
    }
    if (names.has(anchor)) throw new Error(slug + ' 重复锚点 ' + anchor);
    names.add(anchor);
  }
  let section = 'intro';
  const counts = new Map();
  return blocks.map(({type, en, anchor}) => {
    if (type === 'rule') return null;
    if (type === 'heading' || type === 'subheading') {
      if (!anchor) {
        const base = headingName(en);
        anchor = base;
        for (let n = 2; names.has(anchor); n++) anchor = base + '-' + n;
        names.add(anchor);
      }
      section = anchor;
    }
    if (!anchor) {
      // A search hit must open the exact paragraph, even within a long section.
      const kind = type === 'ol' || type === 'ul' ? 'item' : type;
      const key = section + '/' + kind;
      const n = (counts.get(key) || 0) + 1;
      counts.set(key, n);
      anchor = key + '-' + n;
    }
    return slug + '/' + anchor;
  });
}
