// Twee driehoeken van 100 breed en 90 hoog. Het zandvlak loopt evenredig met de tijd leeg.
export const zandloperSvg = `<svg viewBox="0 0 120 214" aria-hidden="true">
  <rect x="4" y="2" width="112" height="11" rx="4" fill="#0b1c29"/><rect x="4" y="201" width="112" height="11" rx="4" fill="#0b1c29"/>
  <path d="M10 17H110L63 107L110 197H10L57 107Z" fill="#fff5e1" stroke="#0b1c29" stroke-width="6" stroke-linejoin="round"/>
  <polygon data-boven fill="#d9862b"/><polygon data-onder fill="#d9862b"/><rect data-straal x="58.6" width="2.8" y="105" fill="#d9862b"/></svg>`;

export function zandloper(el, f) {
  if (!el) return;
  f = Math.max(0, Math.min(1, f));
  const h = 82, b = 43, s = Math.sqrt(f);
  const y1 = 22 + h - h * s, w1 = b * s;
  el.querySelector('[data-boven]').setAttribute('points', f > 0 ? `${60 - w1},${y1} ${60 + w1},${y1} 60,104` : '');
  const y2 = 192 - (h - h * s), w2 = b * s;
  el.querySelector('[data-onder]').setAttribute('points', f < 1 ? `${60 - b},192 ${60 + b},192 ${60 + w2},${y2} ${60 - w2},${y2}` : '');
  const straal = el.querySelector('[data-straal]');
  straal.setAttribute('height', f > 0 && f < 1 ? Math.max(0, y2 - 105) : 0);
}
