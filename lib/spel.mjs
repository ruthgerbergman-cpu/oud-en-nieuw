// Spelregels. Puur: geen netwerk en geen timers, de tijd komt als argument binnen.
import { RONDES, vraagVan, rondeVan } from './vragen.mjs';

export const BEURT_MS = 20_000;
export const HOORN_MS = 2_500; // na de hoorn kan de quizmaster nog even "goed" tikken
export const AFTEL_MS = 5_000; // rust voor een liedje: "Klaar?" en dan 3, 2, 1
export const MAX_TEAMS = 6;
export const GROEP_PUNTEN = 5;
const GROEP_PER_RONDE = 3;

const schoon = () => ({ beurt: null, geweest: [], eind: null, goedTeam: null, winst: 1, winnaars: [], speelt: false, refrein: false });
const leeg = () => ({ stapel: [], i: -1, ...schoon() });

export function nieuweKamer(code, claim, tvSleutel) {
  return {
    code, claim, tvSleutel, meesterSleutel: null, volgTeam: 1, teams: [],
    fase: 'lobby', ...leeg(), pauze: null, herstart: 0, middernacht: false, // pauze: het spel waar de quizmaster even uit is gestapt
    gespeeld: [], gedaan: [], plaat: 0, platen: 0, // gedaan: doe-opdrachten die al zijn geweest, plaat: welk refrein eronder klinkt
    deuntje: 2, proef: 0, // quizmuziekje: 0 uit, 1 zacht, 2 normaal, 3 hard. proef telt op als de tv het even moet laten horen
  };
}

const item = k => k.stapel[k.i] ?? null;
export const huidigeVraag = k => (item(k)?.vraag ? vraagVan(item(k).vraag) : null);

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
  return r.doe ? GROEP_PER_RONDE : r.vragen.length;
}

// De eerstvolgende opdracht van dit niveau die nog niet is geweest. Is alles geweest, dan begint de lijst opnieuw.
function verse(k, r, moeilijk, bezet) {
  const los = r.vragen.filter(v => !!v.zwaar === moeilijk && !bezet.includes(v.id));
  if (los.every(v => k.gedaan.includes(v.id))) k.gedaan = k.gedaan.filter(id => !los.some(v => v.id === id));
  return los.find(v => !k.gedaan.includes(v.id));
}

// Bij Hints krijgt elk team om en om een gewone en een moeilijke, zodat het eerlijk blijft.
function opdrachten(k, r) {
  const lijst = [];
  for (let i = 0; i < aantal(k, r); i++) {
    const hints = r.doe === 'hints', v = verse(k, r, hints && Math.floor(i / k.teams.length) % 2 === 1, lijst.map(x => x.vraag));
    lijst.push(hints ? { vraag: v.id, team: k.teams[i % k.teams.length].id } : { vraag: v.id });
  }
  return lijst;
}

// door: de punten van het vorige rondje blijven staan. Een gespeelde ronde zit op slot tot geefVrij.
export function start(k, rondeIds, door = false) {
  if (k.fase !== 'lobby') return false; // een dubbele tik op start mag de eerste ronde niet overslaan
  const gekozen = RONDES.filter(r => rondeIds.includes(r.id) && !k.gespeeld.includes(r.id)).sort((a, b) => rondeIds.indexOf(a.id) - rondeIds.indexOf(b.id));
  if (!gekozen.length || !k.teams.length) return false;
  k.stapel = gekozen.flatMap(r => [{ ronde: r.id }, ...(r.doe ? opdrachten(k, r) : r.vragen.map(v => ({ vraag: v.id })))]);
  if (!door) k.teams.forEach(t => { t.punten = 0; });
  Object.assign(k, { i: -1, pauze: null });
  volgende(k);
  return true;
}

export function geefVrij(k, rondeId) { k.gespeeld = k.gespeeld.filter(id => id !== rondeId); }

export function volgende(k, nu = 0) {
  if (k.fase === 'lobby' && !k.stapel.length) return;
  if (k.fase === 'aftel') return open(k); // de quizmaster slaat het aftellen over
  if (k.fase === 'opdracht') return klokAan(k, nu);
  if (k.fase === 'oordeel') return beloon(k);
  Object.assign(k, schoon());
  do k.i++; while (item(k)?.team && !k.teams.some(t => t.id === item(k).team)); // een vertrokken team slaan we over
  k.i = Math.min(k.i, k.stapel.length);
  const it = item(k), v = huidigeVraag(k);
  if (!it) k.fase = 'einde';
  else if (it.ronde) {
    k.fase = 'ronde';
    if (!rondeVan(it.ronde).doe && !k.gespeeld.includes(it.ronde)) k.gespeeld.push(it.ronde);
  } else if (v.doe) {
    if (!k.gedaan.includes(v.id)) k.gedaan.push(v.id);
    Object.assign(k, { fase: 'opdracht', beurt: it.team ?? null, plaat: k.platen, platen: k.platen + Math.ceil(v.sec / 30) });
  } else {
    k.herstart++;
    if (v.muziek) Object.assign(k, { fase: 'aftel', eind: nu + AFTEL_MS });
    else open(k);
  }
}

function open(k) { Object.assign(k, { fase: 'open', beurt: null, eind: null, speelt: !!huidigeVraag(k)?.muziek }); }
function klokAan(k, nu) { Object.assign(k, { fase: 'doen', eind: nu + huidigeVraag(k).sec * 1000, speelt: true }); }

export function druk(k, teamId, nu) {
  if (k.fase !== 'open' || k.geweest.includes(teamId) || !k.teams.some(t => t.id === teamId)) return false;
  geefBeurt(k, teamId, nu);
  return true;
}

function geefBeurt(k, teamId, nu) {
  Object.assign(k, { fase: 'beurt', beurt: teamId, eind: nu + BEURT_MS, speelt: false });
}

function onthul(k, goedTeam, winst = 1) {
  Object.assign(k, { fase: 'antwoord', beurt: null, eind: null, goedTeam, winst, speelt: !!huidigeVraag(k)?.muziek });
}

// Fout of te laat: de tegenpartij is aan zet. Is er nog maar een team over, dan krijgt dat
// meteen de beurt. Bij meer teams gaan de knoppen weer open voor wie nog niet is geweest.
// Bij Hints raadt alleen het eigen team, dus dan is de beurt meteen voorbij.
function doorgeven(k, nu) {
  if (huidigeVraag(k)?.doe) return onthul(k, null);
  if (k.beurt != null) k.geweest.push(k.beurt);
  const rest = k.teams.filter(t => !k.geweest.includes(t.id));
  if (!rest.length) onthul(k, null);
  else if (rest.length === 1) geefBeurt(k, rest[0].id, nu);
  else open(k);
}

const inBeurt = k => k.beurt != null && ['beurt', 'doen', 'tijdom'].includes(k.fase);

// punten = 2 kan alleen bij vragen waar titel en artiest los tellen.
export function goed(k, punten = 1) {
  if (!inBeurt(k)) return;
  const t = k.teams.find(x => x.id === k.beurt), winst = punten === 2 && huidigeVraag(k)?.max === 2 ? 2 : 1;
  t.punten += winst;
  onthul(k, t.id, winst);
}
export function fout(k, nu) { if (inBeurt(k)) doorgeven(k, nu); }
export function toonAntwoord(k) { if (inBeurt(k) || k.fase === 'open') onthul(k, null); }

// Groepsopdracht: de quizmaster stopt de klok, wijst de winnaars aan en deelt daarna de punten uit.
export function klaar(k) { if (k.fase === 'doen' && k.beurt == null) Object.assign(k, { fase: 'oordeel', eind: null, speelt: false }); }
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
  const nu = huidigeVraag(k), nieuw = verse(k, rondeVan(nu.ronde), !!nu.zwaar, k.stapel.map(x => x.vraag));
  if (!nieuw) return;
  k.stapel[k.i] = { ...item(k), vraag: nieuw.id };
  k.gedaan.push(nieuw.id);
}

// Een teruggezet spel kan een ronde bevatten die intussen uit staat. Wat daarvan nog moest komen, vervalt.
export function herstel(k) {
  k.stapel = k.stapel.filter((x, i) => i <= k.i || !rondeVan(x.ronde ?? vraagVan(x.vraag)?.ronde)?.uit);
  return k;
}

// Wordt aangeroepen zodra k.eind verstreken is.
export function tijdVoorbij(k, nu) {
  if (k.eind == null || nu < k.eind) return false;
  if (k.fase === 'doen' && k.beurt == null) klaar(k);
  else if (k.fase === 'beurt' || k.fase === 'doen') Object.assign(k, { fase: 'tijdom', eind: nu + HOORN_MS, speelt: false });
  else if (k.fase === 'tijdom') doorgeven(k, nu);
  else if (k.fase === 'aftel') open(k);
  else k.eind = null;
  return true;
}

export function punt(k, teamId, d) {
  const t = k.teams.find(x => x.id === teamId);
  if (t) t.punten = Math.max(0, t.punten + (d > 0 ? 1 : -1));
}

export function teamWeg(k, teamId, nu) {
  if (!k.teams.some(t => t.id === teamId)) return;
  k.teams = k.teams.filter(t => t.id !== teamId);
  k.geweest = k.geweest.filter(id => id !== teamId);
  k.winnaars = k.winnaars.filter(id => id !== teamId);
  if (k.beurt === teamId) { k.beurt = null; doorgeven(k, nu); }
  if (k.goedTeam === teamId) k.goedTeam = null;
}

// De quizmaster kan altijd terug naar het kiezen van rondes. Het lopende spel ligt klaar in k.pauze.
export function naarLobby(k) {
  if (k.fase === 'lobby') return;
  const { stapel, i, fase, beurt, geweest, goedTeam, winst, winnaars } = k;
  Object.assign(k, { ...leeg(), fase: 'lobby', middernacht: false, pauze: fase === 'einde' ? null : { stapel, i, fase, beurt, geweest, goedTeam, winst, winnaars } });
}

// Verder waar we waren. De klok van een beurt begint opnieuw en een liedje telt weer even af.
export function verder(k, nu) {
  if (k.fase !== 'lobby' || !k.pauze) return;
  Object.assign(k, k.pauze, { pauze: null });
  const v = huidigeVraag(k), er = id => k.teams.some(t => t.id === id);
  k.geweest = k.geweest.filter(er); k.winnaars = k.winnaars.filter(er);
  if (!er(k.goedTeam)) k.goedTeam = null;
  if (['opdracht', 'doen'].includes(k.fase) || (k.fase === 'tijdom' && v.doe)) {
    if (item(k).team && !er(item(k).team)) { k.fase = 'ronde'; volgende(k, nu); } else k.fase = 'opdracht';
  } else if (inBeurt(k)) { if (er(k.beurt)) geefBeurt(k, k.beurt, nu); else { k.beurt = null; doorgeven(k, nu); } }
  else if (v?.muziek && k.fase !== 'antwoord') { k.herstart++; Object.assign(k, { fase: 'aftel', eind: nu + AFTEL_MS }); }
}

// Bij welke vraag van welke ronde zijn we, en welke rondes komen er nog?
function plek(stapel, i) {
  const rondes = stapel.filter(x => x.ronde).map(x => x.ronde), kop = i < stapel.length ? stapel.findLastIndex((x, j) => j <= i && x.ronde) : -1;
  if (kop < 0) return null;
  const na = stapel.findIndex((x, j) => j > kop && x.ronde), r = rondeVan(stapel[kop].ronde), n = rondes.indexOf(r.id);
  return { r, vraag: i - kop, aantal: (na < 0 ? stapel.length : na) - kop - 1, nr: n + 1, van: rondes.length, straks: rondes.slice(n + 1) };
}

// Wat een scherm mag zien. Alleen de quizmaster krijgt het antwoord vooraf.
export function zicht(k, rol, nu, online = {}) {
  const v = huidigeVraag(k), p = plek(k.stapel, k.i), r = p?.r, stil = k.pauze && plek(k.pauze.stapel, k.pauze.i);
  return {
    code: k.code, fase: k.fase, i: k.i, beurt: k.beurt, geweest: k.geweest, goedTeam: k.goedTeam, winst: k.winst, winnaars: k.winnaars,
    rest: k.eind == null ? null : Math.max(0, k.eind - nu),
    speelt: k.speelt, refrein: k.refrein, herstart: k.herstart, middernacht: k.middernacht, deuntje: k.deuntje, proef: k.proef,
    teams: k.teams.map(t => ({ id: t.id, naam: t.naam, kleur: t.kleur, punten: t.punten, er: !!online[t.id] })),
    meester: !!online.meester,
    ronde: r && {
      naam: r.naam, intro: r.intro, doel: r.doel, doe: r.doe ?? null, nr: p.nr, van: p.van, aantal: p.aantal,
    },
    tussen: !!k.pauze || k.gespeeld.length > 0,
    pauze: stil && { naam: stil.r.naam, doe: stil.r.doe ?? null, vraag: stil.vraag, aantal: stil.aantal, straks: stil.straks },
    vraag: v && {
      nr: p.vraag, tekst: v.tekst, opties: v.opties ?? null, emoji: v.emoji ?? null, muziek: !!v.muziek, hulp: v.hulp ?? null, max: v.max ?? 1,
      ...(v.doe && { doe: v.doe, sec: v.sec, titel: v.titel ?? null, na: v.na ?? null }),
      ...(rol === 'meester' || k.fase === 'antwoord' ? { antwoord: v.antwoord, noot: v.noot ?? null } : {}),
    },
  };
}
