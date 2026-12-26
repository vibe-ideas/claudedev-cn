// A family of contours around two focal points. The plate is drawn locally.
export function plate() {
  const fixed = n => n.toFixed(2);
  let curves = '';
  for (let i = 0; i < 54; i++) {
    const t = i / 53;
    const r = 27 + 232 * t;
    const ry = 8 + 102 * t;
    const x = 280 - 38 * t + 13 * Math.sin(t * Math.PI * 2);
    const y = 147 + 23 * t - 28 * Math.sin(t * Math.PI);
    curves += `<ellipse cx="${fixed(x)}" cy="${fixed(y)}" rx="${fixed(r)}" ry="${fixed(ry)}" transform="rotate(${fixed(-39 + 26*t)} ${fixed(x)} ${fixed(y)})"/>`;
  }
  return `<svg aria-hidden="true" class="plate" viewBox="0 0 526 316" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="shading" patternUnits="userSpaceOnUse" width="3.3" height="3.3">
        <circle cx="1.6" cy="1.6" r=".7" fill="currentColor"/>
      </pattern>
      <clipPath id="horizon"><path d="M0 245 526 71V320H0Z"/></clipPath>
      <filter id="ink-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="46"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComposite operator="in" in2="SourceGraphic"/>
      </filter>
      <g id="contours" fill="none" stroke="currentColor" stroke-width=".86">${curves}</g>
    </defs>
    <g transform="translate(18 -1) scale(.96 1)">
      <path d="M9 248 510 78M112 282 450 20" stroke="currentColor" stroke-opacity=".6" stroke-width=".85" stroke-dasharray="2 4"/>
      <use href="#contours"/>
      <circle cx="278" cy="129" r="91" fill="var(--vermilion)"/>
      <circle cx="278" cy="129" r="91" filter="url(#ink-grain)" opacity=".48" style="mix-blend-mode:overlay"/>
      <use href="#contours" clip-path="url(#horizon)"/>
      <circle cx="86" cy="123" r="26" fill="var(--paper)"/>
      <circle cx="86" cy="123" r="26" fill="url(#shading)" stroke="currentColor" stroke-width=".7"/>
      <circle cx="434" cy="211" r="14" fill="currentColor"/>
      <circle cx="443" cy="45" r="5" fill="var(--vermilion)"/>
      <circle cx="160" cy="246" r="4.2" fill="var(--vermilion)"/>
      <path d="M67 62h14m-7-7v14m321 183h14m-7-7v14M463 109h10m-5-5v10" stroke="currentColor" stroke-width="1.1"/>
    </g>
  </svg>`;
}

export const brand = `<svg class="mark" viewBox="0 0 42 36" fill="none" aria-hidden="true">
  <path d="M1 6 17 9v24L1 28Z" fill="currentColor"/>
  <path d="M20 9 33 1v23l-13 9Z" fill="currentColor"/>
  <path d="m27 31 10-6V8l4-1v21Z" fill="currentColor"/>
</svg>`;
