// "Ieder een eigen vraag": elk team krijgt om de beurt een vraag die bij de leeftijd past.
// Trap 1 is 4 en 5 jaar, trap 2 is 6 en 7 jaar, trap 3 is 8 jaar en ouder. Zonder leeftijd is het trap 3.
// Nieuwe vragen altijd onderaan toevoegen, want het nummer van een vraag telt mee.
export const trapVan = leeftijd => (!leeftijd || leeftijd >= 8 ? 3 : leeftijd >= 6 ? 2 : 1);

// Het eerste antwoord is steeds het goede. Hier krijgt het een vaste andere plek. Getallen staan altijd op volgorde.
function leg(keus, nr) {
  const l = [...keus], goed = l[0];
  if (l.every(x => /^\d+$/.test(x))) l.sort((a, b) => a - b); else l.splice((nr + 2) % 4, 0, l.shift());
  return [l, l.indexOf(goed)];
}
const CIJFER = ['Nul', 'Een', 'Twee', 'Drie', 'Vier', 'Vijf', 'Zes', 'Zeven', 'Acht', 'Negen', 'Tien', 'Elf', 'Twaalf', 'Dertien', 'Veertien', 'Vijftien', 'Zestien', 'Zeventien', 'Achttien', 'Negentien', 'Twintig', 'Eenentwintig'];
// Vier plaatjes of cijfers om uit te kiezen: je hoeft er niet voor te kunnen lezen.
const kijk = (tekst, ...keus) => ({ tekst, keus: keus.map(x => (typeof x === 'number' ? `${x} ${CIJFER[x]}` : x)) });
const tel = (wat, plaatje, n, ...fout) => ({ ...kijk(`Hoeveel ${wat} zie je?`, n, ...fout), emoji: plaatje.repeat(n) });
const lees = (tekst, keus, noot) => ({ tekst, letters: keus.map(String), noot });
const maak = (trap, lijst) => lijst.map(({ keus, letters, ...v }, nr) => {
  if (letters) { const [opties, goed] = leg(letters, nr); return { ...v, trap, opties, goed, antwoord: `${'ABCD'[goed]}: ${opties[goed]}` }; }
  const cijfers = keus.every(x => /^\d/.test(x)), l = cijfers ? [...keus].sort((a, b) => parseInt(a) - parseInt(b)) : leg(keus, nr)[0], goed = l.indexOf(keus[0]);
  return { ...v, trap, plaatjes: l.map(x => x.slice(0, x.indexOf(' '))), opties: l.map(x => x.slice(x.indexOf(' ') + 1)), goed, antwoord: cijfers ? keus[0].replace(/^(\d+) (.*)$/, (_, n, woord) => (woord === CIJFER[n] ? n : woord)) : keus[0] };
});

export const EIGEN = [
  ...maak(1, [
    kijk('Welk dier zegt miauw?', '🐱 Kat', '🐶 Hond', '🐷 Varken', '🐸 Kikker'),
    tel('appels', '🍎', 3, 2, 4, 5),
    kijk('Wat is geel?', '🍌 Banaan', '🍓 Aardbei', '🥦 Broccoli', '🍇 Druiven'),
    kijk('Welk dier heeft een slurf?', '🐘 Olifant', '🐴 Paard', '🐰 Konijn', '🐔 Kip'),
    kijk('Wat trek je aan je voeten?', '👟 Schoen', '🎩 Hoed', '👓 Bril', '👕 Shirt'),
    tel('ballonnen', '🎈', 4, 3, 5, 6),
    kijk('Waarmee ga je naar de maan?', '🚀 Raket', '🚲 Fiets', '🚂 Trein', '🚗 Auto'),
    kijk('Wat is rood?', '🍅 Tomaat', '🥒 Komkommer', '🍋 Citroen', '🍌 Banaan'),
    kijk('Wie zegt: ho, ho, ho?', '🎅 Kerstman', '🤡 Clown', '👻 Spook', '🤖 Robot'),
    kijk('Welk dier kan vliegen?', '🦋 Vlinder', '🐟 Vis', '🐢 Schildpad', '🐷 Varken'),
    tel('sterren', '⭐', 2, 1, 3, 4),
    kijk('Waar word je schoon van?', '🚿 Douche', '💩 Drol', '🍫 Chocola', '🍝 Spaghetti'),
    kijk('Welk dier woont in het water?', '🐟 Vis', '🐔 Kip', '🐰 Konijn', '🐴 Paard'),
    kijk('Wat is groen?', '🐸 Kikker', '🐷 Varken', '🐥 Kuiken', '🐘 Olifant'),
    kijk('Waar slaap je in?', '🛏️ Bed', '🛁 Bad', '🚽 Wc', '🚗 Auto'),
    tel('eendjes', '🦆', 5, 3, 4, 6),
    kijk('Welk dier heeft een hele lange nek?', '🦒 Giraf', '🐶 Hond', '🐸 Kikker', '🐑 Schaap'),
    kijk('Wat is heet?', '🔥 Vuur', '🍦 IJsje', '⛄ Sneeuwpop', '🐟 Vis'),
    kijk('Wat past er in je broekzak?', '🔑 Sleutel', '🐘 Olifant', '🏠 Huis', '🚂 Trein'),
    kijk('Welk dier maakt honing?', '🐝 Bij', '🐱 Kat', '🐌 Slak', '🐔 Kip'),
    kijk('Wat eet je op een verjaardag?', '🎂 Taart', '🧦 Sokken', '🔨 Hamer', '⚽ Bal'),
    tel('vlinders', '🦋', 6, 4, 5, 7),
    kijk('Wat zie je ’s nachts in de lucht?', '🌙 Maan', '🌈 Regenboog', '🚗 Auto', '🌳 Boom'),
    kijk('Welk dier eet graag bananen?', '🐵 Aap', '🐟 Vis', '🐝 Bij', '🐌 Slak'),
    kijk('Wat kun je niet eten?', '🔨 Hamer', '🍕 Pizza', '🍎 Appel', '🍞 Brood'),
    kijk('Welk dier is het grootst?', '🐘 Olifant', '🐭 Muis', '🐔 Kip', '🐝 Bij'),
    kijk('Wat komt er uit een ei?', '🐥 Kuiken', '🐶 Hond', '🐱 Kat', '🐮 Koe'),
    tel('ijsjes', '🍦', 3, 2, 4, 5),
    kijk('Welk dier heeft strepen?', '🦓 Zebra', '🐷 Varken', '🐘 Olifant', '🐻 Beer'),
    kijk('Wat vliegt er hoog in de lucht?', '✈️ Vliegtuig', '🚲 Fiets', '🚂 Trein', '🚗 Auto'),
    kijk('Wie woont er in een kasteel?', '👸 Prinses', '🐔 Kip', '🐟 Vis', '🤖 Robot'),
    kijk('Wat zet je op je hoofd?', '🎩 Hoed', '👟 Schoen', '🧦 Sokken', '👖 Broek'),
    kijk('Wie hoort er niet bij?', '🚗 Auto', '🐶 Hond', '🐱 Kat', '🐰 Konijn'),
    tel('kikkers', '🐸', 4, 2, 3, 5),
    kijk('Waar doe je een plas in?', '🚽 Wc', '🎒 Rugzak', '🛏️ Bed', '🎩 Hoed'),
    kijk('Welk dier kwaakt en springt?', '🐸 Kikker', '🐌 Slak', '🐮 Koe', '🐟 Vis'),
  ]),
  ...maak(2, [
    kijk('Hoeveel poten heeft een spin?', 8, 4, 6, 10),
    kijk('Hoeveel is 5 plus 3?', 8, 7, 9, 10),
    kijk('Wat rijmt op huis?', '🐭 Muis', '🐱 Kat', '🌳 Boom', '🐟 Vis'),
    kijk('Hoe laat is het als de grote wijzer op de 12 staat en de kleine op de 3?', '🕒 Drie uur', '🕕 Zes uur', '🕘 Negen uur', '🕛 Twaalf uur'),
    kijk('Waar wordt patat van gemaakt?', '🥔 Aardappel', '🍎 Appel', '🥕 Wortel', '🍞 Brood'),
    kijk('Hoeveel dagen heeft een week?', 7, 5, 6, 8),
    kijk('Welk dier slaapt de hele winter?', '🦔 Egel', '🐔 Kip', '🐴 Paard', '🐶 Hond'),
    kijk('Hoeveel is 10 min 4?', 6, 5, 7, 8),
    kijk('Wat krijg je als je geel en blauw door elkaar verft?', '💚 Groen', '❤️ Rood', '💜 Paars', '🖤 Zwart'),
    kijk('Wie klopte er bij de zeven geitjes op de deur?', '🐺 De wolf', '🐻 De beer', '🦊 De vos', '🐑 Het schaap'),
    kijk('Hoeveel wielen hebben twee fietsen samen?', 4, 2, 6, 8),
    kijk('Wat rijmt op maan?', '🍌 Banaan', '🍎 Appel', '🐔 Kip', '🚗 Auto'),
    kijk('Welk dier kan zijn kop bijna helemaal omdraaien?', '🦉 Uil', '🐮 Koe', '🐟 Vis', '🐸 Kikker'),
    kijk('Hoeveel is 6 plus 6?', 12, 11, 13, 14),
    kijk('Welk fruit is vanbuiten bruin en vanbinnen groen?', '🥝 Kiwi', '🍓 Aardbei', '🍌 Banaan', '🍊 Sinaasappel'),
    kijk('In welk seizoen vallen de blaadjes van de bomen?', '🍂 Herfst', '🌷 Lente', '☀️ Zomer', '❄️ Winter'),
    kijk('Hoeveel poten hebben twee honden samen?', 8, 2, 4, 6),
    kijk('Wat blijft er drijven op het water?', '⛵ Boot', '🔑 Sleutel', '🔨 Hamer', '🔔 Bel'),
    kijk('Welk voertuig heeft een zwaailicht?', '🚒 Brandweerauto', '🚲 Fiets', '⛵ Zeilboot', '🚂 Trein'),
    { ...kijk('Hoe laat is het op deze klok?', '8 Acht uur', '4 Vier uur', '7 Zeven uur', '11 Elf uur'), emoji: '🕗' },
    kijk('Welk getal komt er na 19?', 20, 18, 17, 21),
    kijk('Van welk dier komt melk?', '🐮 Koe', '🐔 Kip', '🐝 Bij', '🐟 Vis'),
    kijk('Wat rijmt op roos?', '📦 Doos', '🌙 Maan', '🐸 Kikker', '🎈 Ballon'),
    kijk('Hoeveel letters heeft het woord kat?', 3, 2, 4, 5),
    kijk('Welk dier maakt een web?', '🕷️ Spin', '🐜 Mier', '🐝 Bij', '🐌 Slak'),
    kijk('Hoeveel is de helft van 10?', 5, 4, 6, 8),
    kijk('Wie is de koning van de dieren?', '🦁 Leeuw', '🐻 Beer', '🐭 Muis', '🐰 Konijn'),
    kijk('Je hebt twee briefjes van 5 euro. Hoeveel euro is dat?', 10, 5, 7, 12),
    kijk('Wat smelt er in de zon?', '⛄ Sneeuwpop', '🔑 Sleutel', '⚽ Bal', '👟 Schoen'),
    kijk('Hoeveel hoeken heeft een vierkant?', 4, 3, 5, 6),
    kijk('Welk dier eet het liefst een wortel?', '🐰 Konijn', '🐱 Kat', '🦁 Leeuw', '🐸 Kikker'),
    kijk('Er zitten 9 vogels in een boom. Er vliegen er 2 weg. Hoeveel zitten er nog?', 7, 8, 9, 11),
    kijk('Wat rijmt op hond?', '👄 Mond', '🐱 Kat', '🌳 Boom', '🚲 Fiets'),
    kijk('Waarmee kun je meten hoe lang iets is?', '📏 Liniaal', '✂️ Schaar', '🔔 Bel', '🍴 Vork'),
    kijk('Hoeveel ogen hebben drie kinderen samen?', 6, 3, 9, 12),
    kijk('Wat hoort er niet bij?', '🍕 Pizza', '🎸 Gitaar', '🥁 Trommel', '🎺 Trompet'),
  ]),
  ...maak(3, [
    lees('Hoeveel is 6 × 7?', [42, 36, 48, 49]),
    lees('Wat is de hoofdstad van Frankrijk?', ['Parijs', 'Londen', 'Rome', 'Madrid']),
    lees('Hoeveel minuten duurt anderhalf uur?', [90, 60, 120, 150]),
    lees('Welk dier is geen zoogdier?', ['Haai', 'Dolfijn', 'Vleermuis', 'Walvis'], 'Een haai is een vis.'),
    lees('Hoeveel provincies heeft Nederland?', [12, 10, 11, 14]),
    lees('Welke planeet staat het dichtst bij de zon?', ['Mercurius', 'Venus', 'Aarde', 'Mars']),
    lees('Hoeveel is 45 + 28?', [73, 63, 72, 83]),
    lees('Welk land heeft de vorm van een laars?', ['Italië', 'Spanje', 'Duitsland', 'Noorwegen']),
    lees('Welk woord is een werkwoord?', ['Lopen', 'Tafel', 'Mooi', 'Snel']),
    lees('Wat is het grootste dier van de wereld?', ['Blauwe vinvis', 'Olifant', 'Witte haai', 'Giraf']),
    lees('Een boek kost 8 euro. Je betaalt met 20 euro. Hoeveel krijg je terug?', ['12 euro', '10 euro', '13 euro', '28 euro']),
    lees('Wie schilderde De Nachtwacht?', ['Rembrandt', 'Vincent van Gogh', 'Mondriaan', 'Vermeer']),
    lees('Hoeveel poten heeft een insect?', [6, 4, 8, 10]),
    lees('Wat is het tegenovergestelde van dapper?', ['Laf', 'Sterk', 'Moe', 'Stil']),
    lees('Hoeveel spelers van één voetbalteam staan er op het veld?', [11, 9, 10, 12]),
    lees('In welk werelddeel staan de piramides van Gizeh?', ['Afrika', 'Azië', 'Europa', 'Zuid-Amerika']),
    lees('Hoeveel is de helft van 70?', [35, 30, 40, 45]),
    lees('Welk deel van je lichaam pompt het bloed rond?', ['Hart', 'Longen', 'Maag', 'Hersenen']),
    lees('Met welk geld betaal je in Engeland?', ['Pond', 'Euro', 'Dollar', 'Kroon']),
    lees('Vandaag is het vrijdag. Welke dag is het over drie dagen?', ['Maandag', 'Zondag', 'Dinsdag', 'Zaterdag']),
    lees('Hoeveel seconden zijn twee minuten?', [120, 60, 100, 200]),
    lees('Welk dier kan van kleur veranderen?', ['Kameleon', 'Krokodil', 'Schildpad', 'Egel']),
    lees('Wat gebeurt er met water bij 100 graden?', ['Het kookt', 'Het bevriest', 'Het wordt zout', 'Er gebeurt niets']),
    lees('Een taart heeft 8 stukken. Drie kinderen eten elk 2 stukken. Hoeveel stukken zijn er over?', [2, 1, 3, 5]),
    lees('Welke oceaan ligt tussen Europa en Amerika?', ['Atlantische Oceaan', 'Stille Oceaan', 'Indische Oceaan', 'Noordelijke IJszee']),
    lees('Welke kleur krijg je als je rood en blauw mengt?', ['Paars', 'Groen', 'Oranje', 'Bruin']),
    lees('Hoeveel maanden hebben 31 dagen?', [7, 5, 6, 8]),
    lees('Welk volk bouwde het Colosseum?', ['Romeinen', 'Vikingen', 'Egyptenaren', 'Grieken']),
    lees('Hoe heet iemand die de ruimte in gaat?', ['Astronaut', 'Piloot', 'Kapitein', 'Machinist']),
    lees('Waarvan wordt papier meestal gemaakt?', ['Hout', 'Zand', 'Plastic', 'Steen']),
    lees('Hoeveel is 9 × 8?', [72, 63, 64, 81]),
    lees('Welk eiland hoort bij Nederland?', ['Texel', 'Mallorca', 'Kreta', 'IJsland']),
    lees('Uit welk land komt pizza?', ['Italië', 'Amerika', 'Frankrijk', 'Turkije']),
    lees('Wat is het snelst?', ['Licht', 'Geluid', 'Een straaljager', 'Een raket']),
    lees('Hoeveel is 100 − 37?', [63, 67, 73, 77]),
    lees('Welk dier heeft drie harten?', ['Octopus', 'Olifant', 'Paard', 'Pinguïn']),
  ]),
];
