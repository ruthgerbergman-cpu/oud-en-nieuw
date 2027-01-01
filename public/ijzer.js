// De bom voor de volwassenen: een zware ijzeren bom met een touwlont die echt opbrandt. Het ijzer is een vaste tekening,
// de lont, vonken en rook worden er elk beeldje overheen getekend.
const VAK = [-190, -215, 400, 410], MAAT = [-260, -290, 540, 520]; // het doek is groter dan de tekening, dan worden vonken en rook niet afgesneden (zie .ijzer canvas)
const PAD = 'M71-73C92-118 148-142 176-104 200-66 152-26 128-62 104-104 150-196 62-196-18-196-58-196-100-152-122-126-146-122-170-146';
const BARST = [ // van buiten naar binnen: hoe langer het duurt, hoe meer er openbarsten
  'M-96 96-70 88-58 104-34 96-22 112M-58 104-62 126', 'M104 30 80 40 72 62 50 66 44 86M72 62 90 78', 'M-20-54-12-30-30-14-18 8-34 24M-30-14-54-8',
  'M6 176 2 150 20 136 14 116 34 104M20 136 42 142', 'M-110 30-86 34-74 22-56 34M60-36 50-14 64 2 52 20',
];
let nr = 0;
export const ijzerHtml = () => { const id = `ij${++nr}`; return `<div class="bomplaat ijzer"><svg viewBox="${VAK.join(' ')}" aria-hidden="true"><defs>
  <radialGradient id="${id}a" cx=".34" cy=".26" r=".82"><stop offset="0" stop-color="#8495a3"/><stop offset=".16" stop-color="#4f5d69"/><stop offset=".42" stop-color="#252e37"/><stop offset=".74" stop-color="#0c1116"/><stop offset="1" stop-color="#040608"/></radialGradient>
  <radialGradient id="${id}b" cx=".5" cy=".5" r=".5"><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset=".94" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></radialGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2=".25"><stop offset=".52" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}m"><rect x="-190" y="-215" width="400" height="410" fill="url(#${id}c)"/></mask>
  <linearGradient id="${id}d"><stop offset="0" stop-color="#3d2a0d"/><stop offset=".16" stop-color="#a87a2c"/><stop offset=".34" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#c8933a"/><stop offset=".8" stop-color="#6d4a17"/><stop offset="1" stop-color="#2a1b07"/></linearGradient>
  <radialGradient id="${id}e" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#ff6a1c" stop-opacity=".95"/><stop offset=".45" stop-color="#e63a0c" stop-opacity=".78"/><stop offset="1" stop-color="#8f0b00" stop-opacity=".2"/></radialGradient>
  <radialGradient id="${id}f"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#e8f3ff" stop-opacity=".4"/><stop offset="1" stop-color="#e8f3ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}g"><stop offset="0" stop-opacity=".75"/><stop offset=".6" stop-opacity=".45"/><stop offset="1" stop-opacity="0"/></radialGradient><clipPath id="${id}k"><circle cy="60" r="117"/></clipPath></defs>
  <ellipse cx="4" cy="179" rx="122" ry="14" fill="url(#${id}g)"/>
  <g transform="translate(0 60) rotate(28)"><path d="M-41-104V-122Q-41-128-35-128H35Q41-128 41-122V-104Q0-90-41-104Z" fill="url(#${id}d)"/><path d="M-31-128V-149H31V-128Q0-120-31-128Z" fill="url(#${id}d)"/><path d="M-31-142Q0-134 31-142M-31-135Q0-127 31-135M-41-112Q0-100 41-112" fill="none" stroke="#2a1b07" stroke-opacity=".65" stroke-width="2.4"/><ellipse cy="-149" rx="31" ry="8.5" fill="#e0b456"/><ellipse cy="-149" rx="25" ry="6.4" fill="#5a3c10"/><ellipse cy="-148" rx="14" ry="4" fill="#080502"/></g>
  <circle cy="60" r="118" fill="url(#${id}a)"/>
  <g clip-path="url(#${id}k)"><path d="M-118 66Q0 112 118 66" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="4"/><path d="M-118 69.500Q0 115.500 118 69.500" fill="none" stroke="#9fb2c1" stroke-opacity=".22" stroke-width="2"/>
  ${[[-88, 92], [-48, 106], [0, 111], [48, 106], [88, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.500" fill="#1b232b" stroke="#000" stroke-opacity=".7" stroke-width="1.500"/><circle cx="${x - 1.5}" cy="${y - 1.8}" r="2" fill="#a9bac7" fill-opacity=".7"/>`).join('')}
  <circle class="gloed" cy="60" r="118" fill="url(#${id}e)" opacity="0"/>
  ${BARST.map(d => `<g class="barst" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity="0"><path d="${d}" stroke="#ff3d0a" stroke-opacity=".28" stroke-width="17"/><path d="${d}" stroke="#ff6a14" stroke-opacity=".6" stroke-width="8"/><path d="${d}" stroke="#ffd35c" stroke-width="4"/><path d="${d}" stroke="#fffbe6" stroke-width="1.600"/></g>`).join('')}</g>
  <circle cy="60" r="118" fill="url(#${id}b)" mask="url(#${id}m)" class="rand"/>
  <ellipse cx="-46" cy="0" rx="40" ry="24" transform="rotate(-38 -46 0)" fill="url(#${id}f)"/><ellipse cx="-58" cy="-10" rx="13" ry="6.500" transform="rotate(-40 -58 -10)" fill="#fff" fill-opacity=".9"/><path d="M-101 92A106 106 0 0 0-58 148" fill="none" stroke="#dcebf7" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/></svg><canvas></canvas></div>`; };

// Een zachte vlek, één keer gemaakt en daarna steeds hergebruikt: veel lichter dan elke keer een verloop uitrekenen.
const vlekken = {};
export function vlek(kleuren) {
  return vlekken[kleuren] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); kleuren.split(' ').forEach((k, i, l) => g.addColorStop(i / (l.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
}
const VUUR = '#ffffff #fff3b0 #ffb52ecc #ff5a1466 #ff3a0000', GLOED = '#ffb347aa #ff7a1f55 #ff5a0000', ROOK = '#d9dde166 #b9c0c733 #b9c0c700';
const stip = (c, v, x, y, r, a = 1) => { c.globalAlpha = a; c.drawImage(v, x - r, y - r, r * 2, r * 2); };

// Hoeveel lont er nog is. In het begin brandt hij snel, daarna steeds langzamer: hij is na 20 seconden al meer dan de helft kwijt, maar nooit voorspelbaar op.
export const lontOver = ms => Math.exp(-ms / 23_000);

export function maakIjzer(el) {
  const doek = el.querySelector('canvas'), c = doek.getContext('2d'), gloed = el.querySelector('.gloed'), barsten = [...el.querySelectorAll('.barst')];
  const pad = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pad.setAttribute('d', PAD); const lang = pad.getTotalLength(), N = 260;
  const p = Array.from({ length: N + 1 }, (_, i) => pad.getPointAtLength(lang * i / N)), dwars = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(N, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [-(b.y - a.y) / l, (b.x - a.x) / l]; });
  let vonken = [], rook = [], toen = null, stand = '';
  const bij = f => { const i = Math.min(N - 1, Math.floor(f * N)), r = f * N - i; return { i, x: p[i].x + (p[i + 1].x - p[i].x) * r, y: p[i].y + (p[i + 1].y - p[i].y) * r }; };
  const lijn = (e, breed, kleur, dx = 0, van = 0) => { c.beginPath(); for (let i = van; i <= e.i; i++) c.lineTo(p[i].x + dwars[i][0] * dx, p[i].y + dwars[i][1] * dx); c.lineTo(e.x + dwars[e.i][0] * dx, e.y + dwars[e.i][1] * dx); c.lineWidth = breed; c.strokeStyle = kleur; c.stroke(); };
  function touw(e, brandt) {
    c.globalAlpha = 1; c.lineCap = 'round'; c.lineJoin = 'round';
    lijn(e, 15, '#1d1206'); lijn(e, 11, '#b98f52'); lijn(e, 4.5, '#ecd29a', -2); lijn(e, 2.5, '#6e4c22', 4);
    c.lineWidth = 1.9; c.strokeStyle = '#64441c'; c.beginPath(); // de slag van het touw
    for (let i = 3; i < e.i - 2; i += 3) { const a = p[i], b = p[i + 3], [nx, ny] = dwars[i]; c.moveTo(a.x - nx * 5.2, a.y - ny * 5.2); c.lineTo(b.x + nx * 5.2, b.y + ny * 5.2); } c.stroke();
    if (brandt) for (let j = 0; j < 7; j++) { const i = e.i - j; if (i < 0) break; c.globalAlpha = .9 - j * .12; c.fillStyle = j < 2 ? '#ff6a1a' : '#120b05'; c.beginPath(); c.arc(p[i].x, p[i].y, 6.6 - j * .15, 0, 7); c.fill(); }
  }
  // ms: hoe lang hij al brandt. sis: 0 tot 1, het laatste stukje lont schiet weg. uit: nog niet aangestoken.
  return {
    beeld(ms, { rustig, sis = 0, uit } = {}) {
      const b = doek.clientWidth, h = doek.clientHeight; if (!b) return; const px = Math.min(2, devicePixelRatio || 1), bw = Math.round(b * px), bh = Math.round(h * px); if (doek.width !== bw || doek.height !== bh) { doek.width = bw; doek.height = bh; }
      const nu = performance.now(), dt = Math.min(.05, toen == null ? .016 : (nu - toen) / 1000); toen = nu;
      const heet = uit ? 0 : Math.min(1, Math.max(sis, 1 - lontOver(Math.max(0, ms - 8000)) ** 1.15)), f = uit ? 1 : Math.max(.004, lontOver(ms) * (1 - sis)), e = bij(f);
      const s = `${Math.round(heet * 40)}`; if (s !== stand) { stand = s; gloed.setAttribute('opacity', (.85 * heet ** 2.2).toFixed(2)); barsten.forEach((g, i) => g.setAttribute('opacity', Math.max(0, Math.min(1, (heet - .3 - i * .12) / .14)).toFixed(2))); }
      c.setTransform(bw / MAAT[2], 0, 0, bh / MAAT[3], -MAAT[0] * bw / MAAT[2], -MAAT[1] * bh / MAAT[3]); c.globalCompositeOperation = 'source-over'; c.clearRect(...MAAT);
      if (uit) { touw(e, false); return; }
      if (!rustig) { // rook achter de lont
        if (Math.random() < dt * (16 + 40 * sis)) rook.push({ x: e.x, y: e.y - 6, vx: -6 + Math.random() * 22, vy: -34 - Math.random() * 26, r: 7, t: 0, d: 1.5 + Math.random() });
        rook = rook.filter(q => (q.t += dt) < q.d); for (const q of rook) { q.x += q.vx * dt; q.y += q.vy * dt; q.r += 17 * dt; stip(c, vlek(ROOK), q.x, q.y, q.r, .8 * (1 - q.t / q.d)); }
      }
      touw(e, true);
      const flik = rustig ? 1 : .8 + .2 * Math.sin(nu / 37) + .22 * Math.random();
      c.save(); c.beginPath(); c.arc(0, 60, 117, 0, 7); c.clip(); c.globalCompositeOperation = 'lighter'; const d = Math.hypot(e.x, e.y - 60), dicht = Math.min(1, 118 / d); stip(c, vlek(GLOED), e.x * dicht * .94, 60 + (e.y - 60) * dicht * .94, 84, .85 * flik * Math.max(.15, 1 - (d - 118) / 190)); c.restore(); // het vuur schijnt op het ijzer
      c.globalCompositeOperation = 'source-over'; stip(c, vlek(GLOED), e.x, e.y, 54 * flik + 40 * sis, .8);
      if (!rustig) {
        const erbij = dt * (150 + 190 * heet + 500 * sis); for (let i = Math.floor(erbij + Math.random()); i > 0; i--) { const a = Math.random() * 6.283, v = 50 + 230 * Math.random() ** 1.6; vonken.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 46, t: 0, d: .16 + .5 * Math.random() ** 1.5, w: 1 + 2 * Math.random() }); }
        vonken = vonken.filter(q => (q.t += dt) < q.d).slice(-220);
        for (const q of vonken) { q.vy += 330 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const l = q.t / q.d; c.globalAlpha = 1 - l * l; c.strokeStyle = l < .3 ? '#fffbe0' : l < .62 ? '#ffc933' : '#ff6a14'; c.lineWidth = q.w * (1 - .5 * l); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .034, q.y - q.vy * .034); c.stroke(); }
      }
      stip(c, vlek(VUUR), e.x, e.y, (15 + 10 * sis) * flik, 1); c.globalAlpha = 1;
    },
  };
}

// De knal: vuurbal, schokgolf, scherven en rook over het hele scherm, in twee seconden voorbij.
export function vuurbal(doek, x0, y0, klaar) {
  const c = doek.getContext('2d'), W = doek.width = Math.min(1280, innerWidth), H = doek.height = Math.round(W * innerHeight / innerWidth), E = H / 100, k = (n, f) => Array.from({ length: n }, f), r = Math.random, x = x0 * W, y = y0 * H;
  const straal = (min, max) => { const a = r() * 6.283, v = (min + (max - min) * r() ** .7) * E; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v }; };
  const vuur = k(64, () => ({ ...straal(8, 150), r: (7 + 13 * r()) * E, d: .45 + .75 * r(), w: .05 * r() })), rook = k(34, () => ({ ...straal(10, 95), r: (9 + 12 * r()) * E, d: 1.3 + .8 * r(), w: .12 + .2 * r() })), vonk = k(190, () => ({ ...straal(50, 330), x, y, d: .5 + 1.2 * r(), b: (.25 + .5 * r()) * E })), scherf = k(20, () => ({ ...straal(70, 230), x, y, a: r() * 6, va: -9 + 18 * r(), m: (1 + 2.3 * r()) * E, h: k(5, () => .5 + .6 * r()) }));
  const begin = performance.now(); let toen = begin;
  requestAnimationFrame(function stap(nu) {
    const t = Math.max(0, nu - begin) / 1000, dt = Math.min(.05, Math.max(0, nu - toen) / 1000); toen = nu; if (t > 2.3 || !doek.isConnected) return klaar?.();
    const weg = (q, rem) => (1 - Math.exp(-rem * (t - q.w))) / rem; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    for (const q of rook) { const l = (t - q.w) / q.d; if (l > 0 && l < 1) stip(c, vlek('#2b2422ee #3a302caa #4a3d3800'), x + q.vx * weg(q, 2.6), y + q.vy * weg(q, 2.6) - 9 * E * l, q.r * (1 + 1.9 * l), .9 * (1 - l) * Math.min(1, l * 7)); }
    c.globalCompositeOperation = 'lighter';
    for (const q of vuur) { const l = (t - q.w) / q.d; if (l > 0 && l < 1) stip(c, vlek(l < .3 ? '#fffbe8ff #ffe27acc #ffa32600' : l < .62 ? '#ffd257ee #ff8a1faa #ff4a0000' : '#ff6a1ab0 #c22a0a70 #7a120000'), x + q.vx * weg(q, 3.4), y + q.vy * weg(q, 3.4) - 5 * E * l, q.r * (1 + 1.2 * l), 1 - l ** 2); }
    c.globalCompositeOperation = 'source-over'; for (const q of rook.slice(0, 16)) { const l = (t - q.w - .1) / q.d; if (l > 0 && l < 1) stip(c, vlek('#1d1412cc #2b1d1877 #2b1d1800'), x + q.vx * 1.25 * weg(q, 2.4), y + q.vy * 1.25 * weg(q, 2.4) - 12 * E * l, q.r * (.7 + 1.5 * l), .75 * (1 - l) * Math.min(1, l * 5)); } // donkere rook door het vuur heen
    c.globalCompositeOperation = 'lighter';
    if (t < .55) { const l = t / .55; c.globalAlpha = (1 - l) * .9; c.strokeStyle = '#fff0c4'; c.lineWidth = 5 * E * (1 - l); c.beginPath(); c.ellipse(x, y, 12 * E + 105 * E * l ** .6, 9 * E + 76 * E * l ** .6, 0, 0, 7); c.stroke(); }
    c.lineCap = 'round'; for (const q of vonk) { const l = t / q.d; if (l >= 1) continue; q.vx *= 1 - 1.5 * dt; q.vy = q.vy * (1 - 1.5 * dt) + 120 * E * dt; q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = 1 - l * l; c.strokeStyle = l < .3 ? '#fff6cf' : l < .65 ? '#ffc02e' : '#ff5a14'; c.lineWidth = q.b; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .03, q.y - q.vy * .03); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; for (const q of scherf) { q.vy += 190 * E * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; c.globalAlpha = Math.min(1, (2.3 - t) * 2); c.fillStyle = t < .35 ? '#7c3a1c' : '#10161c'; c.beginPath(); q.h.forEach((h, i) => c.lineTo(q.x + Math.cos(q.a + i * 1.257) * q.m * h, q.y + Math.sin(q.a + i * 1.257) * q.m * h)); c.fill(); }
    requestAnimationFrame(stap);
  });
}
