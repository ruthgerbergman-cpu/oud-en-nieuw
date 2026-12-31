// Zelfgemaakte achtergronddeuntjes, noot voor noot door de browser gespeeld.
// Noten zijn midinummers, elk teken in een melodie is een achtste. Per maat: grondtoon, akkoord en de achtsten.
// slag: op welke achtsten het akkoord klinkt. bas: op welke achtsten de bas klinkt (0 = grondtoon, 1 = kwint).
const _ = 0;
const DENK = [
  { naam: 'vrolijk', bpm: 108, zwaai: .16, slag: [2, 6], bas: { 0: 0, 4: 1 }, maten: [
    [48, [64, 67, 69], [76, _, 79, _, 81, 79, _, 76]], [45, [64, 67, 72], [72, _, 76, _, 69, _, _, _]],
    [50, [65, 69, 72], [74, _, 77, _, 81, 77, _, 74]], [43, [65, 71, 74], [71, _, 74, _, 67, _, _, _]],
    [48, [64, 67, 69], [76, _, 79, _, 84, 83, _, 81]], [45, [64, 67, 72], [79, _, 76, _, 72, _, _, _]],
    [50, [65, 69, 72], [77, _, 74, _, 69, _, 74, _]], [43, [65, 71, 74], [74, _, _, 71, 67, _, _, _]],
  ] },
  { naam: 'geheimzinnig', bpm: 116, zwaai: .16, slag: [2, 6], bas: { 0: 0, 4: 1 }, maten: [
    [45, [60, 64, 69], [69, _, 72, _, 76, _, 74, 72]], [45, [60, 64, 69], [71, _, 72, _, 69, _, _, _]],
    [41, [60, 65, 69], [69, _, 72, _, 77, _, 76, 72]], [40, [59, 62, 68], [71, _, 68, _, 64, _, _, _]],
    [45, [60, 64, 69], [81, _, 79, _, 76, _, 74, 72]], [50, [62, 65, 69], [74, _, 77, _, 74, _, _, _]],
    [40, [59, 62, 68], [71, 72, 74, _, 71, _, 68, _]], [45, [60, 64, 69], [69, _, _, 76, 69, _, _, _]],
  ] },
  { naam: 'zomers', bpm: 126, zwaai: 0, slag: [0, 3, 6], bas: { 0: 0, 3: 1, 6: 0 }, maten: [
    [53, [60, 65, 69], [72, _, _, 77, _, _, 81, _]], [50, [62, 65, 69], [79, _, 77, _, 74, _, _, _]],
    [46, [62, 65, 70], [70, _, _, 74, _, _, 77, _]], [48, [60, 64, 70], [76, _, 74, _, 72, _, _, _]],
    [53, [60, 65, 69], [81, _, _, 77, _, _, 72, _]], [50, [62, 65, 69], [74, _, 77, _, 79, _, 81, _]],
    [46, [62, 65, 70], [82, _, 79, _, 77, _, 74, _]], [48, [60, 64, 70], [72, _, 76, _, 79, _, 76, _]],
  ] },
  { naam: 'walsje', bpm: 138, zwaai: 0, slag: [2, 4], bas: { 0: 0 }, maten: [
    [43, [62, 67, 71], [74, _, _, _, 71, _]], [43, [62, 67, 71], [79, _, _, _, 78, 79]],
    [48, [60, 64, 67], [76, _, _, _, 72, _]], [50, [60, 66, 69], [69, _, _, _, _, _]],
    [43, [62, 67, 71], [71, _, 74, _, 79, _]], [40, [64, 67, 71], [83, _, _, _, 79, _]],
    [45, [60, 64, 67], [81, _, 79, _, 76, _]], [50, [60, 66, 69], [74, _, _, _, 72, _]],
  ] },
  { naam: 'stoer', bpm: 96, zwaai: .3, slag: [2, 6], bas: { 0: 0, 3: 0, 4: 1, 7: 0 }, maten: [
    [40, [59, 64, 67], [76, _, 74, 76, _, 71, _, _]], [40, [59, 64, 67], [_, 67, 69, 70, 71, _, _, _]],
    [45, [60, 64, 67], [76, _, 74, 76, _, 72, _, _]], [40, [59, 64, 67], [_, 71, 74, 71, 69, 67, 64, _]],
    [47, [63, 66, 69], [78, _, 75, _, 71, _, _, _]], [45, [60, 64, 67], [76, _, 72, _, 69, _, _, _]],
    [40, [59, 64, 67], [_, 67, 69, 70, 71, 74, 76, _]], [47, [63, 66, 69], [71, _, _, _, 71, _, _, _]],
  ] },
  { naam: 'speeldoosje', bpm: 104, zwaai: 0, slag: [], bas: { 0: 0 }, breek: true, maten: [
    [51, [63, 67, 70], [82, _, _, 79, 75, _, _, _]], [48, [63, 67, 72], [79, _, _, 75, 72, _, _, _]],
    [44, [63, 68, 72], [80, _, _, 84, 80, _, 75, _]], [46, [62, 65, 70], [77, _, _, _, _, _, _, _]],
    [51, [63, 67, 70], [82, _, 84, _, 87, _, _, _]], [48, [63, 67, 72], [84, _, _, 79, 75, _, _, _]],
    [44, [63, 68, 72], [80, _, 79, _, 77, _, 75, _]], [46, [62, 65, 70], [77, _, _, 74, 70, _, _, _]],
  ] },
  { naam: 'marsje', bpm: 112, zwaai: 0, slag: [1, 3, 5, 7], bas: { 0: 0, 2: 1, 4: 0, 6: 1 }, maten: [
    [46, [62, 65, 70], [77, _, 74, 77, 82, _, 77, _]], [46, [62, 65, 70], [74, _, 77, _, 70, _, _, _]],
    [51, [63, 67, 70], [79, _, 75, 79, 82, _, 79, _]], [53, [60, 63, 69], [77, _, _, _, _, _, _, _]],
    [46, [62, 65, 70], [77, _, 74, 77, 82, _, 86, _]], [43, [62, 65, 70], [86, _, 82, _, 79, _, _, _]],
    [48, [60, 63, 67], [75, _, 79, _, 84, _, 82, _]], [53, [60, 63, 69], [81, _, 79, 81, 84, _, _, _]],
  ] },
];
const SPANNING = [
  { bpm: 126, bas: [45, 45, 48, 45, 50, 45, 51, 50], tik: [101, 96] },            // sluipend
  { bpm: 138, bas: [43, _, 43, 46, _, 43, 49, 48], tik: [98, 98] },               // hinkend
  { bpm: 120, bas: [38, 50, 38, 50, 41, 53, 40, 52], tik: [103, 91] },            // springend
  { bpm: 132, bas: [47, 48, 47, 48, 47, 48, 51, 48], tik: [96, 100] },            // zoemend
];
const TOON = [0, 3, -2, 5]; // na elke ronde langs alle deuntjes een andere toonhoogte

function noot(ac, uit, midi, t, duur, sterk, filter, soort = 'triangle') {
  const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
  o.type = soort; o.frequency.value = 440 * 2 ** ((midi - 69) / 12); lp.type = 'lowpass'; lp.frequency.value = filter;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(sterk, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + duur);
  o.connect(lp).connect(g).connect(uit); o.start(t); o.stop(t + duur + .02);
}

// Volumeknop met begrenzer: goed hoorbaar naast de liedjes, zonder kraken als er veel noten samenvallen.
export function maakBed(ac, sterk) {
  const bed = ac.createGain(), rem = ac.createDynamicsCompressor();
  bed.gain.value = sterk; rem.threshold.value = -22; rem.knee.value = 10; rem.ratio.value = 8; rem.attack.value = .002; rem.release.value = .1;
  bed.connect(rem).connect(ac.destination);
  return { bed, los: () => rem.disconnect() };
}

// Zet achtste nummer n van deuntje nr klaar op tijd t en geeft terug hoe lang die duurt.
export function stap(ac, uit, soort, nr, n, t) {
  if (soort === 'spanning') {
    const { bpm, bas, tik } = SPANNING[nr % SPANNING.length], achtste = 60 / bpm / 2;
    const op = Math.min(5, Math.floor(n / 16)); // elke twee maten een halve toon hoger
    if (bas[n % 8]) noot(ac, uit, bas[n % 8] + op, t, .2, .13, 900, 'sawtooth');
    if (n % 2 === 0) noot(ac, uit, tik[n % 4 ? 1 : 0], t, .05, .035, 6000, 'square');
    if (n % 8 === 0) noot(ac, uit, bas[0] + 12 + op, t, .8, .05, 1200);
    return achtste;
  }
  const d = DENK[nr % DENK.length], hoger = TOON[Math.floor(nr / DENK.length) % TOON.length], achtste = 60 / d.bpm / 2, lengte = d.maten[0][2].length, inMaat = n % lengte, maat = Math.floor(n / lengte);
  const [grond, akkoord, melodie] = d.maten[maat % d.maten.length];
  if (inMaat in d.bas) noot(ac, uit, (!d.bas[inMaat] ? grond : grond + 7 > 55 ? grond - 5 : grond + 7) + hoger, t, .48, d.bas[inMaat] ? .1 : .13, 700);
  if (d.slag.includes(inMaat)) for (const a of akkoord) noot(ac, uit, a + hoger, t, .16, .028, 1800);
  if (d.breek) noot(ac, uit, akkoord[[0, 1, 2, 1][inMaat % 4]] + 12 + hoger, t, .3, .03, 3000);
  // Bij de tweede keer zwijgt de melodie even, dan gaat het minder snel vervelen.
  const stil = Math.floor(maat / d.maten.length) % 2 && maat % d.maten.length < d.maten.length / 2;
  if (melodie[inMaat] && !stil) noot(ac, uit, melodie[inMaat] + hoger, t + (n % 2 ? achtste * d.zwaai : 0), d.breek ? .7 : .42, .075, d.breek ? 4000 : 2600, d.breek ? 'sine' : 'triangle');
  return achtste;
}
