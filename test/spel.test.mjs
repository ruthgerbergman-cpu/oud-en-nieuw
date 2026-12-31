import test from 'node:test';
import assert from 'node:assert/strict';
import * as spel from '../lib/spel.mjs';
import { RONDES, rondeLijst, vraagVan } from '../lib/vragen.mjs';
import { kies } from '../public/kies.js';
import FRAGMENTEN from '../lib/fragmenten.mjs';
import BEGIN from '../lib/begin.mjs';

function klaar(n, ronde = 'k-dieren') {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  for (let i = 1; i <= n; i++) spel.teamErbij(k, `Team ${i}`, `s${i}`);
  assert.ok(spel.start(k, [ronde]));
  spel.volgende(k);
  assert.equal(k.fase, 'open');
  return k;
}

test('de eerste drukker krijgt de beurt en 20 seconden', () => {
  const k = klaar(2);
  assert.ok(spel.druk(k, 2, 1000));
  assert.ok(!spel.druk(k, 1, 1001));
  assert.deepEqual([k.fase, k.beurt, k.eind], ['beurt', 2, 21000]);
  spel.goed(k);
  assert.deepEqual([k.fase, k.goedTeam, k.teams[1].punten], ['antwoord', 2, 1]);
});

test('fout: bij twee teams krijgt de tegenpartij meteen 20 seconden', () => {
  const k = klaar(2);
  spel.druk(k, 1, 0); spel.fout(k, 5000);
  assert.deepEqual([k.fase, k.beurt, k.eind], ['beurt', 2, 25000]);
  spel.fout(k, 6000);
  assert.deepEqual([k.fase, k.goedTeam], ['antwoord', null]);
  assert.deepEqual(k.teams.map(t => t.punten), [0, 0]);
});

test('geen antwoord: hoorn op 0, kort respijt, dan de tegenpartij', () => {
  const k = klaar(2);
  spel.druk(k, 1, 0);
  assert.ok(!spel.tijdVoorbij(k, 19999));
  assert.ok(spel.tijdVoorbij(k, 20000));
  assert.deepEqual([k.fase, k.beurt], ['tijdom', 1]);
  assert.ok(spel.tijdVoorbij(k, 22500));
  assert.deepEqual([k.fase, k.beurt, k.eind], ['beurt', 2, 42500]);
});

test('goed tijdens het respijt telt nog', () => {
  const k = klaar(2);
  spel.druk(k, 1, 0); spel.tijdVoorbij(k, 20000); spel.goed(k);
  assert.equal(k.teams[0].punten, 1);
});

test('drie teams: na een fout mogen alleen de anderen drukken', () => {
  const k = klaar(3);
  spel.druk(k, 1, 0); spel.fout(k, 1);
  assert.equal(k.fase, 'open');
  assert.ok(!spel.druk(k, 1, 2));
  assert.ok(spel.druk(k, 3, 2));
  spel.fout(k, 3);
  assert.deepEqual([k.fase, k.beurt], ['beurt', 2]);
});

test('team weg tijdens zijn beurt laat het spel doorgaan', () => {
  const k = klaar(2);
  spel.druk(k, 1, 0); spel.teamWeg(k, 1, 1);
  assert.deepEqual([k.fase, k.beurt], ['beurt', 2]);
});

test('alleen de quizmaster ziet het antwoord vooraf', () => {
  const k = klaar(2);
  const alles = r => JSON.stringify(spel.zicht(k, r, 0));
  assert.match(alles('meester'), /blauwe vinvis/);
  assert.doesNotMatch(alles('tv'), /blauwe vinvis/);
  assert.doesNotMatch(alles('team'), /blauwe vinvis/);
  spel.toonAntwoord(k);
  assert.match(alles('tv'), /blauwe vinvis/);
});

test('een hele quiz loopt door tot het einde', () => {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  spel.teamErbij(k, 'A', 'a');
  spel.start(k, RONDES.map(r => r.id));
  let n = 0;
  while (k.fase !== 'einde' && n < 900) {
    if (k.fase === 'open') { spel.druk(k, 1, 0); spel.goed(k, 2); }
    if (k.fase === 'doen') { if (k.beurt) spel.goed(k); else spel.klaar(k); }
    if (k.fase === 'oordeel') spel.kroon(k, 1);
    spel.volgende(k); n++;
  }
  assert.equal(k.fase, 'einde');
  // Titel én artiest is 2 punten, Hints is bij één team vier beurten, en drie groepsopdrachten van 5 punten.
  const gewoon = RONDES.filter(r => !r.doe).flatMap(r => r.vragen).reduce((a, x) => a + (x.max ?? 1), 0);
  assert.equal(k.teams[0].punten, gewoon + 4 + 15);
});

test('volwassenenmuziek: titel of artiest is 1 punt, allebei 2. Andere vragen blijven 1 punt', () => {
  for (const [ronde, punten, verwacht] of [['v-muziek', 1, 1], ['v-muziek', 2, 2], ['v-muziek', undefined, 1], ['v-muziek-film', 2, 1], ['k-muziek', 2, 1], ['v-sport', 2, 1]]) {
    const k = spel.nieuweKamer('BCDF', 'c', 't');
    spel.teamErbij(k, 'A', 'a'); spel.teamErbij(k, 'B', 'b');
    spel.start(k, [ronde]); spel.volgende(k); spel.volgende(k);
    if (k.fase === 'aftel') spel.volgende(k);
    if (k.fase !== 'open') { spel.naarLobby(k); spel.geefVrij(k, ronde); spel.start(k, [ronde]); spel.volgende(k); }
    assert.ok(spel.druk(k, 2, 0)); spel.goed(k, punten);
    assert.deepEqual([k.teams[1].punten, k.winst], [verwacht, verwacht], `${ronde} ${punten}`);
  }
});

function doe(n, ronde) {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  for (let i = 1; i <= n; i++) spel.teamErbij(k, `Team ${i}`, `s${i}`);
  spel.start(k, [ronde]); spel.volgende(k);
  assert.equal(k.fase, 'opdracht');
  return k;
}

test('Hints: teams om de beurt, 30 seconden, alleen het eigen team raadt', () => {
  const k = doe(2, 'v-hints');
  assert.deepEqual([k.beurt, k.eind], [1, null]);
  assert.match(JSON.stringify(spel.zicht(k, 'meester', 0)), /Vuurwerk afsteken/);
  for (const rol of ['tv', 'team']) assert.doesNotMatch(JSON.stringify(spel.zicht(k, rol, 0)), /Vuurwerk afsteken/);
  spel.volgende(k, 1000);
  assert.deepEqual([k.fase, k.beurt, k.eind, k.speelt], ['doen', 1, 31000, true]);
  assert.ok(!spel.druk(k, 2, 2000));
  assert.doesNotMatch(JSON.stringify(spel.zicht(k, 'tv', 2000)), /Vuurwerk afsteken/);
  spel.goed(k);
  assert.deepEqual([k.fase, k.goedTeam, k.teams.map(t => t.punten)], ['antwoord', 1, [1, 0]]);
  spel.volgende(k); assert.deepEqual([k.fase, k.beurt], ['opdracht', 2]);
  spel.volgende(k, 0); spel.tijdVoorbij(k, 30000);
  assert.deepEqual([k.fase, k.beurt], ['tijdom', 2]);
  spel.tijdVoorbij(k, 32500);
  assert.deepEqual([k.fase, k.goedTeam, k.teams.map(t => t.punten)], ['antwoord', null, [1, 0]]); // geen kans voor de tegenpartij
  let beurten = 2; while (k.fase !== 'einde') { spel.volgende(k); if (k.fase === 'opdracht') beurten++; if (k.fase === 'doen') spel.fout(k); }
  assert.equal(beurten, 8);
});

test('Hints: zes teams krijgen elk twee beurten, en een ander woord mag', () => {
  const k = doe(6, 'v-hints');
  assert.equal(k.stapel.filter(x => x.vraag).length, 12);
  const eerste = k.stapel[1].vraag; spel.wissel(k);
  assert.notEqual(k.stapel[1].vraag, eerste);
  assert.equal(new Set(k.stapel.map(x => x.vraag)).size, 13);
  while (!vraagVan(k.stapel[k.i]?.vraag ?? '')?.zwaar) { spel.volgende(k, 0); if (k.fase === 'doen') spel.fout(k, 0); }
  spel.wissel(k); assert.ok(vraagVan(k.stapel[k.i].vraag).zwaar); // een moeilijk woord wisselt voor een ander moeilijk woord
});

test('Hints: een vertrokken team wordt overgeslagen', () => {
  const k = doe(3, 'v-hints');
  spel.teamWeg(k, 2, 0); spel.volgende(k, 0); spel.fout(k, 0); spel.volgende(k);
  assert.equal(k.beurt, 3);
});

test('Hints: om en om gewoon en moeilijk, voor elk team evenveel', () => {
  for (const [teams, beurten] of [[1, 4], [2, 4], [3, 4], [4, 3], [5, 2], [6, 2]]) {
    const k = doe(teams, 'v-hints'), per = {};
    for (const x of k.stapel.filter(x => x.vraag)) (per[x.team] ??= []).push(!!vraagVan(x.vraag).zwaar);
    assert.equal(Object.keys(per).length, teams);
    for (const rij of Object.values(per)) assert.deepEqual(rij, [false, true, false, true].slice(0, beurten));
  }
});

test('een ronde die uit staat is niet te kiezen en verdwijnt uit een teruggezet spel', () => {
  assert.ok(!rondeLijst.some(r => r.id === 'a-groep') && rondeLijst.some(r => r.id === 'v-hints'));
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  spel.teamErbij(k, 'A', 'a'); spel.start(k, ['v-sport', 'a-groep', 'v-hints']); spel.volgende(k);
  const nu = k.stapel[k.i];
  spel.herstel(k);
  assert.equal(k.stapel[k.i], nu);
  assert.ok(!k.stapel.some(x => (x.ronde ?? x.vraag).startsWith('a-groep')) && k.stapel.some(x => x.ronde === 'v-hints'));
});

test('doe-rondes blijven te kiezen en geven steeds nieuwe opdrachten', () => {
  const k = doe(2, 'v-hints'), gezien = new Set();
  for (let keer = 0; keer < 10; keer++) {
    while (k.fase !== 'einde') { if (k.fase === 'opdracht') gezien.add(k.stapel[k.i].vraag); spel.volgende(k, 0); if (k.fase === 'doen') spel.fout(k, 0); }
    spel.naarLobby(k); assert.ok(spel.start(k, ['v-hints'], true));
  }
  assert.equal(gezien.size, 80); // tien rondes van acht beurten zonder herhaling
  assert.deepEqual(k.gespeeld, []);
});

test('groepsopdracht: na de tijd kiest de quizmaster de winnaars, elk 5 punten', () => {
  const k = doe(3, 'a-groep');
  assert.equal(k.stapel.filter(x => x.vraag).length, 3);
  spel.volgende(k, 0);
  assert.deepEqual([k.fase, k.beurt, k.eind], ['doen', null, 60000]);
  spel.kroon(k, 1); assert.deepEqual(k.winnaars, []); // nog te vroeg
  spel.tijdVoorbij(k, 60000);
  assert.deepEqual([k.fase, k.eind], ['oordeel', null]);
  spel.kroon(k, 1); spel.kroon(k, 2); spel.kroon(k, 3); spel.kroon(k, 2);
  assert.deepEqual(k.teams.map(t => t.punten), [0, 0, 0]);
  spel.volgende(k);
  assert.deepEqual([k.fase, k.winnaars, k.winst, k.teams.map(t => t.punten)], ['antwoord', [1, 3], 5, [5, 0, 5]]);
  spel.volgende(k); spel.volgende(k, 0); spel.klaar(k); spel.volgende(k); // eerder gestopt, niemand wint
  assert.deepEqual([k.fase, k.winnaars, k.teams.map(t => t.punten)], ['antwoord', [], [5, 0, 5]]);
});

test('nog een rondje: punten tellen door of beginnen op nul, gespeelde rondes blijven bekend', () => {
  const k = klaar(2);
  spel.druk(k, 1, 0); spel.goed(k); spel.naarLobby(k);
  assert.deepEqual([k.fase, k.teams[0].punten, k.gespeeld], ['lobby', 1, ['k-dieren']]);
  spel.start(k, ['v-sport'], true);
  assert.deepEqual([k.teams[0].punten, k.gespeeld], [1, ['k-dieren', 'v-sport']]);
  spel.naarLobby(k); spel.start(k, ['v-voetbal']);
  assert.equal(k.teams[0].punten, 0);
});

test('een gespeelde ronde zit op slot tot de quizmaster hem vrijgeeft', () => {
  const k = klaar(2); spel.naarLobby(k);
  assert.equal(spel.start(k, ['k-dieren']), false);
  assert.equal(k.fase, 'lobby');
  spel.start(k, ['k-dieren', 'v-sport']);
  assert.deepEqual(k.stapel.filter(x => x.ronde), [{ ronde: 'v-sport' }]);
  spel.naarLobby(k); spel.geefVrij(k, 'k-dieren');
  assert.ok(spel.start(k, ['k-dieren']));
});

test('twee keer snel op start tikken slaat geen ronde over', () => {
  const k = spel.nieuweKamer('ABCD', 'tv', 'claim');
  spel.teamErbij(k, 'A', 'a');
  assert.ok(spel.start(k, ['v-sport', 'v-eten']));
  assert.equal(spel.start(k, ['v-sport', 'v-eten']), false);
  assert.equal(k.stapel[k.i].ronde, 'v-sport');
  assert.deepEqual(k.gespeeld, ['v-sport']);
});

test('liedje: eerst aftellen met de knoppen dicht, dan pas muziek', () => {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  for (const n of ['A', 'B', 'C']) spel.teamErbij(k, n, n);
  spel.start(k, ['v-muziek']); spel.volgende(k, 1000);
  assert.deepEqual([k.fase, k.eind, k.speelt], ['aftel', 6000, false]);
  assert.ok(!spel.druk(k, 1, 2000));
  assert.doesNotMatch(JSON.stringify(spel.zicht(k, 'tv', 2000)), /ABBA/);
  assert.ok(!spel.tijdVoorbij(k, 5999));
  assert.ok(spel.tijdVoorbij(k, 6000));
  assert.deepEqual([k.fase, k.eind, k.speelt], ['open', null, true]);
  assert.ok(spel.druk(k, 1, 7000)); spel.fout(k, 8000);
  assert.deepEqual([k.fase, k.speelt], ['open', true]); // na een fout gaat de muziek zonder aftellen verder
  spel.toonAntwoord(k); spel.volgende(k, 9000); spel.volgende(k, 9500);
  assert.deepEqual([k.fase, k.eind, k.speelt], ['open', null, true]); // quizmaster slaat het aftellen over
});

test('namen: dubbel en leeg worden geweigerd, maximaal zes teams', () => {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  assert.ok(spel.teamErbij(k, ' Oma ', 'a').team);
  assert.ok(spel.teamErbij(k, 'oma', 'b').fout);
  assert.ok(spel.teamErbij(k, '  ', 'b').fout);
  for (let i = 0; i < 5; i++) spel.teamErbij(k, `T${i}`, `${i}`);
  assert.ok(spel.teamErbij(k, 'Zeven', 'z').fout);
});

test('fragment: kiest het origineel en geen karaoke', () => {
  const r = (artistName, trackName) => ({ artistName, trackName, previewUrl: `u:${artistName}:${trackName}` });
  const lijst = [r('Karaoke Hits', 'Africa'), r('TOTO', 'Africa (Live)'), r('TOTO', 'Africa')];
  assert.equal(kies(lijst, { artiest: 'Toto', titel: 'Africa' }).trackName, 'Africa');
  assert.equal(kies([r('X', 'Africa')], { artiest: 'Toto', titel: 'Africa' }), null);
});

test('de quizmaster kan altijd terug naar de rondes en daarna verder waar hij was', () => {
  // Per fase: hoe je er komt, en waar je na "verder" weer begint.
  const naar = {
    ronde: [['v-sport'], () => {}, 'ronde'],
    aftel: [['v-muziek'], k => spel.volgende(k, 0), 'aftel'],
    open: [['v-sport'], k => spel.volgende(k, 0), 'open'],
    lied: [['v-muziek'], k => { spel.volgende(k, 0); spel.volgende(k, 0); }, 'aftel'],
    beurt: [['v-sport'], k => { spel.volgende(k, 0); spel.druk(k, 2, 0); }, 'beurt'],
    tijdom: [['v-sport'], k => { spel.volgende(k, 0); spel.druk(k, 2, 0); spel.tijdVoorbij(k, 20000); }, 'beurt'],
    antwoord: [['v-sport'], k => { spel.volgende(k, 0); spel.toonAntwoord(k); }, 'antwoord'],
    opdracht: [['v-hints'], k => spel.volgende(k, 0), 'opdracht'],
    doen: [['v-hints'], k => { spel.volgende(k, 0); spel.volgende(k, 0); }, 'opdracht'],
    oordeel: [['a-groep'], k => { spel.volgende(k, 0); spel.volgende(k, 0); spel.klaar(k); }, 'oordeel'],
  };
  for (const [naam, [rondes, doe, straks]] of Object.entries(naar)) {
    const k = spel.nieuweKamer('BCDF', 'c', 't');
    spel.teamErbij(k, 'A', 'a'); spel.teamErbij(k, 'B', 'b');
    spel.start(k, [...rondes, 'v-eten', 'v-voetbal']); spel.punt(k, 1, 1); doe(k);
    const { i, geweest } = k, vraag = spel.huidigeVraag(k)?.id;
    spel.naarLobby(k); spel.naarLobby(k); // twee keer tikken mag niets kapotmaken
    assert.deepEqual([k.fase, k.eind, k.speelt, k.teams[0].punten], ['lobby', null, false, 1], naam);
    assert.deepEqual(spel.zicht(k, 'meester', 0).pauze.straks, ['v-eten', 'v-voetbal'], naam);
    spel.verder(k, 50000);
    assert.deepEqual([k.fase, k.i, spel.huidigeVraag(k)?.id, k.geweest, k.pauze], [straks, i, vraag, geweest, null], naam);
    if (straks === 'beurt') assert.deepEqual([k.beurt, k.eind], [2, 70000]); // weer 20 seconden
    for (let n = 0; n < 400 && k.fase !== 'einde'; n++) { if (k.fase === 'open') spel.toonAntwoord(k); else if (k.beurt) { if (k.fase === 'opdracht') spel.volgende(k, 0); spel.fout(k, 0); } else spel.volgende(k, 0); }
    assert.equal(k.fase, 'einde', naam);
  }
});

test('andere rondes kiezen halverwege: de punten en het slot blijven, de pauze vervalt', () => {
  const k = klaar(2, 'v-sport');
  spel.druk(k, 1, 0); spel.goed(k); spel.naarLobby(k);
  assert.ok(!spel.start(k, ['v-sport'], true)); // al gespeeld
  assert.ok(spel.start(k, ['v-eten'], true));
  assert.deepEqual([k.fase, k.pauze, k.teams[0].punten, k.gespeeld], ['ronde', null, 1, ['v-sport', 'v-eten']]);
  while (k.fase !== 'einde') { spel.volgende(k); if (k.fase === 'open') spel.toonAntwoord(k); }
  spel.naarLobby(k);
  assert.equal(k.pauze, null); // na het einde valt er niets te hervatten
});

test('een team dat tijdens de pauze vertrekt, houdt het spel niet tegen', () => {
  const k = klaar(3, 'v-sport');
  spel.druk(k, 2, 0); spel.naarLobby(k); spel.teamWeg(k, 2, 0); spel.verder(k, 0);
  assert.deepEqual([k.fase, k.beurt], ['open', null]);
  const h = doe(3, 'v-hints');
  spel.naarLobby(h); spel.teamWeg(h, 1, 0); spel.verder(h, 0);
  assert.deepEqual([h.fase, h.beurt], ['opdracht', 2]);
});

test('begin van de liedjes: een bestaand fragment en een stuk van minstens 7 seconden', () => {
  const liedjes = new Set(RONDES.filter(r => r.doel === 'v').flatMap(r => r.vragen).filter(v => v.muziek).map(v => `${v.muziek.artiest}|${v.muziek.titel}`));
  for (const [naam, b] of Object.entries(BEGIN)) {
    assert.ok(liedjes.has(naam) && FRAGMENTEN[naam], naam);
    assert.ok(b.van >= 0 && b.tot - b.van >= 7 && b.tot <= 29.7 && (b.refrein ?? 0) < 27, naam);
    if (b.url) assert.match(b.url, /^https:\/\/audio-ssl\.itunes\.apple\.com\/.+\.m4a$/, naam);
  }
});
