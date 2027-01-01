// Puzzels voor de tikkende bom: sommen en rebussen. Een rebus is: wat je ziet, het antwoord, en drie foute antwoorden die erop lijken.
// "h = m" betekent: maak van de h een m. Alleen plaatjes die op elke telefoon en tv bestaan.
const REBUS = {
  v: [
    ['🏠 h = m', 'muis', 'luis', 'huis', 'mees'], ['🐱 k = r', 'rat', 'kat', 'mat', 'rad'], ['🌹 r = d', 'doos', 'roos', 'dans', 'loos'],
    ['👃 n = r', 'reus', 'neus', 'rust', 'keus'], ['🧀 k = b', 'baas', 'kaas', 'baan', 'haas'], ['🐑 sch = sl', 'slaap', 'schaap', 'slaaf', 'slaan'],
    ['🌙 m = b', 'baan', 'maan', 'baas', 'haan'], ['🌳 b = dr', 'droom', 'boom', 'draak', 'stroom'], ['🦶 v = gr', 'groet', 'voet', 'groep', 'groen'],
    ['👄 m = h', 'hond', 'mond', 'hand', 'rond'], ['🐶 h = m', 'mond', 'hond', 'mand', 'maand'], ['📖 b = h', 'hoek', 'boek', 'doek', 'haak'],
    ['🎂 t = k', 'kaart', 'taart', 'krant', 'staart'], ['🐍 sl = t', 'tang', 'slang', 'tank', 'stang'], ['🐻 b = p', 'peer', 'beer', 'paar', 'veer'],
    ['🍐 p = b', 'beer', 'peer', 'boer', 'baard'], ['🚪 d = g', 'geur', 'deur', 'kleur', 'scheur'], ['🐟 v = m', 'mis', 'vis', 'mus', 'mes'],
    ['🕯️ k = l', 'laars', 'kaars', 'paars', 'laag'], ['🧦 s = r', 'rok', 'sok', 'rook', 'lok'], ['🦁 l = sn', 'sneeuw', 'leeuw', 'meeuw', 'spreeuw'],
    ['🚲 f = n', 'niets', 'fiets', 'iets', 'niet'], ['🦷 t = str', 'strand', 'tand', 'band', 'strop'], ['✋ h = z', 'zand', 'hand', 'zang', 'wand'],
    ['🔥 v = z', 'zuur', 'vuur', 'duur', 'zuil'], ['🐌 sl = t', 'tak', 'slak', 'dak', 'tas'], ['🌧️ r = z', 'zegen', 'regen', 'zeven', 'wegen'],
    ['🐐 g = f', 'feit', 'geit', 'fiets', 'fit'], ['b + 👂', 'boor', 'koor', 'boer', 'door'], ['sp + 👂', 'spoor', 'spook', 'speer', 'spoel'],
    ['tr + 🥚 + n', 'trein', 'terrein', 'traan', 'brein'], ['r + 🥚 + s', 'reis', 'rijst', 'roos', 'prijs'], ['pl + 🥚 + n', 'plein', 'plan', 'klein', 'pleister'],
    ['b + 👁️', 'boog', 'hoog', 'boom', 'droog'], ['dr + 👁️', 'droog', 'droom', 'drank', 'betoog'], ['al + 💪', 'alarm', 'darm', 'alert', 'halm'],
    ['w + 💪', 'warm', 'worm', 'darm', 'wam'], ['gr + 🍦', 'grijs', 'gras', 'prijs', 'grens'], ['bew + 🍦', 'bewijs', 'beleid', 'bewust', 'onderwijs'],
    ['rad + 🍦', 'radijs', 'paradijs', 'radio', 'raadsel'], ['par + 🍦', 'Parijs', 'paradijs', 'parade', 'patrijs'],
    ['📖 + 🐛', 'boekenwurm', 'regenworm', 'boekenkast', 'leesbeest'], ['👂 + 🐛', 'oorwurm', 'oorbel', 'regenworm', 'oorlog'],
    ['💰 + 🐺', 'geldwolf', 'weerwolf', 'spaarpot', 'goudvis'], ['🐒 + 🍞', 'broodje aap', 'apenkooi', 'apennoot', 'broodtrommel'],
    ['⚔️ + 🐟', 'zwaardvis', 'zaagvis', 'maanvis', 'visgraat'], ['🌙 + 🐟', 'maanvis', 'zwaardvis', 'maanlicht', 'visstick'],
    ['🦁 + 🦷', 'leeuwentand', 'tandarts', 'leeuwenkuil', 'slagtand'], ['🐱 + 👁️', 'kattenoog', 'eksteroog', 'kattenkwaad', 'ooglap'],
  ],
  k: [
    ['☀️ + 🌼', 'zonnebloem', 'bloempot', 'zonnebril', 'paardenbloem'], ['☀️ + 👓', 'zonnebril', 'zonnebloem', 'leesbril', 'zomer'], ['❄️ + ⚽', 'sneeuwbal', 'voetbal', 'sneeuwpop', 'ijsje'],
    ['🦶 + ⚽', 'voetbal', 'handbal', 'voetstap', 'sneeuwbal'], ['✋ + 👞', 'handschoen', 'handdoek', 'handbal', 'laars'], ['🐦 + 🏠', 'vogelhuis', 'vogelnest', 'boomhut', 'hondenhok'],
    ['🌳 + 🏠', 'boomhut', 'vogelhuis', 'tent', 'boomstam'], ['🌊 + ⭐', 'zeester', 'zeehond', 'zeemeermin', 'sterren'], ['🌊 + 🐶', 'zeehond', 'hondenhok', 'zeester', 'waterrat'],
    ['🌊 + 🐴', 'zeepaardje', 'zeehond', 'paardrijden', 'zeester'], ['🚪 + 🔔', 'deurbel', 'oorbel', 'fietsbel', 'voordeur'], ['👂 + 🔔', 'oorbel', 'deurbel', 'oorpijn', 'fietsbel'],
    ['🚲 + 🔔', 'fietsbel', 'deurbel', 'fietspomp', 'oorbel'], ['💧 + 🍉', 'watermeloen', 'waterijsje', 'fruitsalade', 'waterpistool'], ['🐴 + 🌼', 'paardenbloem', 'zonnebloem', 'paardenstaart', 'paardrijden'],
    ['🍎 + 🎂', 'appeltaart', 'appelmoes', 'appelsap', 'slagroomtaart'], ['🐔 + 🍲', 'kippensoep', 'tomatensoep', 'kippenhok', 'kippenei'], ['🍅 + 🍲', 'tomatensoep', 'kippensoep', 'ketchup', 'erwtensoep'],
    ['🥜 + 🧀', 'pindakaas', 'kaasbroodje', 'pindasaus', 'kaasplank'], ['🎄 + ⚽', 'kerstbal', 'kerstman', 'sneeuwbal', 'kerstboom'], ['🏠 + 🔑', 'huissleutel', 'huisdier', 'fietssleutel', 'voordeur'],
    ['🍫 + 🥛', 'chocolademelk', 'chocopasta', 'karnemelk', 'chocoladetaart'], ['🍓 + 🍦', 'aardbeienijs', 'vanille-ijs', 'aardbeienjam', 'waterijsje'], ['🍯 + 🐝', 'honingbij', 'bijenkorf', 'honingpot', 'wesp'],
    ['🌧️ + 🧥', 'regenjas', 'regenboog', 'winterjas', 'paraplu'], ['🐶 + 🏠', 'hondenhok', 'vogelhuis', 'kattenbak', 'zeehond'], ['🐴 + 🏠', 'paardenstal', 'kippenhok', 'paardenstaart', 'hondenhok'],
    ['🍕 + 📦', 'pizzadoos', 'pizzeria', 'cadeau', 'broodtrommel'], ['📖 + 🎒', 'boekentas', 'schoolbel', 'boekenkast', 'leesboek'], ['👑 + 🏠', 'paleis', 'boerderij', 'koningin', 'kroon'],
  ],
};
export const SOORTEN = {
  v: [{ id: 'som', naam: 'Rekensommen' }, { id: 'rebus', naam: 'Rebus' }],
  k: [{ id: 'som', naam: 'Makkelijke sommen' }, { id: 'som2', naam: 'Lastige sommen' }, { id: 'rebus', naam: 'Rebus' }],
};
// Spelen er kinderen met een leeftijd mee, dan krijgt elk team een puzzel die daarbij past (zie opLeeftijd).
export const OP_LEEFTIJD = [{ id: 'som', naam: 'Sommen op leeftijd' }, { id: 'rebus', naam: 'Plaatjes op leeftijd' }];

const uit = (l, kans) => l[Math.floor(kans() * l.length)];
const schud = (l, kans) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Sommen waar je even over moet nadenken, maar die uit het hoofd kunnen.
const SOMMEN = {
  v: [
    g => { const a = g(6, 9), b = g(12, 16); return [`${a} × ${b}`, a * b]; },
    g => { const a = g(6, 9), b = g(6, 9), c = g(13, 39); return [`${a} × ${b} + ${c}`, a * b + c]; },
    g => { const a = g(6, 9), b = g(6, 9), c = g(13, 29); return [`${a} × ${b} − ${c}`, a * b - c]; },
    g => { const a = g(6, 9), b = g(6, 9), c = g(14, 38); return [`${a * b} : ${a} + ${c}`, b + c]; },
    g => { const a = g(101, 199), b = g(23, 88); return [`${a} − ${b}`, a - b]; },
    g => { const a = g(36, 89), b = g(47, 98); return [`${a} + ${b}`, a + b]; },
    g => { const a = 2 * g(67, 149); return [`De helft van ${a}`, a / 2]; },
    g => { const p = g(0, 2), a = 20 * g(3, 18); return [`${[10, 25, 50][p]}% van ${a}`, a * [10, 25, 50][p] / 100]; },
  ],
  som: [
    g => { const a = g(1, 8), b = g(1, 9 - a); return [`${a} + ${b}`, a + b]; },
    g => { const a = g(3, 10), b = g(1, a - 1); return [`${a} − ${b}`, a - b]; },
  ],
  som2: [
    g => { const a = g(2, 10), b = g(3, 9); return [`${a} × ${b}`, a * b]; },
    g => { const a = g(12, 58), b = g(11, 39); return [`${a} + ${b}`, a + b]; },
    g => { const a = g(31, 90), b = g(8, 29); return [`${a} − ${b}`, a - b]; },
  ],
};

// Voor 8 en 9 jaar: moeilijker dan "makkelijk", maar met de tafels die ze dan kennen.
SOMMEN.som8 = [
  g => { const a = g(2, 10), b = [2, 3, 4, 5, 10][g(0, 4)]; return [`${a} × ${b}`, a * b]; },
  g => { const a = g(11, 48), b = g(4, 19); return [`${a} + ${b}`, a + b]; },
  g => { const a = g(21, 60), b = g(3, 15); return [`${a} − ${b}`, a - b]; },
];
const TEL = ['🍎', '⭐', '🎈', '🐟', '🦋', '⚽', '🍓', '🐞'];
// Groepjes waarvan er een plaatje niet bij hoort, en plaatjes voor een rijtje dat je moet afmaken.
const GROEPEN = [['🐶', '🐱', '🐰', '🐷', '🐮', '🐸', '🐵'], ['🍎', '🍌', '🍓', '🍇', '🍐', '🍉'], ['🚗', '🚲', '🚂', '🚀', '🚌', '🚜'], ['👟', '👕', '👖', '🧦', '👗', '🎩']];
const RIJEN = ['🔴', '🔵', '⭐', '🌙', '🍎', '🍌', '🐸', '🐷', '⚽', '🎈'];
// Puzzels voor kinderen die nog niet of net lezen: tellen en kijken, met plaatjes of cijfers als antwoord.
// kop: wat de bedoeling is. Per leeftijd is dat steeds hetzelfde, zodat een kind het niet hoeft te lezen.
function opLeeftijd(soort, leeftijd, kans, g) {
  if (leeftijd <= 5 && soort !== 'rebus') {
    const p = uit(TEL, kans), a = g(2, 4), b = g(0, 3), n = a + b, fout = schud([n - 2, n - 1, n + 1, n + 2].filter(x => x > 0), kans).slice(0, 3);
    return { kop: 'Hoeveel zie je er?', vraag: b ? `${p.repeat(a)} + ${p.repeat(b)}` : p.repeat(a), antwoord: String(n), opties: [n, ...fout].sort((x, y) => x - y).map(String), groot: true };
  }
  if (leeftijd <= 5) {
    const [groep, ander] = schud(GROEPEN, kans), vreemd = uit(ander, kans), l = schud([...schud(groep, kans).slice(0, 3), vreemd], kans);
    return { kop: 'Wat hoort er niet bij?', vraag: l.join(''), antwoord: vreemd, opties: l, groot: true, zelf: true }; // zelf: de knoppen zijn de vraag
  }
  if (leeftijd <= 7 && soort === 'rebus') {
    const [a, b, c, d] = schud(RIJEN, kans), [rij, n] = uit([[[a, b, a, b], a], [[a, b, a, b, a], b], [[a, a, b, a, a], b], [[a, b, c, a, b], c]], kans);
    return { kop: 'Wat komt er nu?', vraag: `${rij.join('')}❓`, antwoord: n, opties: schud([a, b, c, d], kans), groot: true };
  }
  return null;
}

// gehad: wat er al is geweest. Is alles geweest, dan begint de lijst opnieuw.
// leeftijd: alleen bij kinderen, en alleen als de quizmaster die heeft ingevuld. Wie dan geen leeftijd heeft, telt als 10.
export function maakPuzzel(soort, doel, gehad, kans = Math.random, leeftijd = null) {
  const g = (a, b) => a + Math.floor(kans() * (b - a + 1));
  if (doel === 'k' && leeftijd) {
    let p = opLeeftijd(soort, leeftijd, kans, g);
    while (p && gehad.includes(p.vraag) && kans() < .95) p = opLeeftijd(soort, leeftijd, kans, g);
    if (p) return p;
    if (soort !== 'rebus') soort = leeftijd <= 7 ? 'som' : leeftijd <= 9 ? 'som8' : 'som2';
  }
  if (soort === 'rebus') {
    const over = REBUS[doel].filter(r => !gehad.includes(r[0])), [vraag, antwoord, ...fout] = uit(over.length ? over : REBUS[doel], kans);
    return { vraag, antwoord, opties: schud([antwoord, ...fout], kans), op: !over.length };
  }
  let som; do som = uit(SOMMEN[doel === 'v' ? 'v' : soort], kans)(g); while (gehad.includes(som[0]) && kans() < .98);
  const [vraag, goed] = som;
  if (doel === 'v') return { vraag, antwoord: String(goed), opties: null }; // volwassenen typen het getal
  const dichtbij = (soort === 'som2' || soort === 'som8' ? [1, -1, 2, -2, 10, -10] : [1, -1, 2, -2, 3]).map(d => goed + d).filter(x => x >= 0);
  return { vraag, antwoord: String(goed), opties: schud([goed, ...schud(dichtbij, kans).slice(0, 3)], kans).map(String) };
}
export const REBUSSEN = REBUS;
