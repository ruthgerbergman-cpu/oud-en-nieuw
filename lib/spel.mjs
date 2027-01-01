// Spelregels. Puur: geen netwerk en geen timers, de tijd komt als argument binnen.
import { RONDES, vraagVan, rondeVan } from './vragen.mjs';
import { maakPuzzel, SOORTEN } from './puzzels.mjs';

export const BEURT_MS = 20_000; // bij de kinderen altijd. Bij volwassenen kiest de quizmaster 15 of 20 seconden
export const HOORN_MS = 2_500; // na de hoorn kan de quizmaster nog even "goed" tikken
export const AFTEL_MS = 5_000; // rust voor een liedje: "Klaar?" en dan 3, 2, 1
export const MAX_TEAMS = 6;
export const GROEP_PUNTEN = 5;
const GROEP_PER_RONDE = 3;
export const ZWAAR_PUNTEN = 3; // een moeilijke bij Hints
// Wie ben ik: 30 seconden, elke 6 seconden een makkelijker aanwijzing. De eerste is 5 punten waard, de laatste 1.
export const WIE_MS = 30_000;
const TIPS = 5, TIP_MS = WIE_MS / TIPS;
// Iedereen antwoordt: elk team kiest op de eigen telefoon. Heeft iedereen gekozen, dan stopt de klok na 3 seconden.
const KIES_MS = 20_000, SCHAT_MS = 30_000, KLAAR_MS = 3_000;
const SCHAT_PUNTEN = 2;
// Het rad: wat erop staat en hoe lang het draait. Bij Dubbel draait het team nog een keer en telt de opdracht dubbel.
export const DELEN = ['hints', 'teken', 'wie', 'bom'];
const VOOR_ALLEN = ['wie', 'bom']; // daar doen alle teams aan mee, dus die tellen nooit dubbel
export const DRAAI_MS = 8_000;
const RAD_BEURTEN = [4, 4, 4, 3, 2, 2, 2]; // per team, naar het aantal teams
// De tikkende bom knalt na 20 tot 60 seconden. Wanneer precies weet alleen de server.
export const LONT_MS = [20_000, 60_000];
const SIS_MS = 650; // het laatste stukje lont schiet sissend weg: dan kan niemand hem meer doorgeven
const FOUT_MS = 3_000; // een fout antwoord op een rebus kost drie tellen
const VAST_MS = 700; // zo lang houdt een team de bom minstens vast, zodat een dubbele tik hem niet meteen doorstuurt

// zelf: het team drukte zelf. gestraft: wie bij deze vraag een punt kwijtraakte. over: wat er nog op de klok stond toen iemand drukte.
const schoon = () => ({
  beurt: null, zelf: false, geweest: [], gestraft: [], eind: null, goedTeam: null, winst: 1, winnaars: [], speelt: false, refrein: false,
  tips: 0, over: null, keuzes: {}, bom: null,
});
const leeg = () => ({ stapel: [], i: -1, ...schoon() });

export function nieuweKamer(code, claim, tvSleutel) {
  return {
    code, claim, tvSleutel, meesterSleutel: null, volgTeam: 1, teams: [],
    fase: 'lobby', ...leeg(), pauze: null, herstart: 0, middernacht: false, // pauze: het spel waar de quizmaster even uit is gestapt
    gepuzzeld: [], // sommen en rebussen die al zijn geweest
    gespeeld: [], gedaan: [], plaat: 0, platen: 0, // gedaan: doe-opdrachten die al zijn geweest, plaat: welk refrein eronder klinkt
    tijd: 15, aftrek: true, rustig: false, // spelregels voor volwassenen, en minder beweging op de tv
    eerder: {}, // rondes die op een eerdere avond zijn gespeeld, met de datum
    radDelen: [...DELEN], radhoek: 0, // wat er op het rad staat, en hoe het erbij staat
    deuntje: 2, proef: 0, // quizmuziekje: 0 uit, 1 zacht, 2 normaal, 3 hard. proef telt op als de tv het even moet laten horen
  };
}

const kiestWoord = x => x.doe === 'teken' || x.doe === 'bom'; // de quizmaster kiest per beurt wat het wordt
const ronde = k => rondeVan(item(k)?.ronde ?? huidigeVraag(k)?.ronde);
const beurtMs = k => (ronde(k)?.doel === 'k' ? BEURT_MS : k.tijd * 1000);
// Alleen wie zelf drukt of bij Hints zelf het niveau koos kan een punt verliezen, en nooit bij de kinderen.
const metAftrek = k => { const r = ronde(k); return !!r && k.aftrek && r.doel !== 'k' && (!r.doe || !!r.niveaus) && r.soort !== 'allen'; };
const kostPunt = k => (k.zelf || item(k)?.niveau != null) && metAftrek(k) && k.teams.some(t => t.id === k.beurt && t.punten > 0);
const item = k => k.stapel[k.i] ?? null;
export const huidigeVraag = k => {
  const it = item(k), v = it?.vraag ? vraagVan(it.vraag) : null;
  if (v && kiestWoord(v)) return { ...v, antwoord: it.woord ?? '', sec: tijden(k)?.includes(k.tekenSec) ? k.tekenSec : v.sec }; // wat er getekend wordt, kiest de quizmaster per beurt
  return v && it.niveau === null ? { ...v, tekst: '', antwoord: '' } : v; // bij Hints kiest het team eerst gewoon (0) of moeilijk (1)
};

export function teamErbij(k, naam, sleutel) {
  naam = String(naam ?? '').replace(/\s+/g, ' ').trim().slice(0, 22);
  if (!naam) return { fout: 'Vul een teamnaam in.' };
  if (k.teams.some(t => t.naam.toLowerCase() === naam.toLowerCase())) return { fout: 'Die naam is al bezet. Kies een andere.' };
  if (k.teams.length >= MAX_TEAMS) return { fout: `Er doen al ${MAX_TEAMS} teams mee.` };
  const vrij = [...Array(MAX_TEAMS).keys()].find(c => !k.teams.some(t => t.kleur === c));
  const team = { id: k.volgTeam++, naam, kleur: vrij, punten: 0, sleutel };
  k.teams.push(team);
  return { team };
}

// Hoeveel vragen of beurten een ronde nu telt. Bij Hints komt elk team even vaak aan de beurt.
export function aantal(k, r) {
  if (r.doe === 'hints') return k.teams.length * ([4, 4, 4, 4, 3][k.teams.length] ?? 2);
  if (r.doe === 'teken') return k.teams.length * ([3, 3, 3, 2, 2][k.teams.length] ?? 1); // een tekening duurt langer
  if (r.doe === 'bom') return k.teams.length * ([4, 4, 3, 2][k.teams.length] ?? 1); // elk team begint even vaak met de bom
  if (r.rad) return k.teams.length * RAD_BEURTEN[k.teams.length];
  return r.doe ? GROEP_PER_RONDE : r.vragen.length;
}

// De eerstvolgende opdracht van dit niveau die nog niet is geweest. Is alles geweest, dan begint de lijst opnieuw.
function verse(k, r, moeilijk, bezet) {
  const los = r.vragen.filter(v => !!v.zwaar === moeilijk && !bezet.includes(v.id));
  if (los.every(v => k.gedaan.includes(v.id))) k.gedaan = k.gedaan.filter(id => !los.some(v => v.id === id));
  return los.find(v => !k.gedaan.includes(v.id));
}

// Bij Hints voor volwassenen kiest elk team zelf gewoon of moeilijk, dus het woord komt pas daarna. Kinderen krijgen alleen gewone.
function opdrachten(k, r) {
  const lijst = [];
  for (let i = 0; i < aantal(k, r); i++) {
    if (kiestWoord(r)) { lijst.push({ vraag: r.vragen[0].id, team: k.teams[i % k.teams.length].id, woord: null, uit: null }); continue; }
    if (r.niveaus) { lijst.push({ vraag: r.vragen[0].id, team: k.teams[i % k.teams.length].id, niveau: null }); continue; }
    const hints = r.doe === 'hints', v = verse(k, r, false, lijst.map(x => x.vraag));
    lijst.push(hints ? { vraag: v.id, team: k.teams[i % k.teams.length].id } : { vraag: v.id });
  }
  return lijst;
}

const schud = (l, kans) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(kans() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Wat eruit komt, ligt vooraf vast. Zo lijkt het toeval, maar is het eerlijk: elk team krijgt verschillende opdrachten,
// één keer Dubbel (nooit bij Wie ben ik of de bom, want die zijn voor iedereen) en bij drie of meer beurten één keer Kies zelf.
function radBeurten(k, r, kans) {
  const delen = k.radDelen, n = RAD_BEURTEN[k.teams.length], vrij = n > 2 ? 1 : 0;
  const per = k.teams.map(t => {
    const worpen = []; while (worpen.length < n - vrij) worpen.push(...schud(delen, kans).map(d => [d]));
    worpen.length = n - vrij;
    const eigen = worpen.filter(w => !VOOR_ALLEN.includes(w[0])); eigen[Math.floor(kans() * eigen.length)]?.unshift('dubbel');
    if (vrij) worpen.push(['kies']);
    return schud(worpen, kans).map(w => ({ rad: r.id, team: t.id, delen, worpen: w, n: 0 }));
  });
  return Array.from({ length: n }, (_, i) => per.map(p => p[i])).flat();
}
// De vakken rond het rad: alles twee keer, met Dubbel en Kies zelf ertussen.
export const radVakken = delen => ['dubbel', 'kies'].flatMap(x => [...delen.slice(0, -1), x, delen.at(-1)]);
const magDraaien = it => !it.n || it.worpen[it.n - 1] === 'dubbel';

export function draai(k, nu, teamId = null, kans = Math.random) {
  const it = item(k);
  if (k.fase !== 'rad' || k.eind != null || !magDraaien(it) || (teamId != null && teamId !== k.beurt)) return false;
  const vakken = radVakken(it.delen), stap = 360 / vakken.length, kan = vakken.flatMap((v, i) => (v === it.worpen[it.n] ? [i] : []));
  // Vak 0 staat bovenaan als de hoek 0 is. De pijl stopt ergens in het vak, nooit precies op de rand.
  const doel = -kan[Math.floor(kans() * kan.length)] * stap + (kans() - .5) * .84 * stap, van = k.radhoek;
  const hoek = van + 360 * 7 + (((doel - van) % 360) + 360) % 360;
  k.stapel[k.i] = { ...it, n: it.n + 1, van, hoek };
  Object.assign(k, { radhoek: ((hoek % 360) + 360) % 360, eind: nu + DRAAI_MS });
  return true;
}
// Het rad staat stil: op naar de opdracht. Bij Kies zelf wijst het team of de quizmaster een onderdeel aan.
export function kiesDeel(k, deel, nu, teamId = null) {
  const it = item(k);
  if (k.fase !== 'rad' || k.eind != null || !it.n || it.worpen[it.n - 1] !== 'kies' || !it.delen.includes(deel) || (teamId != null && teamId !== k.beurt)) return false;
  beginDeel(k, deel, nu);
  return true;
}
function beginDeel(k, deel, nu) {
  const it = item(k), r = rondeVan(`${rondeVan(it.rad).doel}-${deel === 'wie' ? 'radwie' : deel}`);
  const eerste = r.vragen[0].id, wat = kiestWoord(r) ? { vraag: eerste, woord: null, uit: null } : r.niveaus ? { vraag: eerste, niveau: null } : { vraag: verse(k, r, false, bezet(k))?.id ?? eerste };
  k.stapel[k.i] = { ...it, ...wat, dubbel: it.worpen[0] === 'dubbel' };
  Object.assign(k, schoon());
  begin(k, nu);
}

// door: de punten van het vorige rondje blijven staan. Een gespeelde ronde zit op slot tot geefVrij.
export function start(k, rondeIds, door = false, kans = Math.random) {
  if (k.fase !== 'lobby') return false; // een dubbele tik op start mag de eerste ronde niet overslaan
  const gekozen = RONDES.filter(r => rondeIds.includes(r.id) && !r.bron && !k.gespeeld.includes(r.id)).sort((a, b) => rondeIds.indexOf(a.id) - rondeIds.indexOf(b.id));
  if (!gekozen.length || !k.teams.length) return false;
  k.stapel = gekozen.flatMap(r => [{ ronde: r.id }, ...(r.rad ? radBeurten(k, r, kans) : r.doe ? opdrachten(k, r) : r.vragen.map(v => ({ vraag: v.id })))]);
  if (!door) k.teams.forEach(t => { t.punten = 0; });
  Object.assign(k, { i: -1, pauze: null });
  volgende(k);
  return true;
}

export function geefVrij(k, rondeId) { k.gespeeld = k.gespeeld.filter(id => id !== rondeId); }

export function volgende(k, nu = 0) {
  if (k.fase === 'lobby' && !k.stapel.length) return;
  if (k.fase === 'aftel') return open(k, nu); // de quizmaster slaat het aftellen over
  if (k.fase === 'kies') return klaar(k);
  if (k.fase === 'dicht') return kijkNa(k);
  if (k.fase === 'opdracht') return !gekozen(k) ? undefined : huidigeVraag(k).doe === 'bom' ? steekAan(k, nu) : klokAan(k, nu); // zonder woord begint de tijd niet
  if (k.fase === 'oordeel') return beloon(k);
  if (k.fase === 'antwoord' && k.bom && nu && nu < k.bom.vast) return;
  if (k.fase === 'bom') return; // de bom bepaalt zelf wanneer het voorbij is
  if (k.fase === 'rad') { // eerst draaien, dan pas verder. Tijdens het draaien en bij Kies zelf doet de knop niets
    const { worpen, n } = item(k), deel = worpen[n - 1];
    if (k.eind == null && !draai(k, nu) && deel !== 'kies') beginDeel(k, deel, nu);
    return;
  }
  Object.assign(k, schoon());
  do k.i++; while (item(k)?.team && !k.teams.some(t => t.id === item(k).team)); // een vertrokken team slaan we over
  k.i = Math.min(k.i, k.stapel.length);
  const it = item(k);
  if (!it) k.fase = 'einde';
  else if (it.ronde) {
    k.fase = 'ronde';
    if (!rondeVan(it.ronde).doe && !rondeVan(it.ronde).rad && !k.gespeeld.includes(it.ronde)) k.gespeeld.push(it.ronde);
  } else if (it.rad && !it.vraag) Object.assign(k, { fase: 'rad', beurt: it.team });
  else begin(k, nu);
}

function begin(k, nu) {
  const it = item(k), v = huidigeVraag(k);
  if (it.rad && !v.doe && !k.gedaan.includes(v.id)) k.gedaan.push(v.id);
  if (v.doe) {
    if (gekozen(k) && !kiestWoord(v) && !k.gedaan.includes(v.id)) k.gedaan.push(v.id);
    Object.assign(k, { fase: 'opdracht', beurt: it.team ?? null, plaat: k.platen, platen: k.platen + Math.ceil(v.sec / 30) });
  } else {
    k.herstart++;
    if (v.muziek) Object.assign(k, { fase: 'aftel', eind: nu + AFTEL_MS });
    else if (v.soort === 'allen') laatKiezen(k, nu);
    else open(k, nu);
  }
}

const gekozen = k => !!huidigeVraag(k)?.antwoord; // staat vast wat er wordt getekend of uitgebeeld?

// De tikkende bom. Er zijn drie soorten: noem iets bij een onderwerp, los een som op, of raad een rebus.
// n telt elke verandering, wat zegt welke (door, terug, fout, of sis vlak voor de knal). van: wie hem het laatst doorgaf, vast: tot wanneer de knop op slot zit.
export function steekAan(k, nu, kans = Math.random) {
  const [min, max] = LONT_MS, soort = item(k).soort ?? null;
  Object.assign(k, { fase: 'bom', eind: Math.round(nu + min + kans() * (max - min)), speelt: true, bom: { n: 0, wat: null, van: null, bij: null, sinds: nu, vast: nu + VAST_MS, soort, puzzel: puzzel(k, soort, kans) } });
}
function puzzel(k, soort, kans = Math.random) {
  if (!soort) return null;
  const { op, ...p } = maakPuzzel(soort, ronde(k).doel, k.gepuzzeld, kans);
  k.gepuzzeld = op ? [p.vraag] : [...k.gepuzzeld, p.vraag].slice(-200);
  return p;
}
const buur = (k, id) => k.teams[(k.teams.findIndex(t => t.id === id) + 1) % k.teams.length].id;
// Het team met de bom tikt op zijn telefoon. Bij een puzzel moet w het goede antwoord zijn. De quizmaster mag altijd doorgeven (teamId leeg).
export function bomDoor(k, n, nu, teamId = null, w = null) {
  if (k.fase !== 'bom' || k.bom.wat === 'sis' || n !== k.bom.n || (teamId != null && (teamId !== k.beurt || nu < k.bom.vast))) return false;
  const p = k.bom.puzzel;
  if (p && teamId != null && String(w) !== p.antwoord) { // fout: even op slot, en bij vier antwoorden ook een nieuwe puzzel, anders kun je gokken
    k.bom = { ...k.bom, n: n + 1, wat: 'fout', vast: nu + (p.opties ? FOUT_MS : VAST_MS), puzzel: p.opties ? puzzel(k, k.bom.soort) : p };
    return true;
  }
  k.bom = { ...k.bom, n: n + 1, wat: 'door', van: k.beurt, vast: nu + VAST_MS, puzzel: puzzel(k, k.bom.soort) };
  k.beurt = buur(k, k.beurt);
  return true;
}
// "Telt niet": de bom gaat terug naar wie hem doorgaf, ook als hij intussen al een team verder is.
export function bomTerug(k, teamId, n, nu) {
  if (k.fase !== 'bom' || k.bom.soort || k.bom.wat === 'sis' || k.bom.n - n > 1 || k.bom.n < n || !k.teams.some(t => t.id === teamId) || (k.bom.wat === 'terug' && k.beurt === teamId)) return false;
  k.bom = { ...k.bom, n: k.bom.n + 1, wat: 'terug', van: null, vast: nu + VAST_MS };
  k.beurt = teamId;
  return true;
}
// Bij volwassenen kost de knal een punt. Bij kinderen, of als er niets af kan, krijgen de andere teams er een bij.
function boem(k) {
  const t = k.teams.find(x => x.id === k.beurt), eraf = ronde(k).doel !== 'k' && k.aftrek && t.punten > 0;
  k.bom = { ...k.bom, bij: t.id, vast: k.eind + 1500 }; // wie net op Telt niet wilde tikken, slaat zo niet meteen de knal over
  if (eraf) { t.punten--; k.gestraft = [t.id]; }
  else { k.winnaars = k.teams.filter(x => x !== t).map(x => x.id); for (const x of k.teams) if (x !== t) x.punten++; }
  onthul(k, null);
}

function open(k, nu) {
  const v = huidigeVraag(k);
  Object.assign(k, { fase: 'open', beurt: null, zelf: false, eind: null, speelt: !!v?.muziek });
  if (v?.tips) { k.eind = nu + (k.over ?? WIE_MS); k.tips = tipsNu(k, nu); }
}
const tipsNu = (k, nu) => Math.min(TIPS, 1 + Math.floor((WIE_MS - (k.eind - nu)) / TIP_MS));
export const waarde = k => TIPS + 1 - k.tips; // wat een goed antwoord bij Wie ben ik nu oplevert
function klokAan(k, nu) { Object.assign(k, { fase: 'doen', eind: nu + huidigeVraag(k).sec * 1000, speelt: true }); }

export function druk(k, teamId, nu) {
  if (k.fase !== 'open' || k.geweest.includes(teamId) || !k.teams.some(t => t.id === teamId)) return false;
  // Na een fout antwoord loopt de klok van Wie ben ik verder. De anderen houden dan altijd nog even tijd over.
  if (k.tips) k.over = Math.max(5000, k.eind - nu);
  geefBeurt(k, teamId, nu, true);
  return true;
}

function geefBeurt(k, teamId, nu, zelf = false) {
  Object.assign(k, { fase: 'beurt', beurt: teamId, zelf, eind: nu + beurtMs(k), speelt: false });
}

function onthul(k, goedTeam, winst = 1) {
  Object.assign(k, { fase: 'antwoord', beurt: null, eind: null, goedTeam, winst, speelt: !!huidigeVraag(k)?.muziek });
}

// Fout of te laat: de tegenpartij is aan zet. Is er nog maar een team over, dan krijgt dat
// meteen de beurt. Bij meer teams gaan de knoppen weer open voor wie nog niet is geweest.
// Bij Hints raadt alleen het eigen team, dus dan is de beurt meteen voorbij. Bij Wie ben ik komen er nog
// aanwijzingen, dus daar moet ook het laatste team zelf drukken.
function doorgeven(k, nu) {
  const v = huidigeVraag(k);
  if (kostPunt(k)) { k.teams.find(t => t.id === k.beurt).punten--; k.gestraft.push(k.beurt); }
  if (v?.doe) return onthul(k, null);
  if (k.beurt != null) k.geweest.push(k.beurt);
  const rest = k.teams.filter(t => !k.geweest.includes(t.id));
  if (!rest.length) onthul(k, null);
  else if (rest.length === 1 && !v?.tips) geefBeurt(k, rest[0].id, nu);
  else open(k, nu);
}

const inBeurt = k => k.beurt != null && ['beurt', 'doen', 'tijdom'].includes(k.fase);

// punten = 2 kan alleen bij vragen waar titel en artiest los tellen.
export function goed(k, punten = 1) {
  if (!inBeurt(k)) return;
  const t = k.teams.find(x => x.id === k.beurt), winst = k.tips ? waarde(k) : item(k).niveau ? ZWAAR_PUNTEN : punten === 2 && huidigeVraag(k)?.max === 2 ? 2 : 1;
  const keer = item(k).dubbel ? 2 : 1;
  t.punten += winst * keer;
  onthul(k, t.id, winst * keer);
}
export function fout(k, nu) { if (inBeurt(k)) doorgeven(k, nu); }
export function toonAntwoord(k) { if (inBeurt(k) || k.fase === 'open') onthul(k, null); }

// Iedereen antwoordt. vast: bij schatten telt een getal pas als definitief na een tik op de knop.
function laatKiezen(k, nu) { Object.assign(k, { fase: 'kies', eind: nu + kiesMs(k) }); }
const kiesMs = k => (huidigeVraag(k).schat == null ? KIES_MS : SCHAT_MS);
export function kies(k, teamId, w, vast, nu, er = () => true) {
  const v = huidigeVraag(k);
  if (k.fase !== 'kies' || !k.teams.some(t => t.id === teamId)) return false;
  if (v.schat == null ? !(Number.isInteger(w) && w >= 0 && w < v.opties.length) : !(Number.isFinite(w) && Math.abs(w) <= 1e12)) return false;
  vast = v.schat == null || !!vast;
  const was = k.keuzes[teamId];
  if (was?.w === w && was.vast === vast) return false;
  k.keuzes[teamId] = { w, vast };
  if (k.teams.every(t => k.keuzes[t.id]?.vast || !er(t.id))) k.eind = Math.min(k.eind, nu + KLAAR_MS);
  return true;
}
// Goed gekozen is 1 punt voor elk team. Bij schatten krijgt wie er het dichtst bij zit 2 punten.
function kijkNa(k) {
  const v = huidigeVraag(k), mee = k.teams.filter(t => k.keuzes[t.id]), ernaast = t => Math.abs(k.keuzes[t.id].w - v.schat);
  const best = v.schat == null ? null : Math.min(...mee.map(ernaast)), winst = v.schat == null ? 1 : SCHAT_PUNTEN;
  const goed = mee.filter(t => (v.schat == null ? k.keuzes[t.id].w === v.goed : ernaast(t) === best));
  for (const t of goed) t.punten += winst;
  k.winnaars = goed.map(t => t.id);
  onthul(k, null, winst);
}

// Groepsopdracht: de quizmaster stopt de klok, wijst de winnaars aan en deelt daarna de punten uit.
export function klaar(k) { if (k.fase === 'kies') Object.assign(k, { fase: 'dicht', eind: null }); else if (k.fase === 'doen' && k.beurt == null) Object.assign(k, { fase: 'oordeel', eind: null, speelt: false }); }
export function kroon(k, teamId) {
  if (k.fase !== 'oordeel' || !k.teams.some(t => t.id === teamId)) return;
  k.winnaars = k.winnaars.includes(teamId) ? k.winnaars.filter(id => id !== teamId) : [...k.winnaars, teamId];
}
function beloon(k) {
  for (const t of k.teams) if (k.winnaars.includes(t.id)) t.punten += GROEP_PUNTEN;
  onthul(k, null, GROEP_PUNTEN);
}

// "Ander woord" of "Andere opdracht": even moeilijk, nog niet geweest en niet al ingepland.
export function wissel(k) {
  if (k.fase !== 'opdracht') return;
  if (kiestWoord(huidigeVraag(k))) return legTerug(k);
  const nu = huidigeVraag(k), nieuw = verse(k, rondeVan(nu.ronde), !!nu.zwaar, bezet(k));
  if (!nieuw || !gekozen(k)) return;
  k.stapel[k.i] = { ...item(k), vraag: nieuw.id };
  k.gedaan.push(nieuw.id);
}

// Hints: het team kiest op de telefoon hoe moeilijk het wordt. Dat staat meteen vast, alleen de quizmaster kan het nog wijzigen.
export function kiesNiveau(k, zwaar, teamId = null) {
  const it = item(k), was = it?.niveau;
  if (k.fase !== 'opdracht' || was === undefined || typeof zwaar !== 'boolean' || was === +zwaar) return false;
  if (teamId != null && (teamId !== k.beurt || was !== null)) return false;
  if (was !== null) k.gedaan = k.gedaan.filter(x => x !== it.vraag);
  k.stapel[k.i] = { ...it, niveau: null };
  const v = verse(k, rondeVan(vraagVan(it.vraag).ronde), zwaar, bezet(k));
  k.stapel[k.i] = { ...it, niveau: +zwaar, vraag: v.id };
  k.gedaan.push(v.id);
  return true;
}
const bezet = k => k.stapel.filter(x => x.niveau !== null).map(x => x.vraag); // al ingepland of geweest

// Teken het! en de bom: de quizmaster kiest een woord of onderwerp uit de lijst (id) of typt zelf iets (woord).
export const MAX_WOORD = 40;
export function kiesWoord(k, { id, woord, soort }) {
  const v = huidigeVraag(k);
  if (k.fase !== 'opdracht' || !v || !kiestWoord(v)) return false;
  if (soort != null) { // de bom met sommen of rebussen
    const p = puzzels(k)?.find(x => x.id === soort); if (!p) return false;
    legTerug(k); k.stapel[k.i] = { ...item(k), woord: p.naam, soort: p.id };
    return true;
  }
  const uit = id == null ? null : vraagVan(id);
  if (id != null && uit?.ronde !== v.ronde) return false;
  const tekst = uit ? uit.antwoord : String(woord ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_WOORD).trim();
  if (!tekst) return false;
  legTerug(k);
  k.stapel[k.i] = { ...item(k), woord: tekst, uit: uit?.id ?? null };
  if (uit && !k.gedaan.includes(uit.id)) k.gedaan.push(uit.id);
  return true;
}
// Bij de kinderen kiest de quizmaster hoe lang er getekend wordt. Dat blijft zo tot hij het weer wijzigt.
const tijden = k => rondeVan(vraagVan(item(k)?.vraag ?? '')?.ronde)?.tijden ?? null;
export function kiesTijd(k, sec) {
  if (k.fase !== 'opdracht' || !tijden(k)?.includes(sec)) return false;
  k.tekenSec = sec;
  return true;
}
// Toch iets anders: het woord gaat terug in de lijst.
function legTerug(k) {
  const { uit } = item(k);
  if (uit) k.gedaan = k.gedaan.filter(x => x !== uit);
  k.stapel[k.i] = { ...item(k), woord: null, uit: null, soort: null };
}
export const puzzels = k => (k.fase === 'opdracht' && huidigeVraag(k).doe === 'bom' ? SOORTEN[ronde(k).doel] : null);
export function woorden(k) {
  const v = huidigeVraag(k);
  return k.fase === 'opdracht' && kiestWoord(v) ? rondeVan(v.ronde).vragen.map(x => ({ id: x.id, woord: x.antwoord, soort: x.soortWoord, al: k.gedaan.includes(x.id) })) : null;
}

// Een teruggezet spel kan een ronde bevatten die intussen uit staat. Wat daarvan nog moest komen, vervalt.
export function herstel(k) {
  k.stapel = k.stapel.filter((x, i) => i <= k.i || !rondeVan(x.ronde ?? vraagVan(x.vraag)?.ronde)?.uit);
  return k;
}

// Wanneer er vanzelf weer iets gebeurt: de klok is om, of bij Wie ben ik komt de volgende aanwijzing.
export const wekker = k => (k.fase === 'open' && k.tips && k.tips < TIPS ? k.eind - WIE_MS + k.tips * TIP_MS : k.eind);
export function tijdVoorbij(k, nu) {
  const wek = wekker(k);
  if (wek == null || nu < wek) return false;
  if (k.fase === 'open') { if (nu < k.eind) k.tips = tipsNu(k, nu); else onthul(k, null); }
  else if (k.fase === 'kies') klaar(k);
  else if (k.fase === 'bom' && k.bom.wat !== 'sis') { k.bom = { ...k.bom, n: k.bom.n + 1, wat: 'sis', vast: nu + 5000 }; k.eind = nu + SIS_MS; }
  else if (k.fase === 'bom') boem(k);
  else if (k.fase === 'doen' && k.beurt == null) klaar(k);
  else if (k.fase === 'beurt' || k.fase === 'doen') Object.assign(k, { fase: 'tijdom', eind: nu + HOORN_MS, speelt: false });
  else if (k.fase === 'tijdom') doorgeven(k, nu);
  else if (k.fase === 'aftel') open(k, nu);
  else k.eind = null;
  return true;
}

export function punt(k, teamId, d) {
  const t = k.teams.find(x => x.id === teamId);
  if (t) t.punten = Math.max(0, t.punten + (d > 0 ? 1 : -1));
}

export function teamWeg(k, teamId, nu) {
  if (!k.teams.some(t => t.id === teamId)) return;
  const na = buur(k, teamId);
  k.teams = k.teams.filter(t => t.id !== teamId);
  k.geweest = k.geweest.filter(id => id !== teamId);
  delete k.keuzes[teamId];
  k.winnaars = k.winnaars.filter(id => id !== teamId);
  if (k.bom?.van === teamId) k.bom = { ...k.bom, van: null };
  if (k.fase === 'bom' && k.beurt === teamId && k.teams.length) { k.beurt = na; k.bom = { ...k.bom, n: k.bom.n + 1, van: null, wat: 'door', vast: nu + VAST_MS, puzzel: puzzel(k, k.bom.soort) }; } // de bom springt gewoon verder
  if (k.beurt === teamId) {
    k.beurt = null;
    if (k.fase === 'rad' || (k.fase === 'opdracht' && (!gekozen(k) || huidigeVraag(k).doe === 'bom'))) { k.eind = null; k.fase = 'antwoord'; volgende(k, nu); } else doorgeven(k, nu);
  }
  if (k.goedTeam === teamId) k.goedTeam = null;
}

// De quizmaster kan altijd terug naar het kiezen van rondes. Het lopende spel ligt klaar in k.pauze.
export function naarLobby(k, nu) {
  if (k.fase === 'lobby') return;
  if (k.fase === 'open' && k.tips && nu != null) k.over = Math.max(1000, k.eind - nu);
  const { stapel, i, fase, beurt, zelf, geweest, gestraft, goedTeam, winst, winnaars, tips, over, keuzes, bom } = k;
  Object.assign(k, { ...leeg(), fase: 'lobby', middernacht: false, pauze: fase === 'einde' ? null : { stapel, i, fase, beurt, zelf, geweest, gestraft, goedTeam, winst, winnaars, tips, over, keuzes, bom } });
}

// Verder waar we waren. De klok van een beurt begint opnieuw en een liedje telt weer even af.
export function verder(k, nu) {
  if (k.fase !== 'lobby' || !k.pauze) return;
  Object.assign(k, k.pauze, { pauze: null });
  const v = huidigeVraag(k), er = id => k.teams.some(t => t.id === id);
  k.geweest = k.geweest.filter(er); k.winnaars = k.winnaars.filter(er);
  if (!er(k.goedTeam)) k.goedTeam = null;
  if (k.fase === 'rad') { if (!er(k.beurt)) { k.fase = 'ronde'; volgende(k, nu); } return; } // draaide het nog, dan ligt de uitkomst er nu
  if (['opdracht', 'doen', 'bom'].includes(k.fase) || (k.fase === 'tijdom' && v.doe)) {
    if (item(k).team && !er(item(k).team)) { k.fase = 'ronde'; volgende(k, nu); } else Object.assign(k, { fase: 'opdracht', beurt: item(k).team ?? null, bom: null }); // een bom begint opnieuw, met een nieuwe lont
  } else if (inBeurt(k)) { if (er(k.beurt)) geefBeurt(k, k.beurt, nu, k.zelf); else { k.beurt = null; doorgeven(k, nu); } }
  else if (k.fase === 'kies') laatKiezen(k, nu);
  else if (k.fase === 'open' && v.tips) open(k, nu);
  else if (v?.muziek && k.fase !== 'antwoord') { k.herstart++; Object.assign(k, { fase: 'aftel', eind: nu + AFTEL_MS }); }
}

// Bij welke vraag van welke ronde zijn we, en welke rondes komen er nog?
function plek(stapel, i) {
  const rondes = stapel.filter(x => x.ronde).map(x => x.ronde), kop = i < stapel.length ? stapel.findLastIndex((x, j) => j <= i && x.ronde) : -1;
  if (kop < 0) return null;
  const na = stapel.findIndex((x, j) => j > kop && x.ronde), r = rondeVan(stapel[kop].ronde), n = rondes.indexOf(r.id);
  return { r, vraag: i - kop, aantal: (na < 0 ? stapel.length : na) - kop - 1, nr: n + 1, van: rondes.length, straks: rondes.slice(n + 1) };
}

function radZicht(k, nr) {
  const it = item(k), { n, worpen, delen } = it, draait = k.eind != null, uit = n && !draait ? worpen[n - 1] : null;
  return { nr, n, delen, vakken: radVakken(delen), staat: draait ? 'draait' : uit ?? 'wacht', dubbel: n > 1 || uit === 'dubbel', van: it.van ?? k.radhoek, hoek: n ? it.hoek : k.radhoek, duur: DRAAI_MS };
}

// Wat een scherm mag zien. Alleen de quizmaster krijgt het antwoord vooraf.
export function zicht(k, rol, nu, online = {}) {
  const v = huidigeVraag(k), p = plek(k.stapel, k.i), r = p?.r, stil = k.pauze && plek(k.pauze.stapel, k.pauze.i);
  return {
    code: k.code, fase: k.fase, i: k.i, beurt: k.beurt, geweest: k.geweest, goedTeam: k.goedTeam, winst: k.winst, winnaars: k.winnaars,
    rest: k.eind == null || k.fase === 'bom' ? null : // hoe lang de lont nog is, blijft geheim
      Math.max(0, k.eind - nu),
    speelt: k.speelt, refrein: k.refrein, herstart: k.herstart, middernacht: k.middernacht, deuntje: k.deuntje, proef: k.proef,
    duur: v?.tips && k.fase === 'open' ? WIE_MS : k.fase === 'kies' ? kiesMs(k) : k.fase === 'doen' ? v.sec * 1000 : beurtMs(k),
    tijd: k.tijd, aftrek: k.aftrek, rustig: k.rustig, metAftrek: metAftrek(k), kostPunt: kostPunt(k), gestraft: k.gestraft,
    // Wie al een antwoord heeft, mag iedereen zien. Wat het is pas als de tijd om is, en dan eerst alleen de quizmaster.
    klaar: k.teams.filter(t => k.keuzes[t.id]?.vast).map(t => t.id),
    keuzes: k.fase === 'antwoord' || (k.fase === 'dicht' && rol === 'meester') ? Object.fromEntries(Object.entries(k.keuzes).map(([id, x]) => [id, x.w])) : {},
    teams: k.teams.map(t => ({ id: t.id, naam: t.naam, kleur: t.kleur, punten: t.punten, er: !!online[t.id] })),
    meester: !!online.meester,
    ronde: r && {
      naam: r.naam, intro: r.intro, doel: r.doel, doe: r.doe ?? null, rad: !!r.rad, soort: r.soort ?? null, nr: p.nr, van: p.van, aantal: p.aantal,
    },
    rad: k.fase === 'rad' ? radZicht(k, p.vraag) : null, radDelen: k.radDelen, dubbel: !!item(k)?.dubbel,
    bom: k.bom && { n: k.bom.n, van: k.bom.van, wat: k.bom.wat, bij: k.bom.bij, sinds: Math.max(0, nu - k.bom.sinds), vast: Math.max(0, k.bom.vast - nu), soort: k.bom.soort,
      puzzel: k.bom.puzzel && { vraag: k.bom.puzzel.vraag, opties: k.bom.puzzel.opties, ...((rol === 'meester' || k.fase === 'antwoord') && { antwoord: k.bom.puzzel.antwoord }) }, straks: k.beurt != null && k.teams.length > 1 ? buur(k, k.beurt) : null },
    tussen: !!k.pauze || k.gespeeld.length > 0,
    pauze: stil && { naam: stil.r.naam, doe: stil.r.rad ? 'rad' : stil.r.doe ?? null, vraag: stil.vraag, aantal: stil.aantal, straks: stil.straks },
    vraag: v && {
      nr: p.vraag, tekst: v.tekst, opties: v.opties ?? null, plaatjes: v.plaatjes ?? null, emoji: v.emoji ?? null, muziek: !!v.muziek, hulp: v.hulp ?? null, max: v.max ?? 1, soort: v.soort ?? null,
      ...(v.tips && { tips: rol === 'meester' || k.fase === 'antwoord' ? v.tips : v.tips.slice(0, k.tips), getoond: k.tips, waarde: waarde(k) }),
      ...(v.schat != null && { schat: true, eenheid: v.eenheid ?? '' }),
      ...(v.doe && { doe: v.doe, sec: v.sec, tijden: tijden(k), titel: v.titel ?? null, na: v.na ?? null, gekozen: !!v.antwoord, niveau: item(k).niveau, soortBom: rol === 'meester' || k.fase === 'bom' ? item(k).soort ?? null : null }),
      ...(rol === 'meester' || k.fase === 'antwoord' || k.fase === 'bom' ? { antwoord: v.antwoord, noot: v.noot ?? null, goed: v.goed ?? null } : {}),
    },
  };
}
