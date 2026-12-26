// This helper runs only on an explicit download. The reader and its zoom
// dialog use the same selectable HTML, including when JavaScript is disabled.
async function renderFigurePng(source, css) {
  const layout = source.cloneNode(true);
  layout.hidden = false;
  for (const el of layout.querySelectorAll('button')) el.remove();
  for (const hit of layout.querySelectorAll('.hit-line')) hit.classList.remove('hit-line');
  layout.style.borderRadius = '0';

  // Shadow DOM isolates measurement from the selected language, phone
  // viewport and the site's dark theme. The same CSS sizes the exported SVG.
  const width = 1024;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-200vw;top:0;visibility:hidden;width:'+width+'px';
  const shadow = host.attachShadow({mode:'closed'});
  const frame = document.createElement('div');
  frame.dataset.mode = 'both';
  const style = document.createElement('style');
  style.textContent = css;
  frame.append(style,layout);
  shadow.append(frame);
  document.body.append(host);
  let height, contents;
  try {
    height = Math.ceil(layout.getBoundingClientRect().height);
    contents = new XMLSerializer().serializeToString(frame);
  } finally {
    host.remove();
  }
  if (!height) throw new Error('Cannot measure illustration');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">${contents}</foreignObject></svg>`;
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await image.decode();
  const canvas = document.createElement('canvas');
  const scale = Math.min(2, 8192/height, Math.sqrt(16_000_000/(width*height)));
  canvas.width = Math.round(width*scale);
  canvas.height = Math.round(height*scale);
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')),'image/png'));
}
