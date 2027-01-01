// Het Grote Rad, voor de tv en voor de teamtelefoon. Het rad is één plaatje dat de browser draait, dus het hapert niet.
const teken = {
  hints: '<circle cx="0" cy="-27" r="11"/><path d="M-34-22-14-8 0-12 14-8 34-22 39-15 15 6V20L24 44H11L0 22-11 44H-24L-15 20V6L-39-15Z"/>',
  teken: '<path d="M-30 42-25 16 14-37A9 9 0 0 1 27-39L36-32A9 9 0 0 1 37-19L-3 33Z"/><path d="M-30 42-25 16-3 33Z" fill="#fff5e1"/><path d="M-30 42-28 30-19 37Z"/>',
  wie: '<path d="M-20-16A21 21 0 1 1 9 4C2 8 1 12 1 20H-13C-13 7-10 0-1-5 6-9 7-13 7-17A8 8 0 0 0-8-16Z"/><circle cx="-6" cy="34" r="9"/>',
  bom: '<circle cx="-4" cy="12" r="31"/><path d="M8-26 24-10 15-1-1-17Z"/><path d="M18-20C22-38 38-38 40-24" fill="none" stroke="#0b1c29" stroke-width="6" stroke-linecap="round"/><path d="M40-34 43-27 50-24 43-20 40-12 36-20 29-23 36-27Z"/><path d="M-25 4A22 22 0 0 1-10-11" fill="none" stroke="#ff9ad5" stroke-width="6" stroke-linecap="round"/>',
  dubbel: '<text y="20" text-anchor="middle" font-size="62">×2</text>',
  kies: '<path d="M0-42 12-14 42-12 19 8 27 38 0 21-27 38-19 8-42-12-12-14Z"/>',
};
export const VAK = {
  hints: { naam: 'Hints', kort: ['Hints'], kleur: '#ff7a66', uitleg: 'Eén teamgenoot beeldt uit, de rest raadt.' },
  teken: { naam: 'Teken het!', kort: ['Teken', 'het!'], kleur: '#5cc3ff', uitleg: 'Eén teamgenoot tekent, de rest raadt.' },
  wie: { naam: 'Wie ben ik?', kort: ['Wie', 'ben ik?'], kleur: '#c3a6ff', uitleg: 'Voor alle teams! Weet je het? Druk zo snel je kunt.' },
  bom: { naam: 'De bom!', kort: ['De bom!'], kleur: '#ff9ad5', uitleg: 'Voor alle teams! Geef hem door voordat hij knalt.' },
  dubbel: { naam: 'Dubbel!', kort: ['Dubbel!'], kleur: '#ffd23f', uitleg: 'De volgende opdracht telt dubbel. Draai nog een keer!' },
  kies: { naam: 'Kies zelf!', kort: ['Kies', 'zelf!'], kleur: '#4fd18b', uitleg: 'Het team kiest zelf wat het wordt.' },
};
export const icoon = d => `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="#0b1c29" font-family="Dela Gothic One, sans-serif">${teken[d]}</g></svg>`;

const punt = (r, graden) => { const a = graden * Math.PI / 180; return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`; };
const R = 430, LAMPEN = 28;

// knop: op de telefoon zit de knop DRAAI! in het midden, op de tv de buzzer van de quiz.
export function radHtml(vakken, knop = '') {
  const stap = 360 / vakken.length, pennen = vakken.length * 2;
  const vak = (d, i) => `<g class="radvak" data-i="${i}" transform="rotate(${i * stap})"><path d="M0 0L${punt(R, -stap / 2)}A${R} ${R} 0 0 1 ${punt(R, stap / 2)}Z" fill="${VAK[d].kleur}" stroke="#0b1c29" stroke-width="7"/>
    <g transform="translate(0 -232) scale(1.25)" font-size="0">${teken[d].replace('font-size="62"', 'font-size="58"')}</g>${VAK[d].kort.map((t, n, a) => `<text y="${-352 + (n - (a.length - 1) / 2) * 42 + 6}" text-anchor="middle" font-size="${vakken.length > 8 ? 34 : vakken.length > 6 ? 38 : 44}">${t}</text>`).join('')}</g>`;
  return `<div class="rad"><div class="wiel"><svg class="schijf" viewBox="-500 -500 1000 1000" aria-hidden="true"><defs><radialGradient id="glans" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b1c29" stop-opacity=".26"/></radialGradient></defs>
      <g fill="#0b1c29" font-family="Dela Gothic One, Arial Black, sans-serif"><circle r="${R}"/>${vakken.map(vak).join('')}</g><circle r="${R}" fill="url(#glans)"/>
      ${Array.from({ length: pennen }, (_, i) => `<circle r="9" fill="#fff5e1" stroke="#0b1c29" stroke-width="4" transform="rotate(${(i + 1) * 360 / pennen}) translate(0 ${-R + 16})"/>`).join('')}</svg></div>
    <svg class="rand" viewBox="-500 -500 1000 1000" aria-hidden="true"><circle r="462" fill="none" stroke="#0b1c29" stroke-width="74"/><circle r="462" fill="none" stroke="#d98a12" stroke-width="58"/><circle r="470" fill="none" stroke="#ffd23f" stroke-width="26"/>
      ${Array.from({ length: LAMPEN }, (_, i) => `<circle class="lamp${i % 2 ? ' om' : ''}" r="13" transform="rotate(${(i + .5) * 360 / LAMPEN}) translate(0 -463)"/>`).join('')}</svg>
    ${knop || '<svg class="naaf" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="#0b1c29"/><circle r="84" fill="#ffd23f"/><circle cy="9" r="62" fill="#a33"/><circle cy="-4" r="62" fill="#ff7a66"/><ellipse cx="-16" cy="-32" rx="26" ry="13" fill="#fff" opacity=".55" transform="rotate(-24 -16 -32)"/></svg>'}
    <svg class="pijl" viewBox="-50 -40 100 150" aria-hidden="true"><path d="M-36-12A38 38 0 0 1 36-12C36 14 12 54 0 100-12 54-36 14-36-12Z" fill="#e3142d" stroke="#0b1c29" stroke-width="8" stroke-linejoin="round"/><circle cy="-6" r="14" fill="#fff5e1" stroke="#0b1c29" stroke-width="6"/></svg></div>`;
}

// Een klein tikje terug, dan hard op gang en heel langzaam uitrollen.
const AANLOOP = .05;
function plek(p) {
  if (p <= 0) return 0; if (p >= 1) return 1;
  if (p < AANLOOP) return -.004 * Math.sin(Math.PI * p / AANLOOP);
  const u = (p - AANLOOP) / (1 - AANLOOP), op = Math.min(1, u / .14);
  return (1 - (1 - u) ** 2.6) * op * op * (3 - 2 * op);
}

// Houdt het rad bij. stand(rad, eind, rustig) bij elk bericht, en beeld() bij elk beeldje.
// op.tik(snel) bij elke pen langs de pijl, op.spanning() als het bijna stilstaat.
export function maakRad(el, op = {}) {
  const schijf = el.querySelector('.schijf'), pijl = el.querySelector('.pijl'), pennen = el.querySelectorAll('.radvak').length * 2;
  let r = null, eind = 0, sleutel = '', rustig = false, tel = null, laatste = 0, spannend = false, hoekWas = 0, uitslag = 0;
  const zet = h => { schijf.style.transform = `rotate(${h.toFixed(2)}deg)`; };
  return {
    stand(rad, e, stil) {
      r = rad; rustig = stil;
      const s = `${rad.nr}/${rad.n}/${rad.staat === 'draait'}`;
      if (s !== sleutel) { sleutel = s; eind = e; tel = null; spannend = false; } // het eind maar één keer overnemen, anders schokt het
      el.dataset.staat = rad.staat === 'wacht' || rad.staat === 'draait' ? rad.staat : 'klaar';
      const stap = 720 / pennen, boven = rad.staat === 'wacht' || rad.staat === 'draait' ? -1 : ((Math.round(-rad.hoek / stap) % rad.vakken.length) + rad.vakken.length) % rad.vakken.length;
      el.querySelectorAll('.radvak').forEach((v, i) => v.classList.toggle('uit', boven >= 0 && i !== boven));
      if (rad.staat !== 'draait') { zet(rad.hoek); pijl.style.transform = ''; }
    },
    beeld() {
      if (r?.staat !== 'draait') return;
      const p = 1 - (eind - performance.now()) / r.duur, h = r.van + (r.hoek - r.van) * plek(p), per = 360 / pennen, n = Math.floor(h / per);
      zet(h);
      const snel = Math.abs(h - hoekWas); hoekWas = h;
      // De pijl wordt door elke pen opzij geduwd en klapt dan terug.
      const deel = h / per - n; uitslag = snel > per * .6 ? -22 - 6 * Math.sin(performance.now() / 17) : -30 * Math.max(0, deel - .45) / .55;
      pijl.style.transform = rustig ? '' : `rotate(${uitslag.toFixed(1)}deg)`;
      if (tel !== null && n !== tel && performance.now() - laatste > 42) { laatste = performance.now(); op.tik?.(Math.min(1, snel / per)); }
      tel = n;
      if (!spannend && p > .66) { spannend = true; op.spanning?.((eind - performance.now()) / 1000); }
    },
  };
}
