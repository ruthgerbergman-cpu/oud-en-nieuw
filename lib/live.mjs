// Verbindt de spelregels met de schermen: tv, quizmaster en teamtelefoons.
import { WebSocketServer } from 'ws';
import { randomBytes, randomInt } from 'node:crypto';
import * as spel from './spel.mjs';
import { PLATEN, rondeLijst, rondNieuwjaar, rondeVan, vraagVan } from './vragen.mjs';
import FRAGMENTEN from './fragmenten.mjs';
import BEGIN from './begin.mjs';
import { VERSIE } from '../public/versie.js';
import RADLIED, { BOMLIED } from './radlied.mjs';

const LETTERS = 'BCDFGHJKLMNPRSTVWXZ';
const MAX_KAMERS = 300;
const STIL_MS = 40_000;
const KLEUREN = new Set([0, 1, 2, 3, 4, 5, 9]), MAX_PUNTEN = 24_000; // 9 is de gum
const FASES = new Set(['lobby', 'ronde', 'rad', 'bom', 'aftel', 'lees', 'open', 'kies', 'dicht', 'beurt', 'tijdom', 'opdracht', 'doen', 'oordeel', 'antwoord', 'einde']);
const geheim = () => randomBytes(9).toString('base64url');
const tekst = x => (typeof x === 'string' && x.length <= 64 ? x : null);
const zoekt = k => !k.meesterSleutel || !!k.zoektMeester; // alleen dan werkt de code voor de quizmaster

export function maakLive(server, { pad = '/api/live', fragmenten = FRAGMENTEN, begin = fragmenten === FRAGMENTEN ? BEGIN : {} } = {}) {
  const kamers = new Map(); // code -> { k, wie:Set<ws>, klok, fragmenten:Map }
  const wss = new WebSocketServer({ server, path: pad, maxPayload: 128 * 1024 });

  const stuur = (ws, bericht) => { if (ws.readyState === 1) ws.send(JSON.stringify(bericht)); };
  const nee = (ws, reden, extra) => stuur(ws, { t: 'nee', reden, ...extra });

  function nieuweCode() {
    let code;
    do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (kamers.has(code));
    return code;
  }
  function zetKamer(k) {
    if (kamers.size >= MAX_KAMERS) for (const [c, x] of kamers) if (!x.wie.size) { clearTimeout(x.klok); kamers.delete(c); }
    if (kamers.size >= MAX_KAMERS) return null;
    const kamer = { k, wie: new Set(), klok: null, fragmenten: new Map(), vel: null };
    kamers.set(k.code, kamer);
    return kamer;
  }

  function online(kamer) {
    const o = {};
    for (const ws of kamer.wie) { if (ws.rol === 'meester') o.meester = true; if (ws.team) o[ws.team] = true; }
    return o;
  }

  // Vaste fragmenten staan in fragmenten.mjs. Wat ontbreekt, zoekt de tv zelf op en meldt hij hier.
  const naamVan = m => `${m.artiest}|${m.titel}`;
  const fragment = (kamer, v) => fragmenten[naamVan(v.muziek)] ?? kamer.fragmenten.get(v.id);
  function ontbreekt(kamer) {
    for (const x of kamer.k.stapel) {
      const v = x.vraag && vraagVan(x.vraag);
      if (v?.muziek && fragment(kamer, v) === undefined) return { id: v.id, ...v.muziek };
    }
    return null;
  }

  // De refreinen die onder een doe-opdracht klinken, achter elkaar.
  const platen = PLATEN.map(m => fragmenten[naamVan(m)]).filter(Boolean);
  const reeks = k => (platen.length && spel.huidigeVraag(k)?.doe ? Array.from({ length: 4 }, (_, j) => platen[(k.plaat + j) % platen.length]) : []);

  // Elke beurt een ander liedje, en elk team krijgt ze om en om (bij een even aantal teams schuift het elke ronde één op).
  const radlied = k => {
    if (k.fase !== 'rad') return null;
    const nr = k.stapel.slice(0, k.i).filter(x => x.rad).length, teams = k.teams.length;
    return RADLIED[(nr + (teams % 2 ? 0 : Math.floor(nr / teams))) % RADLIED.length];
  };

  // Een scherm van voor versie 8 kent Teken het! niet, en een scherm van voor versie 7 kent de nieuwste spelvormen niet, en voor versie 4 ook Hints niet.
  // Dan bieden we ze ook niet aan.
  const oud = ws => !(ws.versie >= VERSIE);
  function voorMeester(kamer, ws) {
    const tvs = [...kamer.wie].filter(x => x.rol === 'tv'), laagst = Math.min(...[...tvs, ws].map(x => x.versie));
    return {
      eerder: kamer.k.eerder, jaarwissel: rondNieuwjaar(),
      rondes: rondeLijst().filter(r => laagst >= (r.doe === 'teken' || r.doe === 'bom' || r.rad || r.soort === 'eigen' ? 8 : r.soort ? 7 : r.doe ? 4 : 0)).map(r => (r.doe || r.rad || r.soort === 'eigen' ? { ...r, aantal: spel.aantal(kamer.k, rondeVan(r.id)) } : r)),
      gespeeld: kamer.k.gespeeld, tvOud: tvs.some(oud), tvEr: tvs.length > 0,
    };
  }

  function vertel(kamer) {
    const nu = Date.now(), o = online(kamer), { k } = kamer;
    const v = spel.huidigeVraag(k), fr = v?.muziek ? fragment(kamer, v) : null, b = fr && begin[naamVan(v.muziek)];
    const stuk = b ? { url: fr, refrein: 0, ...b } : null; // waar de vraag begint, het vaste fragment is dan het refrein
    for (const ws of kamer.wie) {
      const s = { ...spel.zicht(k, ws.rol, nu, o), versie: VERSIE };
      if (ws.rol === 'tv') Object.assign(s, { claim: k.claim, bezet: !!k.meesterSleutel, zoekt: zoekt(k), fragment: (stuk && !(ws.versie >= 5) ? `${stuk.url}#t=${stuk.van},${stuk.tot}` : fr) ?? null, stuk, reeks: reeks(k), radlied: radlied(k), bomlied: k.fase === 'bom' ? BOMLIED : null, zoek: ontbreekt(kamer), kopie: k, eerder: k.eerder, gespeeld: k.gespeeld }); // een oude tv begint dankzij #t ook op het goede stuk
      if (ws.rol === 'team') Object.assign(s, { ik: ws.team, keus: k.keuzes[ws.team] ?? null, ...(v?.doe === 'teken' && k.beurt === ws.team && { woord: v.antwoord, vel: vel(kamer).n }) });
      if (ws.rol === 'meester') Object.assign(s, voorMeester(kamer, ws), { fragment: fr === undefined ? 'zoekt' : fr ? 'ok' : 'mist', stuk: !!stuk, woorden: spel.woorden(k), puzzels: spel.puzzels(k), kopie: k });
      stuur(ws, { t: 'staat', s });
    }
    clearTimeout(kamer.klok);
    const wek = spel.wekker(k);
    if (wek != null) kamer.klok = setTimeout(() => {
      try { spel.tijdVoorbij(k, Date.now()); vertel(kamer); } catch (e) { console.error('klok', e.message); }
    }, Math.max(5, wek - nu));
  }

  // Teken het!: de tekening hoort bij de beurt en staat los van de stand. De telefoon stuurt steeds de nieuwe punten,
  // wij geven ze meteen door aan de tv. Wie later binnenkomt, krijgt de hele tekening in één keer.
  const vel = kamer => (kamer.vel?.i === kamer.k.i ? kamer.vel : (kamer.vel = { i: kamer.k.i, n: 0, lijnen: [] }));
  const heel = kamer => ({ t: 'teken', i: kamer.k.i, alles: vel(kamer).lijnen });
  const goedeLijn = l => Array.isArray(l) && l.length >= 3 && l.length % 2 === 1 && KLEUREN.has(l[0]) && l.every(x => Number.isInteger(x) && x >= 0 && x <= 1000);
  function teken(kamer, ws, b) {
    const { k } = kamer;
    if (k.fase !== 'doen' || k.beurt !== ws.team || b.i !== k.i || spel.huidigeVraag(k)?.doe !== 'teken') return;
    const x = vel(kamer);
    if (Array.isArray(b.alles)) {
      if (!b.alles.every(goedeLijn) || b.alles.reduce((a, l) => a + l.length, 0) > MAX_PUNTEN) return;
      x.lijnen = b.alles;
    } else {
      // l: de hoeveelste lijn. Mist er iets door een wifi-hapering, dan vragen we de hele tekening opnieuw.
      if (!goedeLijn([b.k, ...(b.p ?? [])]) || x.n + b.p.length > MAX_PUNTEN) return;
      if (b.l === x.lijnen.length) x.lijnen.push([b.k]);
      if (b.l !== x.lijnen.length - 1 || b.van !== x.lijnen[b.l].length) return stuur(ws, { t: 'teken', i: k.i, opnieuw: true });
      x.lijnen[b.l].push(...b.p);
    }
    x.n = x.lijnen.reduce((a, l) => a + l.length, 0);
    const door = b.alles ? heel(kamer) : { t: 'teken', i: k.i, l: b.l, k: b.k, van: b.van, p: b.p };
    for (const tv of kamer.wie) if (tv.rol === 'tv') stuur(tv, door);
  }

  // De tv en de quizmaster onthouden welke rondes op een eerdere avond zijn gespeeld. Hier voegen we dat samen.
  function onthoud(k, lijst) {
    if (!lijst || typeof lijst !== 'object') return;
    for (const [id, dag] of Object.entries(lijst).slice(0, 200)) if (rondeVan(id) && /^(\d{4}-\d\d-\d\d)?$/.test(dag) && !(k.eerder[id] > dag)) k.eerder[id] = dag;
  }

  function erin(ws, kamer, rol, team = null) {
    for (const oud of kamer.wie) {
      if (oud !== ws && ((rol === 'team' && oud.team === team) || (rol === 'meester' && oud.rol === 'meester'))) {
        kamer.wie.delete(oud);
        if (rol === 'meester' && oud.sleutel !== ws.sleutel) oud.close(4002, 'Afgelost'); else oud.close(4000, 'Elders geopend');
      }
    }
    Object.assign(ws, { kamer, rol, team });
    kamer.wie.add(ws);
    vertel(kamer);
    if (kamer.vel?.i === kamer.k.i && kamer.vel.n && (rol === 'tv' || team === kamer.k.beurt)) stuur(ws, heel(kamer));
  }

  const geldig = (x, rol, sleutel) => x && typeof x === 'object' && /^[A-Z]{4}$/.test(x.code) && x[rol === 'tv' ? 'tvSleutel' : 'meesterSleutel'] === sleutel
    && Array.isArray(x.teams) && x.teams.length <= spel.MAX_TEAMS && Array.isArray(x.stapel) && x.stapel.length < 400 && Array.isArray(x.geweest)
    && ['gespeeld', 'gedaan', 'winnaars'].every(n => x[n] === undefined || Array.isArray(x[n])) && Number.isInteger(x.i) && FASES.has(x.fase)
    && x.teams.every(t => Number.isInteger(t.id) && typeof t.naam === 'string' && t.naam.length <= 22 && Number.isInteger(t.kleur) && Number.isInteger(t.punten) && (t.leeftijd == null || spel.LEEFTIJDEN.includes(t.leeftijd)));

  function hallo(ws, b) {
    ws.versie = Number(b.versie) || 0;
    const code = String(b.code ?? '').toUpperCase(), sleutel = tekst(b.sleutel);
    if (b.rol === 'tv' && !b.code) {
      const k = spel.nieuweKamer(nieuweCode(), geheim(), geheim());
      const kamer = zetKamer(k);
      if (!kamer) return nee(ws, 'vol');
      onthoud(k, b.eerder); k.rustig = b.rustig === true; // een tv die hapert, onthoudt dat voor de volgende keer
      stuur(ws, { t: 'kamer', code: k.code, sleutel: k.tvSleutel });
      return erin(ws, kamer, 'tv');
    }
    let kamer = kamers.get(code);
    // Is de server herstart, dan zet de tv of de telefoon van de quizmaster het spel terug.
    if (!kamer && (b.rol === 'tv' || b.rol === 'meester') && sleutel && geldig(b.kopie, b.rol, sleutel) && b.kopie.code === code) kamer = zetKamer(spel.herstel({ ...spel.nieuweKamer(code), ...b.kopie }));
    if (!kamer) return nee(ws, 'onbekend');
    const { k } = kamer;
    if (b.rol === 'tv') {
      if (!sleutel || sleutel !== k.tvSleutel) return nee(ws, 'geen-toegang');
      onthoud(k, b.eerder);
      return erin(ws, kamer, 'tv');
    }
    if (b.rol === 'meester') {
      if (!sleutel) return nee(ws, 'geen-toegang');
      // Wie de code als eerste scant, is de quizmaster. Daarna komt alleen die telefoon er nog in, ook als hij even weg was.
      const gescand = zoekt(k) && tekst(b.claim) === k.claim;
      if (sleutel !== k.meesterSleutel && !gescand) return nee(ws, 'geen-toegang');
      if (gescand || k.zoektMeester === 'weg') k.zoektMeester = null; // is de quizmaster er zelf weer, dan hoeven we niet verder te zoeken
      k.meesterSleutel = ws.sleutel = sleutel;
      onthoud(k, b.eerder);
      return erin(ws, kamer, 'meester');
    }
    if (b.rol === 'team' && sleutel) {
      const bekend = k.teams.find(t => t.sleutel === sleutel);
      if (bekend) return erin(ws, kamer, 'team', bekend.id);
      const o = online(kamer), los = k.teams.filter(t => !o[t.id]);
      if (b.naam == null) return nee(ws, 'naam', { los: los.map(t => t.naam) });
      const terug = los.find(t => t.naam.toLowerCase() === String(b.naam).trim().toLowerCase());
      if (terug) { terug.sleutel = sleutel; return erin(ws, kamer, 'team', terug.id); }
      const { team, fout } = spel.teamErbij(k, b.naam, sleutel);
      return team ? erin(ws, kamer, 'team', team.id) : nee(ws, 'naam', { melding: fout, los: los.map(t => t.naam) });
    }
  }

  const MEESTER = {
    start: (k, b) => spel.start(k, Array.isArray(b.rondes) ? b.rondes : [], !!b.door),
    volgende: (k, b, nu) => spel.volgende(k, nu),
    goed: (k, b) => spel.goed(k, b.punten),
    fout: (k, b, nu) => spel.fout(k, nu),
    onthul: k => spel.toonAntwoord(k),
    klaar: k => spel.klaar(k),
    kroon: (k, b) => spel.kroon(k, b.team),
    wissel: k => spel.wissel(k),
    woord: (k, b) => spel.kiesWoord(k, b),
    niveau: (k, b) => spel.kiesNiveau(k, b.zwaar),
    radkies: (k, b, nu) => spel.kiesDeel(k, b.deel, nu),
    bomdoor: (k, b, nu) => spel.bomDoor(k, b.n, nu),
    bomterug: (k, b, nu) => spel.bomTerug(k, b.team, b.n, nu),
    tekentijd: (k, b) => spel.kiesTijd(k, b.sec),
    punt: (k, b) => spel.punt(k, b.team, b.d),
    teamweg: (k, b, nu) => spel.teamWeg(k, b.team, nu),
    lobby: (k, b, nu) => spel.naarLobby(k, nu),
    leeftijd: (k, b) => spel.zetLeeftijd(k, b.team, b.jaar),
    leesvoor: k => spel.leesNogEens(k),
    stemproef: k => { k.stemproef++; },
    regels: (k, b) => {
      if ([15, 20].includes(b.tijd)) k.tijd = b.tijd;
      if (['tv', 'zelf', 'uit'].includes(b.voorlezen)) k.voorlezen = b.voorlezen;
      if ([0, 1, 2].includes(b.voorsprong)) k.voorsprong = b.voorsprong;
      for (const n of ['aftrek', 'rustig']) if (typeof b[n] === 'boolean') k[n] = b[n];
      if (Array.isArray(b.delen)) { const d = spel.DELEN.filter(x => b.delen.includes(x)); if (d.length > 1) k.radDelen = d; } // met één onderdeel valt er niets te draaien
    },
    verder: (k, b, nu) => spel.verder(k, nu),
    vrij: (k, b) => spel.geefVrij(k, b.ronde),
    deuntje: (k, b) => { if (![0, 1, 2, 3].includes(b.stand)) return; k.deuntje = b.stand; if (b.stand) k.proef++; },
    muziek: (k, b) => { if (k.fase === 'aftel') return; k.speelt = !!b.aan; if (b.opnieuw || b.refrein) { k.herstart++; k.refrein = !!b.refrein; } },
    middernacht: (k, b) => { k.middernacht = !!b.aan; },
  };
  // Een dubbele tik mag geen twee stappen zetten: de telefoon stuurt mee welke stand hij zag.
  const STAP = new Set(['volgende', 'goed', 'fout', 'onthul', 'klaar', 'wissel', 'woord', 'niveau', 'radkies']);

  wss.on('connection', ws => {
    ws.laatst = Date.now();
    ws.on('error', () => {});
    ws.on('message', ruw => {
      ws.laatst = Date.now();
      try {
        const b = JSON.parse(ruw), nu = Date.now();
        if (b.t === 'ping') return stuur(ws, { t: 'pong' });
        if (b.t === 'hallo' && !ws.kamer) return hallo(ws, b);
        const kamer = ws.kamer;
        if (!kamer?.wie.has(ws)) return;
        const { k } = kamer;
        if (b.t === 'druk' && ws.rol === 'team') { if (spel.druk(k, ws.team, nu)) vertel(kamer); return; }
        if (b.t === 'keus' && ws.rol === 'team') { const o = online(kamer); if (spel.kies(k, ws.team, b.w, b.vast, nu, id => o[id])) vertel(kamer); return; }
        if (b.t === 'niveau' && ws.rol === 'team') { if (b.i === k.i && spel.kiesNiveau(k, b.zwaar, ws.team)) vertel(kamer); return; }
        if (b.t === 'draai' && ws.rol === 'team') { if (b.i === k.i && spel.draai(k, nu, ws.team)) vertel(kamer); return; }
        if (b.t === 'radkies' && ws.rol === 'team') { if (b.i === k.i && spel.kiesDeel(k, b.deel, nu, ws.team)) vertel(kamer); return; }
        if (b.t === 'bomdoor' && ws.rol === 'team') { if (b.i === k.i && spel.bomDoor(k, b.n, nu, ws.team, b.w)) vertel(kamer); return; }
        if (b.t === 'nogeens' && ws.rol === 'team') { if (b.i === k.i && spel.leesNogEens(k, ws.team)) vertel(kamer); return; }
        if (b.t === 'gelezen' && ws.rol === 'tv') { if (spel.gelezen(k, b.i, !!b.mis, nu)) vertel(kamer); return; }
        if (b.t === 'stem' && ws.rol === 'tv') { if (k.stem !== !!b.er) { k.stem = !!b.er; vertel(kamer); } return; } // heeft deze laptop een Nederlandse stem?
        if (b.t === 'quizmaster' && ws.rol === 'tv') { // alleen op de laptop kun je om een andere quizmaster vragen
          if (!k.meesterSleutel || !!k.zoektMeester === !!b.zoek) return;
          if (b.zoek) Object.assign(k, { zoektMeester: online(kamer).meester ? 'ander' : 'weg', claim: geheim() }); // steeds een nieuwe code: een oude link of foto werkt dan niet
          else k.zoektMeester = null;
          return vertel(kamer);
        }
        if (b.t === 'teken' && ws.rol === 'team') return teken(kamer, ws, b);
        if (b.t === 'fragment' && ws.rol === 'tv' && vraagVan(b.id)?.muziek) {
          kamer.fragmenten.set(b.id, /^https:\/\/[a-z0-9-]+\.itunes\.apple\.com\//.test(b.url) ? String(b.url).slice(0, 400) : null);
          return vertel(kamer);
        }
        if (ws.rol !== 'meester' || !Object.hasOwn(MEESTER, b.t)) return;
        if (STAP.has(b.t) && b.op !== `${k.i}/${k.fase}/${k.beurt ?? ''}${k.fase === 'rad' ? `/${k.stapel[k.i].n}/${k.eind != null}` : ''}`) return;
        const voor = new Set(k.teams.map(t => t.id)), was = k.fase;
        MEESTER[b.t](k, b, nu);
        if (was === 'opdracht' && k.fase === 'doen') kamer.vel = null; // elke beurt begint op een leeg vel
        for (const x of [...kamer.wie]) if (x.team && voor.has(x.team) && !k.teams.some(t => t.id === x.team)) { kamer.wie.delete(x); x.close(4001, 'Verwijderd'); }
        vertel(kamer);
      } catch (e) { console.error('bericht', e.message); }
    });
    ws.on('close', () => { const kamer = ws.kamer; if (kamer?.wie.delete(ws)) vertel(kamer); });
  });

  // Telefoons die zonder afmelden wegvallen (batterij leeg, wifi uit).
  const veeg = setInterval(() => {
    const grens = Date.now() - STIL_MS;
    for (const ws of wss.clients) if (ws.laatst < grens) ws.terminate();
  }, 10_000);
  veeg.unref();

  return {
    kamers,
    sluit() { clearInterval(veeg); for (const { klok } of kamers.values()) clearTimeout(klok); for (const ws of wss.clients) ws.close(1012, 'Herstart'); },
  };
}
