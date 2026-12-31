// Spelregels. Puur: geen netwerk en geen timers, de tijd komt als argument binnen.
import { RONDES, vraagVan, rondeVan } from './vragen.mjs';

export const BEURT_MS = 20_000;
export const HOORN_MS = 2_500; // na de hoorn kan de quizmaster nog even "goed" tikken
export const AFTEL_MS = 5_000; // rust voor een liedje: "Klaar?" en dan 3, 2, 1
export const MAX_TEAMS = 6;

export function nieuweKamer(code, claim, tvSleutel) {
  return {
    code, claim, tvSleutel, meesterSleutel: null, volgTeam: 1, teams: [],
    fase: 'lobby', stapel: [], i: -1, beurt: null, geweest: [], eind: null,
    goedTeam: null, speelt: false, herstart: 0, middernacht: false,
    gespeeld: [], deuntje: 2, // quizmuziekje: 0 uit, 1 zacht, 2 normaal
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

// door: de punten van het vorige rondje blijven staan. Een gespeelde ronde zit op slot tot geefVrij.
export function start(k, rondeIds, door = false) {
  const gekozen = RONDES.filter(r => rondeIds.includes(r.id) && !k.gespeeld.includes(r.id)).sort((a, b) => rondeIds.indexOf(a.id) - rondeIds.indexOf(b.id));
  if (!gekozen.length || !k.teams.length) return false;
  k.stapel = gekozen.flatMap(r => [{ ronde: r.id }, ...r.vragen.map(v => ({ vraag: v.id }))]);
  if (!door) k.teams.forEach(t => { t.punten = 0; });
  k.i = -1;
  volgende(k);
  return true;
}

export function geefVrij(k, rondeId) { k.gespeeld = k.gespeeld.filter(id => id !== rondeId); }

export function volgende(k, nu = 0) {
  if (k.fase === 'lobby' && !k.stapel.length) return;
  if (k.fase === 'aftel') return open(k); // de quizmaster slaat het aftellen over
  Object.assign(k, { beurt: null, geweest: [], eind: null, goedTeam: null, speelt: false });
  k.i = Math.min(k.i + 1, k.stapel.length);
  const it = item(k);
  if (!it) k.fase = 'einde';
  else if (it.ronde) { k.fase = 'ronde'; if (!k.gespeeld.includes(it.ronde)) k.gespeeld.push(it.ronde); }
  else {
    k.herstart++;
    if (huidigeVraag(k).muziek) Object.assign(k, { fase: 'aftel', eind: nu + AFTEL_MS });
    else open(k);
  }
}

function open(k) { Object.assign(k, { fase: 'open', beurt: null, eind: null, speelt: !!huidigeVraag(k)?.muziek }); }

export function druk(k, teamId, nu) {
  if (k.fase !== 'open' || k.geweest.includes(teamId) || !k.teams.some(t => t.id === teamId)) return false;
  geefBeurt(k, teamId, nu);
  return true;
}

function geefBeurt(k, teamId, nu) {
  Object.assign(k, { fase: 'beurt', beurt: teamId, eind: nu + BEURT_MS, speelt: false });
}

function onthul(k, goedTeam) {
  Object.assign(k, { fase: 'antwoord', beurt: null, eind: null, goedTeam, speelt: !!huidigeVraag(k)?.muziek });
}

// Fout of te laat: de tegenpartij is aan zet. Is er nog maar een team over, dan krijgt dat
// meteen de beurt. Bij meer teams gaan de knoppen weer open voor wie nog niet is geweest.
function doorgeven(k, nu) {
  if (k.beurt != null) k.geweest.push(k.beurt);
  const rest = k.teams.filter(t => !k.geweest.includes(t.id));
  if (!rest.length) onthul(k, null);
  else if (rest.length === 1) geefBeurt(k, rest[0].id, nu);
  else open(k);
}

const inBeurt = k => k.fase === 'beurt' || k.fase === 'tijdom';

export function goed(k) {
  if (!inBeurt(k)) return;
  const t = k.teams.find(x => x.id === k.beurt);
  t.punten++;
  onthul(k, t.id);
}
export function fout(k, nu) { if (inBeurt(k)) doorgeven(k, nu); }
export function toonAntwoord(k) { if (inBeurt(k) || k.fase === 'open') onthul(k, null); }

// Wordt aangeroepen zodra k.eind verstreken is.
export function tijdVoorbij(k, nu) {
  if (k.eind == null || nu < k.eind) return false;
  if (k.fase === 'beurt') Object.assign(k, { fase: 'tijdom', eind: nu + HOORN_MS });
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
  if (k.beurt === teamId) { k.beurt = null; doorgeven(k, nu); }
  if (k.goedTeam === teamId) k.goedTeam = null;
}

export function naarLobby(k) {
  Object.assign(k, { fase: 'lobby', stapel: [], i: -1, beurt: null, geweest: [], eind: null, goedTeam: null, speelt: false, middernacht: false });
}

// Wat een scherm mag zien. Alleen de quizmaster krijgt het antwoord vooraf.
export function zicht(k, rol, nu, online = {}) {
  const it = item(k), v = huidigeVraag(k);
  const r = v ? rondeVan(v.ronde) : it?.ronde ? rondeVan(it.ronde) : null;
  const rondes = k.stapel.filter(x => x.ronde).map(x => x.ronde);
  return {
    code: k.code, fase: k.fase, i: k.i, beurt: k.beurt, geweest: k.geweest, goedTeam: k.goedTeam,
    rest: k.eind == null ? null : Math.max(0, k.eind - nu),
    speelt: k.speelt, herstart: k.herstart, middernacht: k.middernacht, deuntje: k.deuntje,
    teams: k.teams.map(t => ({ id: t.id, naam: t.naam, kleur: t.kleur, punten: t.punten, er: !!online[t.id] })),
    meester: !!online.meester,
    ronde: r && { naam: r.naam, intro: r.intro, doel: r.doel, nr: rondes.indexOf(r.id) + 1, van: rondes.length, aantal: r.vragen.length },
    vraag: v && {
      nr: v.nr, tekst: v.tekst, opties: v.opties ?? null, emoji: v.emoji ?? null, muziek: !!v.muziek,
      ...(rol === 'meester' || k.fase === 'antwoord' ? { antwoord: v.antwoord, noot: v.noot ?? null } : {}),
    },
  };
}
