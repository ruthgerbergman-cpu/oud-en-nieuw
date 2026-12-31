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
  ronde: () => [392, 523, 659].forEach((f, i) => toon(f, i * .12, .25)),
  feest: () => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => toon(f, i * .15, i === 6 ? 1 : .2)),
  knal: () => toon(90 + Math.random() * 60, 0, .3, { soort: 'square', sterk: .08, naar: 30, filter: 500 }),
};
