import { ijzerHtml, maakIjzer, lontOver } from './ijzer.js';
// De tikkende bom, voor de tv en de teamtelefoon. Kinderen krijgen een getekende bom met een boos gezicht, volwassenen een echte van ijzer. Het tikken versnelt met de tijd, maar verraadt niet wanneer hij knalt.
const LONT = 'M52-62C62-108 96-122 112-98S92-44 128-50';
const bomSvg = () => `<svg class="bomplaat" viewBox="-130 -150 290 300" aria-hidden="true"><path class="lont" d="${LONT}" fill="none" stroke="#fff5e1" stroke-width="11" stroke-linecap="round"/>
  <g transform="rotate(34)"><rect x="-27" y="-104" width="54" height="34" rx="8" fill="#2e566f" stroke="#0b1c29" stroke-width="7"/></g>
  <circle cy="30" r="104" fill="#16374d" stroke="#0b1c29" stroke-width="9"/><circle class="gloed" cy="30" r="99" fill="#e3142d" opacity="0"/><path d="M-76 8A82 82 0 0 1-22-46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="13" stroke-linecap="round"/>
  <g stroke="#0b1c29" stroke-width="6"><circle cx="-34" cy="24" r="23" fill="#fff"/><circle cx="34" cy="24" r="23" fill="#fff"/></g><g class="pupil" fill="#0b1c29"><circle cx="-31" cy="26" r="9"/><circle cx="31" cy="26" r="9"/></g>
  <path d="M-68-14-22-3M68-14 22-3" stroke="#0b1c29" stroke-width="11" stroke-linecap="round"/><path d="M-38 74Q0 52 38 74 38 96 0 96T-38 74Z" fill="#fff" stroke="#0b1c29" stroke-width="6" stroke-linejoin="round"/><path d="M-20 67V93M0 63V96M20 67V93" stroke="#0b1c29" stroke-width="4"/>
  <g class="vonk" transform="translate(128 -50)"><path class="ster" d="M0-30 7-9 28-15 12 2 26 18 5 12-3 31-9 11-30 13-13-2-24-19-5-12Z" fill="#ffd23f" stroke="#ff7a1a" stroke-width="5" stroke-linejoin="round"/><circle r="6" fill="#fff"/></g></svg>`;

// Een stripknal: drie lagen punten om elkaar heen.
const ster = (n, r, diep, draai) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n + draai, q = i % 2 ? r * diep : r * (1 + .16 * Math.sin(i * 2.7)); return `${(q * Math.sin(a) * 1.5).toFixed(0)} ${(-q * Math.cos(a)).toFixed(0)}`; }).join('L');
const knalSvg = () => `<svg class="knalplaat" viewBox="-360 -230 720 460" aria-hidden="true"><path d="M${ster(15, 196, .68, .1)}Z" fill="#e3142d" stroke="#0b1c29" stroke-width="9" stroke-linejoin="round"/><path d="M${ster(14, 158, .7, .3)}Z" fill="#ff9a1f"/><path d="M${ster(13, 124, .74, 0)}Z" fill="#ffe36b"/>
  <text y="36" text-anchor="middle" font-family="Dela Gothic One, Arial Black, sans-serif" font-size="104" fill="#0b1c29" stroke="#fff" stroke-width="18" paint-order="stroke" stroke-linejoin="round" transform="rotate(-6)">BOEM!</text></svg>`;

export const bomHtml = doel => (doel === 'v' ? ijzerHtml() : bomSvg());
export const knalHtml = doel => (doel === 'v' ? '<div class="knalplaat echt">BOEM!</div>' : knalSvg());

const LANG = 60_000, SIS = 650, tempo = ms => Math.max(165, 1000 - 14.5 * ms / 1000);
function maakPlaat(el) {
  const lont = el.querySelector('.lont'), vonk = el.querySelector('.vonk'), gloed = el.querySelector('.gloed'), pupil = el.querySelector('.pupil');
  const lang = lont.getTotalLength(), punten = Array.from({ length: 121 }, (_, i) => lont.getPointAtLength(lang * i / 120)); let stap = -1;
  return {
    beeld(ms, { sis = 0, uit, n = 0 }) {
      const p = Math.min(1, ms / LANG), s = Math.round(Math.max(.03, uit ? 1 : lontOver(ms) * (1 - sis)) * 120); pupil.setAttribute('transform', `translate(${uit ? 0 : n % 2 ? 7 : -7} 0)`);
      if (s !== stap) { stap = s; lont.setAttribute('stroke-dasharray', `${lang * s / 120} ${lang}`); vonk.setAttribute('transform', `translate(${punten[s].x} ${punten[s].y})`); gloed.setAttribute('opacity', Math.max(sis * .8, .72 * p * p).toFixed(2)); }
    },
  };
}
// Houdt de bom bij. beeld(ms sinds het begin, rustig) bij elk beeldje, op.tik(hoeveelste, spanning van 0 tot 1) bij elke tik.
export function maakBom(el, op = {}) {
  const plaat = el.querySelector('.bomplaat'), tekening = (plaat.classList.contains('ijzer') ? maakIjzer : maakPlaat)(plaat); let straks = null, laatst = 0, n = 0, sist = null;
  return {
    sis() { sist ??= performance.now(); },
    uit() { tekening.beeld(0, { uit: true }); },
    beeld(ms, rustig) {
      const p = Math.min(1, ms / LANG), sis = sist == null ? 0 : Math.min(1, (performance.now() - sist) / SIS);
      if (straks == null || ms > straks + 1500) straks = ms;
      if (ms >= straks) { op.tik?.(n++, p); laatst = ms; straks = Math.max(straks + tempo(ms), ms + 60); }
      tekening.beeld(ms, { rustig, sis, n });
      const klap = Math.exp(-(ms - laatst) / 90), tril = Math.max(p * p, sis * 1.3);
      plaat.style.transform = rustig ? '' : `rotate(${(Math.sin(ms / 31) * 4 * tril).toFixed(2)}deg) scale(${(1 + .06 * klap + .07 * p + .1 * sis).toFixed(3)})`;
    },
  };
}
