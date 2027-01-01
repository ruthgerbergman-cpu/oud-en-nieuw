// Alle effecten komen uit de browser zelf, er worden geen geluidsbestanden geladen.
import { stap, maakBed } from './deun.js';

let ac, deun = null;
export const audio = new Audio();
audio.preload = 'auto';

// Moet vanuit een tik worden aangeroepen, anders blokkeert de browser het geluid.
export function ontgrendel() {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  audio.play().catch(() => {});
}

function toon(f, start, duur, { soort = 'triangle', sterk = .2, naar = f, filter } = {}) {
  if (!ac) return;
  const t = ac.currentTime + start, o = ac.createOscillator(), g = ac.createGain();
  o.type = soort; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(naar, t + duur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(sterk, t + .02);
  g.gain.setValueAtTime(sterk, t + duur * .75); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  let uit = o;
  if (filter) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filter; o.connect(lp); uit = lp; }
  uit.connect(g).connect(ac.destination); o.start(t); o.stop(t + duur + .05);
}

// Ruis is het begin van elk slagwerk: een tik op hout, een roffel, een bekken of klappende handen.
let korrel = null;
function ruis(start, duur, { soort = 'bandpass', f = 2000, naar = f, scherp = 1, sterk = .2, op = .002 } = {}) {
  if (!ac) return;
  if (!korrel) { korrel = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = korrel.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + start, b = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
  b.buffer = korrel; b.loop = true; q.type = soort; q.Q.value = scherp; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(naar, t + duur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(sterk, t + op); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  b.connect(q).connect(g).connect(ac.destination); b.start(t, Math.random()); b.stop(t + duur + .05);
}

// Speelt een achtergronddeuntje tot er een andere sleutel (of niets) wordt gevraagd.
export function speelDeun(sleutel, { soort, nr = 0, wacht = 0, sterk = 1 } = {}) {
  if ((deun?.sleutel ?? null) === (sleutel ?? null)) { deun?.bed.gain.setTargetAtTime(sterk, ac.currentTime, .05); return; }
  if (deun) {
    const { bed, los, klok } = deun; deun = null; clearInterval(klok);
    bed.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(los, 600);
  }
  if (!sleutel || !ac) return;
  const { bed, los } = maakBed(ac, sterk);
  let n = 0, t = ac.currentTime + wacht;
  const plan = () => {
    if (t < ac.currentTime) t = ac.currentTime + .05; // het tabblad liep even achter
    while (t < ac.currentTime + .4) t += stap(ac, bed, soort, nr, n++, t);
  };
  plan(); deun = { sleutel, bed, los, klok: setInterval(plan, 120) };
}

export const geluid = {
  druk: kleur => { const f = [330, 392, 440, 523, 587, 659][kleur] ?? 440; toon(f, 0, .12, { soort: 'square', sterk: .16 }); toon(f * 1.5, .11, .3, { soort: 'square', sterk: .16 }); },
  tik: () => toon(1100, 0, .06, { soort: 'square', sterk: .07 }),
  aftel: () => toon(523, 0, .16, { sterk: .16 }),
  hoorn: () => { for (const f of [185, 233, 277]) { toon(f, 0, .45, { soort: 'sawtooth', sterk: .2, filter: 1500 }); toon(f, .52, 1.3, { soort: 'sawtooth', sterk: .22, filter: 1500, naar: f * .97 }); } },
  goed: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, i * .09, i === 3 ? .5 : .14)),
  fout: () => { toon(220, 0, .22, { soort: 'sawtooth', sterk: .14, filter: 900 }); toon(165, .22, .45, { soort: 'sawtooth', sterk: .14, filter: 900 }); },
  erbij: () => toon(500, 0, .15, { naar: 900 }),
  open: () => [659, 988].forEach((f, i) => toon(f, i * .1, .22, { sterk: .16 })), // de vraag is voorgelezen, de knoppen gaan open
  ronde: () => [392, 523, 659].forEach((f, i) => toon(f, i * .12, .25)),
  feest: () => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => toon(f, i * .15, i === 6 ? 1 : .2)),
  // Het rad: een houten tik per pen, een zwieper bij de start, een roffel vlak voor het eind en dan bekken, bellen en applaus.
  radtik: snel => { const f = 1300 + 900 * snel; ruis(0, .05, { f, scherp: 1.6, sterk: 2.6 }); toon(700 + 260 * snel, 0, .05, { soort: 'sine', sterk: .4, naar: 320 }); },
  radstart: () => { ruis(0, 1.1, { f: 350, naar: 4200, scherp: .8, sterk: 1.5, op: .4 }); ruis(.02, .3, { soort: 'lowpass', f: 180, naar: 60, sterk: 3 }); },
  roffel: duur => { for (let t = 0; t < duur; t += .042) { const p = t / duur, q = p * p; ruis(t, .1, { f: 240, scherp: .5, sterk: .5 + 2.4 * q }); ruis(t, .05, { soort: 'highpass', f: 2600, sterk: .05 + .3 * q }); } },
  radstil: () => {
    ruis(0, 2.4, { soort: 'highpass', f: 4200, sterk: .38 }); ruis(0, .4, { soort: 'lowpass', f: 150, naar: 45, sterk: 2.4 });
    [784, 1047, 1319, 1568].forEach((f, i) => { toon(f, .05 + i * .09, 1.1, { soort: 'sine', sterk: .12 }); toon(f * 2.76, .05 + i * .09, .35, { soort: 'sine', sterk: .035 }); });
  },
  applaus: (duur = 2.8) => { for (let i = 0; i < duur * 75; i++) { const t = .15 + Math.random() * duur, p = Math.min(1, t / .5) * (1 - (t / (duur + .2)) ** 2); ruis(t, .04 + Math.random() * .05, { f: 900 + Math.random() * 1300, scherp: 1.1, sterk: Math.max(.01, 1.2 * p) }); } },
  // De bom: tik en tak om en om, steeds scherper. mis: fout, of telt niet. sis: het laatste stukje lont. hup: hij springt naar het volgende team. lont: sissend aangestoken. boem: de knal.
  bomtik: (n, p) => { const f = (n % 2 ? 1250 : 1750) + 900 * p; ruis(0, .05, { f, scherp: 2.2, sterk: 2.2 + 1.6 * p }); toon(f * .55, 0, .06, { soort: 'square', sterk: .1 + .06 * p, filter: 2600 }); if (p > .55) toon(70, 0, .12, { soort: 'sine', sterk: .34 * p, naar: 45 }); },
  mis: () => { toon(185, 0, .15, { soort: 'square', sterk: .3, filter: 1400 }); toon(139, .17, .34, { soort: 'square', sterk: .34, filter: 1400 }); },
  hup: () => { toon(260, 0, .22, { soort: 'triangle', sterk: .34, naar: 920 }); toon(980, .2, .12, { soort: 'sine', sterk: .2 }); },
  sis: () => { ruis(0, .68, { soort: 'highpass', f: 2600, naar: 9000, sterk: .7, op: .55 }); toon(320, 0, .66, { soort: 'sawtooth', sterk: .1, naar: 1500, filter: 2400 }); },
  lont: () => { ruis(0, 1.5, { soort: 'highpass', f: 5200, sterk: .22, op: .2 }); ruis(0, .25, { f: 2600, scherp: .7, sterk: .8 }); },
  boem: () => {
    ruis(0, 2.6, { soort: 'lowpass', f: 1500, naar: 60, scherp: .5, sterk: .95, op: .004 }); ruis(0, .18, { soort: 'highpass', f: 1800, sterk: .3 });
    toon(120, 0, 1.3, { soort: 'sine', sterk: .5, naar: 26 }); toon(58, .05, 1.6, { soort: 'triangle', sterk: .26, naar: 24 });
    for (let i = 0; i < 26; i++) ruis(.35 + Math.random() * 1.7, .06, { f: 600 + Math.random() * 2600, scherp: 2, sterk: .5 * Math.random() }); // brokstukken
  },
  knal: () => toon(90 + Math.random() * 60, 0, .3, { soort: 'square', sterk: .08, naar: 30, filter: 500 }),
};
