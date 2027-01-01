import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as spel from '../lib/spel.mjs';
import { RONDES, rondeLijst, rondNieuwjaar, vraagVan } from '../lib/vragen.mjs';
import { kies } from '../public/kies.js';
import { maakPuzzel, OP_LEEFTIJD, REBUSSEN, SOORTEN } from '../lib/puzzels.mjs';
import { EIGEN, trapVan } from '../lib/eigen.mjs';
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
  while (k.fase !== 'einde' && n < 1500) {
    if (k.fase === 'open') { spel.druk(k, 1, 0); spel.goed(k, 2); }
    if (k.fase === 'kies') { const v = spel.huidigeVraag(k); spel.kies(k, 1, v.schat ?? v.goed, true, 0); }
    if (k.fase === 'doen') { if (k.beurt) spel.goed(k); else spel.klaar(k); }
    if (k.fase === 'oordeel') spel.kroon(k, 1);
    if (k.fase === 'rad' && k.eind != null) spel.tijdVoorbij(k, k.eind);
    if (k.fase === 'rad') spel.kiesDeel(k, 'teken', 0);
    if (k.fase === 'bom') knal(k);
    stelIn(k);
    spel.volgende(k); n++;
  }
  assert.equal(k.fase, 'einde');
  // Titel én artiest is 2 punten, Wie ben ik bij de eerste aanwijzing 5, schatten 2, Hints is bij één team vier beurten, Teken het! drie,
  // en drie groepsopdrachten van 5 punten.
  // Het rad telt apart: gewoon 1 punt, Wie ben ik 5, en alles met Dubbel twee keer.
  const rad = k.stapel.filter(x => x.rad).reduce((a, x) => a + (x.worpen.includes('bom') ? (x.rad === 'v-rad' ? -1 : 0) : (x.worpen.includes('wie') ? 5 : 1) * (x.dubbel ? 2 : 1)), 0);
  const gewoon = RONDES.filter(r => !r.doe && !r.bron && r.soort !== 'eigen').flatMap(r => r.vragen).reduce((a, x) => a + (x.tips ? 5 : x.schat != null ? 2 : x.max ?? 1), 0);
  assert.equal(k.teams[0].punten, gewoon + 4 + 4 + 3 + 3 + 15 + 6 + rad - 4); // zes eigen vragen, en vier bommen kosten bij volwassenen elk een punt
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

// Bij Hints kiest het team eerst een niveau, bij Teken het! de quizmaster een woord.
function stelIn(k, zwaar = false) {
  if (k.fase !== 'opdracht' || spel.zicht(k, 'tv', 0).vraag.gekozen) return;
  if (['teken', 'bom'].includes(spel.huidigeVraag(k).doe)) spel.kiesWoord(k, { woord: 'Kat' }); else spel.kiesNiveau(k, zwaar);
}

function doe(n, ronde) {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  for (let i = 1; i <= n; i++) spel.teamErbij(k, `Team ${i}`, `s${i}`);
  spel.start(k, [ronde]); spel.volgende(k);
  assert.equal(k.fase, 'opdracht');
  return k;
}

test('Hints: het team kiest gewoon (1 punt) of moeilijk (3 punten), niet geraden is 1 punt eraf', () => {
  const k = doe(2, 'v-hints'), ziet = rol => JSON.stringify(spel.zicht(k, rol, 0)), stand = () => k.teams.map(t => t.punten);
  assert.deepEqual([k.beurt, k.eind, spel.huidigeVraag(k).antwoord], [1, null, '']);
  spel.volgende(k, 0); assert.equal(k.fase, 'opdracht'); // zonder keuze begint de tijd niet
  assert.ok(!spel.kiesNiveau(k, true, 2) && !spel.kiesNiveau(k, 'ja', 1)); // alleen het team dat aan de beurt is
  assert.ok(spel.kiesNiveau(k, false, 1) && !spel.kiesNiveau(k, true, 1)); // het team kan niet meer wisselen, de quizmaster wel
  assert.match(ziet('meester'), /Een barbecue aansteken/);
  for (const rol of ['tv', 'team']) assert.doesNotMatch(ziet(rol), /Een barbecue aansteken/);
  assert.ok(spel.kiesNiveau(k, true)); assert.ok(vraagVan(k.stapel[k.i].vraag).zwaar); assert.equal(k.gedaan.length, 1);
  assert.ok(spel.kiesNiveau(k, false)); assert.match(ziet('meester'), /Een barbecue aansteken/);
  spel.volgende(k, 1000);
  assert.deepEqual([k.fase, k.beurt, k.eind, k.speelt], ['doen', 1, 31000, true]);
  assert.ok(!spel.druk(k, 2, 2000)); assert.doesNotMatch(ziet('tv'), /Een barbecue aansteken/);
  spel.goed(k); assert.deepEqual([k.fase, k.goedTeam, k.winst, stand()], ['antwoord', 1, 1, [1, 0]]);
  spel.volgende(k); assert.deepEqual([k.fase, k.beurt], ['opdracht', 2]);
  spel.kiesNiveau(k, true, 2); spel.volgende(k, 0); spel.goed(k); assert.deepEqual([k.winst, stand()], [3, [1, 3]]);
  // De tijd om is ook niet geraden. Geen kans voor de tegenpartij, en nooit onder nul.
  spel.volgende(k); spel.kiesNiveau(k, true, 1); spel.volgende(k, 0); spel.tijdVoorbij(k, 30000); assert.deepEqual([k.fase, k.beurt], ['tijdom', 1]);
  spel.tijdVoorbij(k, 32500); assert.deepEqual([k.fase, k.goedTeam, k.gestraft, stand()], ['antwoord', null, [1], [0, 3]]);
  spel.volgende(k); spel.kiesNiveau(k, false, 2); spel.volgende(k, 0); assert.ok(spel.zicht(k, 'meester', 0).kostPunt); spel.fout(k, 0); assert.deepEqual(stand(), [0, 2]);
  spel.volgende(k); spel.kiesNiveau(k, false, 1); spel.volgende(k, 0); spel.fout(k, 0); assert.deepEqual([k.gestraft, stand()], [[], [0, 2]]);
  let beurten = 5; while (k.fase !== 'einde') { spel.volgende(k); if (k.fase === 'opdracht') beurten++; stelIn(k); if (k.fase === 'doen') spel.goed(k); }
  assert.equal(beurten, 8);
});

test('Hints: zes teams krijgen elk twee beurten, en een ander woord blijft even moeilijk', () => {
  const k = doe(6, 'v-hints');
  assert.equal(k.stapel.filter(x => x.vraag).length, 12);
  for (const zwaar of [false, true]) {
    spel.kiesNiveau(k, zwaar);
    const eerste = k.stapel[k.i].vraag; spel.wissel(k);
    assert.notEqual(k.stapel[k.i].vraag, eerste); assert.equal(!!vraagVan(k.stapel[k.i].vraag).zwaar, zwaar);
    spel.volgende(k, 0); spel.goed(k); spel.volgende(k);
  }
  assert.equal(k.teams[0].punten + k.teams[1].punten, 4);
});

test('Hints: een spel dat al liep voor de keuze er was, speelt gewoon door', () => {
  const k = doe(2, 'v-hints');
  for (const x of k.stapel) if (x.vraag) { delete x.niveau; x.vraag = 'v-hints-0'; } // zo stond het in de oude stapel
  k.teams[0].punten = 2; spel.herstel(k);
  assert.ok(!spel.kiesNiveau(k, true)); spel.volgende(k, 0); assert.equal(k.fase, 'doen');
  spel.fout(k, 0); assert.deepEqual([k.fase, k.teams[0].punten], ['antwoord', 2]);
});

test('Hints: een vertrokken team wordt overgeslagen', () => {
  const k = doe(3, 'v-hints');
  spel.teamWeg(k, 2, 0); stelIn(k); spel.volgende(k, 0); spel.fout(k, 0); spel.volgende(k);
  assert.equal(k.beurt, 3);
  spel.teamWeg(k, 3, 0); assert.deepEqual([k.fase, k.beurt], ['opdracht', 1]); // ook als het nog moest kiezen
});

test('een ronde die uit staat is niet te kiezen en verdwijnt uit een teruggezet spel', () => {
  assert.ok(!rondeLijst().some(r => r.id === 'a-groep') && rondeLijst().some(r => r.id === 'v-hints'));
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
    while (k.fase !== 'einde') { stelIn(k, k.i % 2 === 0); if (k.fase === 'opdracht') gezien.add(k.stapel[k.i].vraag); spel.volgende(k, 0); if (k.fase === 'doen') spel.fout(k, 0); }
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
    gekozen: [['v-hints'], k => { spel.volgende(k, 0); stelIn(k, true); }, 'opdracht'],
    doen: [['v-hints'], k => { spel.volgende(k, 0); stelIn(k); spel.volgende(k, 0); }, 'opdracht'],
    teken: [['k-teken'], k => { spel.volgende(k, 0); stelIn(k); spel.volgende(k, 0); }, 'opdracht'],
    wie: [['v-wie'], k => spel.volgende(k, 0), 'open'],
    kies: [['v-allen'], k => spel.volgende(k, 0), 'kies'],
    dicht: [['v-allen'], k => { spel.volgende(k, 0); spel.kies(k, 1, 2, true, 0); spel.klaar(k); }, 'dicht'],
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
    if (straks === 'beurt') assert.deepEqual([k.beurt, k.eind], [2, 65000]); // weer 15 seconden
    for (let n = 0; n < 400 && k.fase !== 'einde'; n++) { if (k.fase === 'open') spel.toonAntwoord(k); else if (k.beurt) { stelIn(k); if (k.fase === 'opdracht') spel.volgende(k, 0); spel.fout(k, 0); } else spel.volgende(k, 0); }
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

function spelen(ronde, n = 2, punten = 3) {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  for (let i = 1; i <= n; i++) spel.teamErbij(k, `Team ${i}`, `s${i}`);
  spel.start(k, [ronde]); k.teams.forEach(t => { t.punten = punten; });
  spel.volgende(k, 0);
  return k;
}
const stand = k => k.teams.map(t => t.punten);

test('volwassenen: 15 of 20 seconden naar keuze, kinderen altijd 20', () => {
  for (const [ronde, tijd, eind] of [['v-sport', 15, 15000], ['v-sport', 20, 20000], ['k-dieren', 15, 20000]]) {
    const k = spelen(ronde); k.tijd = tijd; spel.druk(k, 1, 0);
    assert.deepEqual([k.eind, spel.zicht(k, 'tv', 0).duur], [eind, eind], ronde);
  }
});

test('puntaftrek: alleen wie zelf drukte, ook zonder antwoord, en nooit onder nul', () => {
  const k = spelen('v-sport');
  spel.druk(k, 1, 0); assert.ok(spel.zicht(k, 'meester', 0).kostPunt);
  spel.fout(k, 1); // team 1 drukte zelf: punt eraf. Team 2 krijgt de beurt vanzelf
  assert.deepEqual([stand(k), k.gestraft, k.beurt, spel.zicht(k, 'meester', 0).kostPunt], [[2, 3], [1], 2, false]);
  spel.fout(k, 2); assert.deepEqual([stand(k), k.fase], [[2, 3], 'antwoord']);
  spel.volgende(k, 0); assert.deepEqual(k.gestraft, []);
  spel.druk(k, 2, 0); spel.tijdVoorbij(k, 15000); spel.tijdVoorbij(k, 17500); // niets gezegd
  assert.deepEqual(stand(k), [2, 2]);
  const nul = spelen('v-sport', 2, 0); spel.druk(nul, 1, 0); spel.fout(nul, 1);
  assert.deepEqual([stand(nul), nul.gestraft], [[0, 0], []]);
});

test('puntaftrek: niet bij kinderen, niet bij Teken het!, niet als het uit staat', () => {
  const kind = spelen('k-dieren'); spel.druk(kind, 1, 0); spel.fout(kind, 1); assert.deepEqual(stand(kind), [3, 3]);
  for (const ronde of ['v-teken', 'k-teken', 'k-hints']) { const k = spelen(ronde); stelIn(k); spel.volgende(k, 0); spel.fout(k, 1); assert.deepEqual([k.fase, stand(k)], ['antwoord', [3, 3]], ronde); }
  const hints = spelen('v-hints'); hints.aftrek = false; spel.kiesNiveau(hints, true); spel.volgende(hints, 0); spel.fout(hints, 1); assert.deepEqual(stand(hints), [3, 3]);
  const uit = spelen('v-sport'); uit.aftrek = false; spel.druk(uit, 1, 0); spel.fout(uit, 1); assert.deepEqual(stand(uit), [3, 3]);
  const weg = spelen('v-sport'); spel.druk(weg, 1, 0); spel.teamWeg(weg, 1, 1); assert.deepEqual(stand(weg), [3]);
});

test('Wie ben ik: elke 6 seconden een aanwijzing, steeds een punt minder, na 30 seconden klaar', () => {
  const k = spelen('v-wie');
  assert.deepEqual([k.fase, k.tips, k.eind, spel.wekker(k)], ['open', 1, 30000, 6000]);
  for (let n = 2; n <= 5; n++) { assert.ok(!spel.tijdVoorbij(k, (n - 1) * 6000 - 1)); assert.ok(spel.tijdVoorbij(k, (n - 1) * 6000)); assert.deepEqual([k.fase, k.tips, spel.waarde(k)], ['open', n, 6 - n]); }
  assert.equal(spel.wekker(k), 30000);
  spel.tijdVoorbij(k, 30000); assert.deepEqual([k.fase, k.goedTeam], ['antwoord', null]);
});

test('Wie ben ik: wie drukt zet de klok stil, na een fout loopt hij verder voor de anderen', () => {
  const k = spelen('v-wie');
  spel.tijdVoorbij(k, 6000); spel.tijdVoorbij(k, 12000); // drie aanwijzingen
  spel.druk(k, 1, 13000); assert.deepEqual([k.beurt, k.eind, k.over], [1, 28000, 17000]);
  spel.fout(k, 20000);
  assert.deepEqual([k.fase, k.beurt, k.tips, k.eind, stand(k)], ['open', null, 3, 37000, [2, 3]]); // ook het laatste team moet zelf drukken
  assert.ok(!spel.druk(k, 1, 20001)); assert.ok(spel.druk(k, 2, 20001));
  spel.goed(k); assert.deepEqual([k.winst, stand(k)], [3, [2, 6]]);
  spel.volgende(k, 50000); assert.deepEqual([k.fase, k.tips, k.eind], ['open', 1, 80000]); // de volgende begint weer vooraan
  const laat = spelen('v-wie'); for (const t of [6000, 12000, 18000, 24000]) spel.tijdVoorbij(laat, t);
  spel.druk(laat, 1, 29500); spel.fout(laat, 31000); assert.deepEqual([laat.tips, laat.eind], [5, 36000]); // nog 5 seconden voor de ander
});

test('Wie ben ik: volgende aanwijzingen en het antwoord blijven geheim', () => {
  const k = spelen('v-wie');
  for (const rol of ['tv', 'team']) { const z = spel.zicht(k, rol, 0); assert.equal(z.vraag.tips.length, 1); assert.doesNotMatch(JSON.stringify(z), /Einstein|viool/); }
  assert.match(JSON.stringify(spel.zicht(k, 'meester', 0)), /Einstein.*|viool/);
});

test('Wie ben ik op pauze: de klok gaat verder waar hij was', () => {
  const k = spelen('v-wie'); spel.tijdVoorbij(k, 6000); spel.naarLobby(k, 10000); spel.verder(k, 90000);
  assert.deepEqual([k.fase, k.tips, k.eind], ['open', 2, 110000]);
});

test('Iedereen antwoordt: elk team kiest zelf, elk goed antwoord is een punt', () => {
  const k = spelen('v-allen', 3), goed = spel.huidigeVraag(k).goed, mis = (goed + 1) % 4;
  assert.deepEqual([k.fase, k.eind], ['kies', 20000]);
  assert.ok(!spel.druk(k, 1, 0));
  for (const raar of [-1, 4, 1.5, '1', null, NaN]) assert.ok(!spel.kies(k, 1, raar, true, 0));
  assert.ok(spel.kies(k, 1, mis, true, 1000)); assert.ok(!spel.kies(k, 1, mis, true, 1001)); assert.ok(spel.kies(k, 1, goed, true, 2000)); // je mag nog wisselen
  spel.kies(k, 2, mis, true, 3000); assert.equal(k.eind, 20000);
  const tv = spel.zicht(k, 'tv', 3000); assert.deepEqual([tv.klaar, tv.keuzes, tv.vraag.goed], [[1, 2], {}, undefined]);
  spel.kies(k, 3, goed, true, 4000); assert.equal(k.eind, 7000); // iedereen klaar, nog 3 seconden
  spel.tijdVoorbij(k, 7000); assert.deepEqual([k.fase, k.eind, stand(k)], ['dicht', null, [3, 3, 3]]);
  assert.ok(!spel.kies(k, 2, goed, true, 7001));
  assert.deepEqual([spel.zicht(k, 'team', 0).keuzes, spel.zicht(k, 'meester', 0).keuzes], [{}, { 1: goed, 2: mis, 3: goed }]);
  spel.volgende(k); assert.deepEqual([k.fase, k.winnaars, k.winst, stand(k)], ['antwoord', [1, 3], 1, [4, 3, 4]]); // fout kost niets
});

test('Iedereen antwoordt: een team zonder telefoon houdt de klok niet op', () => {
  const k = spelen('v-allen', 3);
  spel.kies(k, 1, 0, true, 1000, id => id !== 3); spel.kies(k, 2, 0, true, 2000, id => id !== 3);
  assert.equal(k.eind, 5000);
});

test('Schatten: wie er het dichtst bij zit krijgt 2 punten, bij gelijk allebei', () => {
  const k = spelen('v-schat', 4); // 465 treden
  assert.equal(k.eind, 30000);
  spel.kies(k, 1, 4, false, 1000); spel.kies(k, 1, 400, false, 1200); spel.kies(k, 2, 460, true, 2000); spel.kies(k, 3, 470, true, 2000); // team 4 doet niets
  assert.deepEqual(spel.zicht(k, 'tv', 0).klaar, [2, 3]);
  spel.tijdVoorbij(k, 30000); spel.volgende(k);
  assert.deepEqual([k.winnaars, k.winst, stand(k)], [[2, 3], 2, [3, 5, 5, 3]]);
  spel.volgende(k, 0); spel.klaar(k); spel.volgende(k); // niemand antwoordt
  assert.deepEqual([k.fase, k.winnaars], ['antwoord', []]);
});

test('Hints voor kinderen: alleen gewone woorden', () => {
  const k = spelen('k-hints', 3);
  assert.deepEqual([k.fase, k.stapel.length], ['opdracht', 13]);
});

test('Oud & nieuw staat alleen rond de jaarwisseling in de lijst', () => {
  const er = d => rondeLijst(new Date(d)).filter(r => r.id.includes('oudnieuw')).length;
  assert.deepEqual(['2027-07-01T12:00Z', '2027-12-25T22:59Z', '2027-12-25T23:00Z', '2027-12-31T22:59Z', '2027-12-31T23:00Z'].map(er), [0, 0, 2, 2, 0]);
  assert.ok(!rondNieuwjaar(new Date('2027-05-05T12:00Z')));
  for (const r of rondeLijst(new Date('2027-07-01T12:00Z'))) for (const v of RONDES.find(x => x.id === r.id).vragen) assert.doesNotMatch(JSON.stringify(v), /oudejaar|nieuwjaar|oliebol|vuurwerk/i, v.id);
});

test('elke vraag is compleet', () => {
  for (const r of RONDES) for (const v of r.vragen) {
    assert.ok(v.tekst && v.antwoord, v.id);
    if (r.soort === 'wie') assert.equal(v.tips.length, 5, v.id);
    if (r.soort === 'allen') assert.ok(v.schat != null || v.opties[v.goed], v.id);
    if (v.opties && v.goed == null) assert.ok(v.opties.includes(v.antwoord.slice(3)), v.id);
  }
});

test('kinderrondes: een leeftijd erbij, en twee rondes waarvoor je niet hoeft te lezen', () => {
  for (const r of RONDES.filter(r => r.doel === 'k' && !r.bron)) assert.ok([4, 5, 7, 8].includes(r.vanaf), r.id);
  assert.ok(rondeLijst().filter(r => r.doel === 'v').every(r => r.vanaf === undefined));
  const plaat = RONDES.find(r => r.id === 'k-plaatjes').vragen, kijk = RONDES.find(r => r.id === 'k-kijk').vragen;
  for (const v of plaat) {
    assert.ok(v.opties.length === 4 && v.plaatjes.length === 4 && new Set(v.plaatjes).size === 4 && v.opties.every(o => /^[A-Z]/.test(o)), v.tekst);
    assert.equal(v.antwoord, `${v.plaatjes[v.goed]} ${v.opties[v.goed]}`);
  }
  assert.ok(new Set(plaat.map(v => v.goed)).size === 4 && kijk.every(v => v.emoji));
  const k = spelen('k-plaatjes'); assert.equal(k.fase, 'kies');
  assert.equal(spel.zicht(k, 'team', 0).vraag.plaatjes.length, 4); assert.ok(!('antwoord' in spel.zicht(k, 'team', 0).vraag));
});

test('Teken het!: de quizmaster kiest uit minstens 25 woorden of typt zelf iets', () => {
  for (const id of ['v-teken', 'k-teken']) {
    const w = RONDES.find(r => r.id === id).vragen.map(v => v.antwoord);
    assert.ok(w.length >= 25 && new Set(w).size === w.length && w.every(x => x.length <= spel.MAX_WOORD), id);
  }
  const k = doe(2, 'v-teken'), woord = rol => JSON.stringify(spel.zicht(k, rol, 0));
  assert.equal(k.beurt, 1); assert.equal(spel.woorden(k).length, 45);
  spel.volgende(k, 0); assert.equal(k.fase, 'opdracht'); // zonder woord start de tijd niet
  assert.ok(!spel.kiesWoord(k, { woord: '   ' }) && !spel.kiesWoord(k, { id: 'k-teken-0' }) && !spel.kiesWoord(k, {}));
  assert.ok(spel.kiesWoord(k, { id: 'v-teken-3' }));
  assert.match(woord('meester'), /Piramide/); for (const rol of ['tv', 'team']) assert.doesNotMatch(woord(rol), /Piramide/);
  assert.ok(spel.woorden(k)[3].al); spel.wissel(k); assert.ok(!spel.woorden(k)[3].al && !spel.zicht(k, 'tv', 0).vraag.gekozen);
  assert.ok(spel.kiesWoord(k, { woord: '  Tante   in de sloot ' }));
  spel.volgende(k, 1000); assert.deepEqual([k.fase, k.eind, spel.huidigeVraag(k).antwoord], ['doen', 26000, 'Tante in de sloot']);
  assert.ok(!spel.kiesWoord(k, { woord: 'Te laat' }) && !spel.druk(k, 2, 2000));
  spel.goed(k); assert.deepEqual(k.teams.map(t => t.punten), [1, 0]); assert.match(woord('tv'), /Tante in de sloot/);
  spel.volgende(k); assert.deepEqual([k.fase, k.beurt, spel.huidigeVraag(k).antwoord], ['opdracht', 2, '']);
  // Even naar de rondes en terug: het gekozen woord blijft staan. En een team dat weggaat, houdt niemand op.
  spel.kiesWoord(k, { id: 'v-teken-0' }); spel.volgende(k, 0); spel.naarLobby(k, 0); spel.verder(k, 0);
  assert.deepEqual([k.fase, spel.huidigeVraag(k).antwoord], ['opdracht', 'Vuurtoren']);
  spel.wissel(k); spel.teamWeg(k, 2, 0); assert.deepEqual([k.fase, k.beurt], ['opdracht', 1]);
});

test('Teken het! voor kinderen: de quizmaster kiest 25 of 35 seconden', () => {
  const k = doe(2, 'k-teken'), sec = () => spel.zicht(k, 'tv', 0).vraag.sec;
  assert.deepEqual([spel.zicht(k, 'meester', 0).vraag.tijden, sec()], [[25, 35], 25]);
  assert.ok(!spel.kiesTijd(k, 60) && !spel.kiesTijd(k, '35') && spel.kiesTijd(k, 35)); assert.equal(sec(), 35);
  stelIn(k); spel.volgende(k, 1000); assert.deepEqual([k.fase, k.eind], ['doen', 36000]); assert.ok(!spel.kiesTijd(k, 25)); // tijdens het tekenen ligt het vast
  spel.goed(k); spel.volgende(k); assert.equal(sec(), 35); // de volgende beurt houdt de keuze
  spel.kiesTijd(k, 25); stelIn(k); spel.volgende(k, 0); assert.equal(k.eind, 25000);
  const v = doe(2, 'v-teken'); v.tekenSec = 35; assert.ok(!spel.kiesTijd(v, 35)); assert.deepEqual([spel.zicht(v, 'tv', 0).vraag.sec, spel.zicht(v, 'meester', 0).vraag.tijden], [25, null]);
});

// Het Grote Rad. reeks: een vaste rij in plaats van toeval, zodat elke uitkomst na te rekenen is.
const reeks = zaad => () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
function rad(n, ronde = 'v-rad', kans = reeks(7), delen) {
  const k = spel.nieuweKamer('BCDF', 'c', 't');
  if (delen) k.radDelen = delen;
  for (let i = 1; i <= n; i++) spel.teamErbij(k, `Team ${i}`, `s${i}`);
  assert.ok(spel.start(k, [ronde], false, kans)); spel.volgende(k);
  return k;
}
const beurt = (k, ...worpen) => { k.stapel[k.i] = { ...k.stapel[k.i], worpen }; };
const landen = k => { assert.ok(k.eind != null); spel.tijdVoorbij(k, k.eind); assert.equal(k.eind, null); };

test('het rad: elk team even vaak, één keer Dubbel, en Dubbel nooit bij Wie ben ik', () => {
  for (const ronde of ['v-rad', 'k-rad']) for (const delen of [['hints', 'teken', 'wie', 'bom'], ['hints', 'teken', 'wie'], ['hints', 'wie'], ['teken', 'bom'], ['hints', 'teken'], ['wie', 'bom']]) for (let n = 1; n <= 6; n++) for (let z = 1; z < 30; z++) {
    const k = rad(n, ronde, reeks(z), delen), per = k.stapel.filter(x => x.rad), keer = [0, 4, 4, 3, 2, 2, 2][n];
    assert.equal(per.length, n * keer);
    per.forEach((x, i) => assert.equal(x.team, i % n + 1)); // om de beurt
    for (let t = 1; t <= n; t++) {
      const w = per.filter(x => x.team === t).map(x => x.worpen.join('+'));
      if (w.some(x => /hints|teken/.test(x))) assert.equal(w.filter(x => x.startsWith('dubbel')).length, 1); else assert.equal(w.filter(x => x.startsWith('dubbel')).length, 0);
      assert.ok(!w.some(x => /^dubbel.(wie|bom|kies)/.test(x)));
      assert.equal(w.filter(x => x === 'kies').length, keer > 2 ? 1 : 0);
      assert.ok(w.every(x => x === 'kies' || delen.includes(x.split('+').pop())));
    }
  }
});

test('het rad stopt altijd op het vak dat bedoeld is, en nooit op de rand', () => {
  const k = rad(2), kans = reeks(3);
  for (const delen of [['hints', 'teken', 'wie', 'bom'], ['hints', 'teken', 'wie'], ['hints', 'wie']]) for (const wat of [...delen, 'dubbel', 'kies']) for (let z = 0; z < 60; z++) {
    k.stapel[k.i] = { rad: 'v-rad', team: 1, delen, worpen: [wat], n: 0 }; k.eind = null;
    assert.ok(spel.draai(k, 0, 1, kans));
    const it = k.stapel[k.i], vakken = spel.radVakken(delen), stap = 360 / vakken.length, onder = ((-it.hoek % 360) + 360) % 360 / stap;
    assert.equal(vakken[Math.round(onder) % vakken.length], wat);
    assert.ok(Math.abs(onder - Math.round(onder)) <= .43, `${onder}`);
    assert.ok(it.hoek - it.van >= 360 * 7 && it.hoek - it.van < 360 * 8);
  }
});

test('alleen het team dat aan de beurt is draait, en niet twee keer', () => {
  const k = rad(2); beurt(k, 'hints');
  assert.equal(k.fase, 'rad'); assert.equal(k.beurt, 1);
  assert.equal(spel.draai(k, 100, 2), false); assert.ok(spel.draai(k, 100, 1)); assert.equal(k.eind, 100 + spel.DRAAI_MS);
  assert.equal(spel.draai(k, 200, 1), false); spel.volgende(k, 300); assert.equal(k.fase, 'rad'); // tijdens het draaien gebeurt er niets
  assert.equal(spel.zicht(k, 'tv', 0).rad.staat, 'draait'); landen(k); assert.equal(spel.zicht(k, 'tv', 0).rad.staat, 'hints');
  assert.equal(spel.draai(k, 9000, 1), false); spel.volgende(k, 9000);
  assert.equal(k.fase, 'opdracht'); assert.equal(k.beurt, 1); assert.equal(spel.zicht(k, 'tv', 0).vraag.doe, 'hints'); assert.equal(spel.zicht(k, 'tv', 0).vraag.gekozen, false);
});

test('niemand kan vooraf zien wat eruit komt', () => {
  const k = rad(2); beurt(k, 'dubbel', 'teken');
  for (const rol of ['tv', 'meester', 'team']) assert.ok(!JSON.stringify(spel.zicht(k, rol, 0)).includes('worpen'));
  spel.draai(k, 0, 1); const z = spel.zicht(k, 'team', 0).rad; assert.equal(z.staat, 'draait'); assert.equal(z.dubbel, false);
});

test('Dubbel: nog een keer draaien, en dan telt de opdracht twee keer', () => {
  const k = rad(2); beurt(k, 'dubbel', 'hints');
  spel.draai(k, 0, 1); landen(k); assert.equal(spel.zicht(k, 'tv', 0).rad.staat, 'dubbel');
  const van = k.radhoek; assert.ok(spel.draai(k, 9000, 1)); assert.equal(k.stapel[k.i].van, van); landen(k); assert.ok(spel.zicht(k, 'tv', 0).rad.dubbel);
  spel.volgende(k, 20000); assert.ok(spel.zicht(k, 'tv', 0).dubbel); spel.kiesNiveau(k, true, 1); spel.volgende(k, 20000); spel.goed(k); assert.equal(k.teams[0].punten, 6);
  spel.volgende(k); assert.equal(k.beurt, 2); assert.equal(spel.zicht(k, 'tv', 0).dubbel, false);
  beurt(k, 'dubbel', 'teken'); spel.draai(k, 0, 2); landen(k); spel.draai(k, 0, 2); landen(k); spel.volgende(k); spel.kiesWoord(k, { woord: 'Kat' }); spel.volgende(k); spel.goed(k); assert.equal(k.teams[1].punten, 2);
});

test('Kies zelf: alleen het eigen team of de quizmaster, en alleen wat op het rad staat', () => {
  const k = rad(2, 'v-rad', reeks(7), ['hints', 'wie']); beurt(k, 'kies');
  assert.equal(spel.kiesDeel(k, 'hints', 0, 1), false); // eerst draaien
  spel.draai(k, 0, 1); assert.equal(spel.kiesDeel(k, 'hints', 0, 1), false); landen(k);
  spel.volgende(k); assert.equal(k.fase, 'rad'); // verder kan pas na het kiezen
  assert.equal(spel.kiesDeel(k, 'hints', 0, 2), false); assert.equal(spel.kiesDeel(k, 'teken', 0, 1), false); assert.ok(spel.kiesDeel(k, 'hints', 0, 1)); assert.equal(k.fase, 'opdracht');
});

test('Wie ben ik op het rad: voor alle teams, en steeds een andere', () => {
  for (const ronde of ['v-rad', 'k-rad']) {
    const k = rad(4, ronde), gezien = new Set(); let n = 0;
    while (k.fase !== 'einde') {
      beurt(k, 'wie'); spel.draai(k, 0, k.beurt); landen(k); spel.volgende(k, 0); n++;
      assert.equal(k.fase, 'open'); assert.equal(k.beurt, null); gezien.add(spel.huidigeVraag(k).id);
      assert.ok(spel.druk(k, 3, 0)); spel.goed(k); spel.volgende(k);
    }
    assert.equal(gezien.size, n); assert.equal(n, 8); assert.equal(k.teams[2].punten, 40);
    assert.ok(!k.gespeeld.includes(ronde)); // het rad mag je vaker spelen
  }
});

test('vertrekt het team dat draait, dan is het volgende team aan de beurt', () => {
  const k = rad(3); beurt(k, 'hints'); spel.draai(k, 0, 1); spel.teamWeg(k, 1, 0);
  assert.equal(k.fase, 'rad'); assert.equal(k.beurt, 2); assert.equal(k.eind, null); assert.ok(spel.draai(k, 0, 2));
  spel.teamWeg(k, 3, 0); assert.equal(k.fase, 'rad'); assert.equal(k.beurt, 2);
});

test('terug naar de rondes tijdens het draaien, en daarna weer verder', () => {
  const k = rad(2); beurt(k, 'teken'); spel.draai(k, 0, 1); spel.naarLobby(k, 100); assert.equal(k.fase, 'lobby');
  assert.equal(spel.zicht(k, 'meester', 0).pauze.doe, 'rad');
  spel.verder(k, 200); assert.equal(k.fase, 'rad'); assert.equal(k.eind, null); assert.equal(spel.zicht(k, 'tv', 0).rad.staat, 'teken'); spel.volgende(k); assert.equal(k.fase, 'opdracht');
});

test('de vragen achter het rad staan niet in de lijst en zijn nergens dubbel', () => {
  assert.ok(rondeLijst().some(r => r.id === 'v-rad' && r.rad) && !rondeLijst().some(r => r.id.includes('radwie')));
  const k = spel.nieuweKamer('BCDF', 'c', 't'); spel.teamErbij(k, 'A', 'a'); assert.ok(!spel.start(k, ['v-radwie']));
  const namen = RONDES.filter(r => r.soort === 'wie').flatMap(r => r.vragen.map(v => v.antwoord)); assert.equal(new Set(namen).size, namen.length);
  for (const v of RONDES.filter(r => r.bron).flatMap(r => r.vragen)) { assert.equal(v.tips.length, 5); assert.ok(v.tips.every(t => !t.toLowerCase().includes(v.antwoord.split(' ').pop().toLowerCase())), v.antwoord); }
});

// De tikkende bom.
function bom(n, ronde = 'v-bom') {
  const k = doe(n, ronde);
  assert.equal(k.fase, 'opdracht'); assert.ok(spel.kiesWoord(k, { id: `${ronde}-0` })); spel.volgende(k, 1000);
  assert.equal(k.fase, 'bom');
  return k;
}

// Eerst schiet het laatste stukje lont weg, dan knalt hij.
function knal(k) { assert.ok(spel.tijdVoorbij(k, k.eind)); assert.equal(k.fase, 'bom'); assert.equal(k.bom.wat, 'sis'); assert.ok(spel.tijdVoorbij(k, k.eind)); }

test('de bom sist vlak voor de knal: dan kan niemand hem nog doorgeven', () => {
  const k = bom(3); spel.bomDoor(k, 0, 3000, 1); const eind = k.eind; spel.tijdVoorbij(k, eind); assert.equal(k.fase, 'bom'); assert.equal(k.eind, eind + 650); const n = k.bom.n;
  assert.equal(spel.bomDoor(k, n, eind + 100, 2), false); assert.equal(spel.bomDoor(k, n, eind + 100), false); assert.equal(spel.bomTerug(k, 1, n, eind + 100), false); assert.equal(k.beurt, 2);
  assert.equal(spel.tijdVoorbij(k, eind + 600), false); spel.tijdVoorbij(k, eind + 650); assert.equal(k.fase, 'antwoord'); assert.equal(k.bom.bij, 2);
});

test('de bom: knalt na 20 tot 60 seconden, en geen scherm weet wanneer', () => {
  const k = doe(2, 'v-bom'); spel.kiesWoord(k, { woord: 'Dingen die stinken' });
  for (const [kans, ms] of [[0, 20_000], [.5, 40_000], [.999999, 60_000]]) { const x = structuredClone(k); spel.steekAan(x, 1000, () => kans); assert.equal(x.eind, 1000 + ms); }
  spel.volgende(k, 1000);
  for (const rol of ['tv', 'team', 'meester']) { const z = spel.zicht(k, rol, 4000); assert.equal(z.rest, null); assert.ok(!JSON.stringify(z).includes(String(k.eind))); assert.equal(z.vraag.antwoord, 'Dingen die stinken'); assert.equal(z.bom.sinds, 3000); }
});

test('de bom: het onderwerp blijft geheim tot de lont brandt, en zonder onderwerp geen lont', () => {
  const k = doe(2, 'v-bom'); spel.volgende(k, 0); assert.equal(k.fase, 'opdracht');
  spel.kiesWoord(k, { id: 'v-bom-3' }); assert.ok(!('antwoord' in spel.zicht(k, 'tv', 0).vraag) && !('antwoord' in spel.zicht(k, 'team', 0).vraag)); assert.equal(spel.zicht(k, 'meester', 0).vraag.antwoord, 'Dingen in de koelkast');
  assert.ok(spel.woorden(k).find(w => w.id === 'v-bom-3').al); spel.wissel(k); assert.ok(!spel.woorden(k).find(w => w.id === 'v-bom-3').al);
  assert.equal(spel.kiesWoord(k, { id: 'v-teken-3' }), false); // een tekenwoord hoort hier niet
});

test('de bom springt het rijtje af, alleen wie hem heeft kan hem doorgeven', () => {
  const k = bom(3); assert.equal(k.beurt, 1); assert.equal(spel.zicht(k, 'tv', 0).bom.straks, 2);
  assert.equal(spel.bomDoor(k, 0, 1300, 1), false); // een dubbele tik, te snel
  assert.equal(spel.bomDoor(k, 0, 3000, 2), false); assert.ok(spel.bomDoor(k, 0, 3000, 1)); assert.equal(k.beurt, 2);
  assert.equal(spel.bomDoor(k, 0, 5000, 2), false); // hoort bij een oude sprong
  assert.ok(spel.bomDoor(k, 1, 5000, 2)); assert.ok(spel.bomDoor(k, 2, 5001)); assert.equal(k.beurt, 1); // de quizmaster mag altijd
  spel.volgende(k, 6000); assert.equal(k.fase, 'bom');
});

test('telt niet: de bom gaat terug, ook als hij al een team verder is', () => {
  const k = bom(3); spel.bomDoor(k, 0, 3000, 1); assert.ok(spel.bomTerug(k, 1, 1, 3500)); assert.equal(k.beurt, 1); assert.equal(spel.zicht(k, 'tv', 0).bom.wat, 'terug');
  assert.equal(spel.bomTerug(k, 1, 1, 3600), false); // dubbele tik
  spel.bomDoor(k, 2, 5000, 1); spel.bomDoor(k, 3, 6000, 2); assert.equal(k.beurt, 3); assert.ok(spel.bomTerug(k, 1, 3, 6100)); assert.equal(k.beurt, 1); // de quizmaster was iets te laat
  const een = bom(1); assert.ok(spel.bomDoor(een, 0, 3000, 1)); assert.equal(een.beurt, 1); assert.ok(spel.bomTerug(een, 1, 1, 3500)); assert.equal(spel.bomTerug(een, 1, 1, 3600), false);
});

test('BOEM: bij volwassenen een punt eraf, bij kinderen een punt voor de anderen', () => {
  const k = bom(3); k.teams.forEach(t => { t.punten = 5; }); spel.bomDoor(k, 0, 3000, 1);
  assert.equal(spel.tijdVoorbij(k, k.eind - 1), false); knal(k); assert.equal(k.fase, 'antwoord');
  assert.deepEqual(k.teams.map(t => t.punten), [5, 4, 5]); assert.deepEqual(k.gestraft, [2]); assert.equal(spel.zicht(k, 'tv', 0).bom.bij, 2);
  spel.volgende(k); assert.equal(k.beurt, 2); // het volgende team begint
  const kind = bom(3, 'k-bom'); kind.teams.forEach(t => { t.punten = 5; }); knal(kind); assert.deepEqual(kind.teams.map(t => t.punten), [5, 6, 6]); assert.deepEqual(kind.winnaars, [2, 3]);
  for (const zet of [x => { x.teams[1].punten = 5; }, x => { x.teams.forEach(t => { t.punten = 5; }); x.aftrek = false; }]) { const x = bom(2); zet(x); const was = x.teams.map(t => t.punten); knal(x); assert.deepEqual(x.teams.map(t => t.punten), [was[0], was[1] + 1]); } // staat op nul, of aftrek staat uit
});

test('de bom als een team vertrekt, bij een pauze en na een herstart', () => {
  const k = bom(3); spel.teamWeg(k, 1, 4000); assert.equal(k.fase, 'bom'); assert.equal(k.beurt, 2); assert.ok(k.eind != null);
  spel.bomDoor(k, 1, 6000, 2); assert.equal(k.beurt, 3); spel.teamWeg(k, 2, 6000); assert.equal(k.bom.van, null); assert.equal(k.beurt, 3);
  spel.teamWeg(k, 3, 7000); assert.notEqual(k.fase, 'bom'); // niemand meer over
  const p = bom(2); spel.bomDoor(p, 0, 3000, 1); spel.naarLobby(p, 4000); assert.equal(spel.zicht(p, 'tv', 0).bom, null); spel.verder(p, 9000);
  assert.equal(p.fase, 'opdracht'); assert.equal(p.beurt, 1); assert.equal(p.eind, null); assert.equal(spel.huidigeVraag(p).antwoord, 'Automerken'); spel.volgende(p, 9000); assert.equal(p.fase, 'bom'); assert.equal(p.bom.n, 0);
  const h = JSON.parse(JSON.stringify(bom(2))); knal(h); assert.equal(h.fase, 'antwoord');
  const o = doe(2, 'v-bom'); spel.kiesWoord(o, { id: 'v-bom-0' }); spel.teamWeg(o, 1, 0); assert.equal(o.fase, 'opdracht'); assert.equal(o.beurt, 2);
});

test('de bom op het rad: daarna is gewoon het volgende team aan het rad', () => {
  const k = rad(2); beurt(k, 'bom'); spel.draai(k, 0, 1); landen(k); spel.volgende(k); assert.equal(k.fase, 'opdracht'); assert.equal(k.beurt, 1); assert.ok(spel.woorden(k).length >= 40);
  spel.kiesWoord(k, { id: 'v-bom-1' }); spel.volgende(k, 0); assert.equal(k.fase, 'bom'); spel.bomDoor(k, 0, 2000, 1); knal(k); assert.equal(k.fase, 'antwoord'); assert.equal(k.teams[0].punten, 1); spel.volgende(k); assert.equal(k.fase, 'rad'); assert.equal(k.beurt, 2); assert.equal(k.bom, null);
});

test('onderwerpen voor de bom: genoeg, kort genoeg en nergens dubbel', () => {
  for (const id of ['v-bom', 'k-bom']) { const l = RONDES.find(r => r.id === id).vragen.map(v => v.antwoord); assert.ok(l.length >= 40); assert.equal(new Set(l).size, l.length); assert.ok(l.every(x => x.length <= spel.MAX_WOORD), l.find(x => x.length > spel.MAX_WOORD)); }
});

test('bom met puzzels: pas met het goede antwoord springt hij door', () => {
  const k = doe(2, 'v-bom'); assert.deepEqual(spel.puzzels(k).map(x => x.id), ['som', 'rebus']); assert.ok(spel.kiesWoord(k, { soort: 'rebus' })); assert.equal(spel.kiesWoord(k, { soort: 'som2' }), false); // alleen bij kinderen
  spel.volgende(k, 0); const p = k.bom.puzzel; assert.equal(p.opties.length, 4);
  for (const rol of ['tv', 'team']) assert.ok(!('antwoord' in spel.zicht(k, rol, 0).bom.puzzel)); assert.equal(spel.zicht(k, 'meester', 0).bom.puzzel.antwoord, p.antwoord);
  assert.ok(spel.bomDoor(k, 0, 2000, 1, p.opties.find(x => x !== p.antwoord))); assert.equal(k.beurt, 1); assert.equal(k.bom.wat, 'fout'); assert.notEqual(k.bom.puzzel.vraag, p.vraag); assert.equal(spel.zicht(k, 'team', 2000).bom.vast, 3000);
  assert.equal(spel.bomDoor(k, 1, 4000, 1, k.bom.puzzel.antwoord), false); // nog op slot
  assert.ok(spel.bomDoor(k, 1, 5000, 1, k.bom.puzzel.antwoord)); assert.equal(k.beurt, 2); assert.equal(k.bom.wat, 'door'); assert.equal(spel.bomTerug(k, 1, 2, 5100), false);
  assert.ok(spel.bomDoor(k, 2, 5200)); assert.equal(k.beurt, 1); // de quizmaster mag hem altijd doorgeven
  const s = doe(2, 'v-bom'); spel.kiesWoord(s, { soort: 'som' }); spel.volgende(s, 0); const som = s.bom.puzzel; assert.equal(som.opties, null);
  assert.ok(spel.bomDoor(s, 0, 2000, 1, '1')); assert.equal(s.bom.puzzel.vraag, som.vraag); assert.ok(spel.bomDoor(s, 1, 4000, 1, som.antwoord)); assert.equal(s.beurt, 2); // een fout getypt getal: zelfde som
  spel.naarLobby(s, 5000); spel.verder(s, 6000); assert.equal(s.fase, 'opdracht'); spel.volgende(s, 6000); assert.ok(s.bom.puzzel); spel.wissel(s); assert.equal(s.fase, 'bom');
  const o = doe(2, 'k-bom'); spel.kiesWoord(o, { soort: 'som2' }); spel.kiesWoord(o, { id: 'k-bom-2' }); spel.volgende(o, 0); assert.equal(o.bom.puzzel, null); // toch een onderwerp
});

test('sommen kloppen, en de antwoorden om uit te kiezen zijn verschillend', () => {
  const reken = t => { t = t.replace('De helft van ', '0.5 × ').replace(/(\d+)% van /, (_, p) => `${p / 100} × `).replaceAll('×', '*').replaceAll('−', '-').replaceAll(':', '/'); assert.match(t, /^[\d.*+/ -]+$/); return Math.round(Function(`return ${t}`)() * 1e6) / 1e6; };
  const kans = reeks(11);
  for (const [doel, l] of Object.entries(SOORTEN)) for (const { id } of l.filter(x => x.id !== 'rebus')) for (let i = 0; i < 400; i++) {
    const p = maakPuzzel(id, doel, [], kans); assert.equal(String(reken(p.vraag)), p.antwoord, p.vraag); assert.match(p.antwoord, /^\d{1,3}$/);
    if (doel === 'k') { assert.equal(new Set(p.opties).size, 4); assert.ok(p.opties.includes(p.antwoord)); if (id === 'som') assert.ok(+p.antwoord <= 10); } else assert.equal(p.opties, null);
  }
});

test('rebussen: letters kloppen, geen dubbele, en niet twee keer dezelfde tot alles is geweest', () => {
  const woord = { '🏠': 'huis', '🐱': 'kat', '🌹': 'roos', '👃': 'neus', '🧀': 'kaas', '🐑': 'schaap', '🌙': 'maan', '🌳': 'boom', '🦶': 'voet', '👄': 'mond', '🐶': 'hond', '📖': 'boek', '🎂': 'taart', '🐍': 'slang', '🐻': 'beer', '🍐': 'peer', '🚪': 'deur', '🐟': 'vis', '🕯️': 'kaars', '🧦': 'sok', '🦁': 'leeuw', '🚲': 'fiets', '🦷': 'tand', '✋': 'hand', '🔥': 'vuur', '🐌': 'slak', '🌧️': 'regen', '🐐': 'geit', '👂': 'oor', '🥚': 'ei', '👁️': 'oog', '💪': 'arm', '🍦': 'ijs' };
  for (const [doel, l] of Object.entries(REBUSSEN)) {
    assert.ok(l.length >= 30); assert.equal(new Set(l.map(r => r[0])).size, l.length);
    for (const [v, goed, ...fout] of l) {
      assert.equal(new Set([goed, ...fout]).size, 4, v); assert.equal(fout.length, 3);
      const ruil = /^(\S+) (\S+) = (\S+)$/.exec(v); if (ruil) { assert.ok(woord[ruil[1]].startsWith(ruil[2]), v); assert.equal(ruil[3] + woord[ruil[1]].slice(ruil[2].length), goed); }
      else if (/[a-z]/.test(v)) assert.equal(v.split(' + ').map(x => woord[x] ?? x).join(''), goed.toLowerCase(), v);
    }
    const gehad = []; for (let i = 0; i < l.length; i++) gehad.push(maakPuzzel('rebus', doel, gehad).vraag); assert.equal(new Set(gehad).size, l.length); assert.ok(maakPuzzel('rebus', doel, gehad).op);
  }
});

test('elk effect in de opmaak heeft een eigen naam, anders neemt het ene het andere over', () => {
  const namen = [...readFileSync(new URL('../public/stijl.css', import.meta.url), 'utf8').matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]); assert.equal(new Set(namen).size, namen.length, namen.filter((n, i) => namen.indexOf(n) !== i).join());
});

// Twee kinderen van 8 en 5: team 1 is het oudste.
function samen(ronde, leeftijden = [8, 5], stem = true) {
  const k = spel.nieuweKamer('BCDF', 'c', 't'); k.stem = stem;
  leeftijden.forEach((l, i) => { spel.teamErbij(k, `Team ${i + 1}`, `s${i + 1}`); spel.zetLeeftijd(k, i + 1, l); });
  assert.ok(spel.start(k, [ronde])); spel.volgende(k, 1000);
  return k;
}

test('leeftijd per team: alleen geldige leeftijden, en weghalen kan ook', () => {
  const k = spel.nieuweKamer('BCDF', 'c', 't'); spel.teamErbij(k, 'A', 'a');
  for (const l of [3, 11, '5', 5.5, undefined]) spel.zetLeeftijd(k, 1, l); assert.equal(k.teams[0].leeftijd ?? null, null);
  spel.zetLeeftijd(k, 1, 5); assert.equal(spel.zicht(k, 'tv', 0).teams[0].leeftijd, 5); spel.zetLeeftijd(k, 1, null); assert.equal(k.teams[0].leeftijd, null); spel.zetLeeftijd(k, 9, 5);
});

test('zonder leeftijd verandert er niets: niet voorlezen, geen voorsprong en gewone puzzels', () => {
  const k = samen('k-dieren', [null, null]); assert.equal(k.fase, 'open'); assert.deepEqual(k.sloten, {}); assert.ok(spel.druk(k, 1, 1000)); assert.equal(spel.zicht(k, 'tv', 0).voorlees, null);
  const b = samen('k-bom', [null, null]); assert.deepEqual(spel.puzzels(b), SOORTEN.k);
});

test('voorlezen: de knoppen gaan pas open als de tv klaar is', () => {
  const k = samen('k-dieren'); assert.equal(k.fase, 'lees'); assert.equal(spel.zicht(k, 'tv', 1000).voorlees, 'tv'); assert.ok(k.eind > 1000 + 6000);
  assert.equal(spel.druk(k, 2, 1500), false); assert.equal(spel.gelezen(k, 99, false, 2000), false); assert.ok(spel.gelezen(k, k.i, false, 4000)); assert.equal(k.fase, 'open'); assert.ok(spel.druk(k, 2, 4001));
  assert.equal(spel.gelezen(k, k.i, false, 5000), false); assert.equal(k.fase, 'beurt'); // te laat telt niet
  const stil = samen('k-dieren'); assert.equal(spel.tijdVoorbij(stil, stil.eind - 1), false); assert.ok(spel.tijdVoorbij(stil, stil.eind)); assert.equal(stil.fase, 'open'); // de tv meldde niets
  const snel = samen('k-dieren'); spel.volgende(snel, 2000); assert.equal(snel.fase, 'open'); // de quizmaster wil niet wachten
});

test('voorlezen: kan de tv het niet, dan leest de quizmaster, en die opent zelf de knoppen', () => {
  for (const k of [samen('k-dieren', [8, 5], false), (() => { const x = samen('k-dieren'); assert.ok(spel.gelezen(x, x.i, true, 2000)); return x; })()]) {
    assert.equal(k.fase, 'lees'); assert.equal(k.eind, null); assert.equal(spel.zicht(k, 'meester', 0).voorlees, 'zelf'); spel.volgende(k, 9000); assert.equal(k.fase, 'open');
  }
  const oud = samen('k-dieren', [8, 5], null); assert.equal(oud.fase, 'open'); assert.ok(oud.sloten[1]); // een tv die niets over een stem meldt, kent het voorlezen niet
  const k = spel.nieuweKamer('BCDF', 'c', 't'); Object.assign(k, { stem: true, voorlezen: 'uit' }); spel.teamErbij(k, 'A', 'a'); spel.zetLeeftijd(k, 1, 5); spel.start(k, ['k-dieren']); spel.volgende(k, 0); assert.equal(k.fase, 'open');
});

test('voorlezen: bij Iedereen antwoordt begint de klok pas daarna, en volwassenen en liedjes blijven zoals ze waren', () => {
  const k = samen('k-plaatjes'); assert.equal(k.fase, 'lees'); assert.equal(spel.kies(k, 2, 1, true, 1500), false); spel.gelezen(k, k.i, false, 8000); assert.equal(k.fase, 'kies'); assert.equal(k.eind, 28000); assert.ok(spel.kies(k, 2, 1, true, 8500));
  assert.equal(samen('v-sport').fase, 'open'); assert.deepEqual(samen('v-sport').sloten, {});
  const m = samen('k-muziek'); assert.equal(m.fase, 'aftel'); assert.equal(spel.zicht(m, 'tv', 0).voorlees, null); spel.tijdVoorbij(m, m.eind); assert.equal(m.fase, 'open'); assert.ok(m.sloten[1] > 0);
  const w = samen('k-wie'); assert.equal(w.fase, 'open'); assert.equal(w.tips, 1); assert.equal(spel.zicht(w, 'tv', 0).voorlees, 'tv'); // daar leest de tv elke aanwijzing voor
});

test('voorsprong: de knop van het oudste kind gaat later open', () => {
  const k = samen('k-dieren'); spel.gelezen(k, k.i, false, 10_000); assert.deepEqual(k.sloten, { 1: 13_000 }); assert.deepEqual(spel.zicht(k, 'team', 11_000).sloten, { 1: 2000 }); assert.deepEqual(spel.zicht(k, 'team', 13_000).sloten, {});
  assert.equal(spel.druk(k, 1, 12_999), false); assert.ok(spel.druk(structuredClone(k), 1, 13_000)); assert.ok(spel.druk(k, 2, 10_001));
  const drie = samen('k-dieren', [8, 5, 10, null].slice(0, 4)); drie.voorsprong = 2; spel.gelezen(drie, drie.i, false, 0); assert.deepEqual(drie.sloten, { 1: 6000, 3: 10_000 }); // zonder leeftijd geen slot
  spel.druk(drie, 2, 500); spel.fout(drie, 2000); assert.equal(drie.fase, 'open'); assert.deepEqual(drie.sloten, { 1: 6000, 3: 10_000 }); // loopt gewoon af
  const uit = samen('k-dieren'); uit.voorsprong = 0; spel.gelezen(uit, uit.i, false, 0); assert.deepEqual(uit.sloten, {});
  assert.deepEqual((() => { const x = samen('k-dieren', [6, 6]); spel.gelezen(x, x.i, false, 0); return x.sloten; })(), {});
  spel.goed(k); spel.volgende(k, 20_000); assert.deepEqual(k.sloten, {}); spel.gelezen(k, k.i, false, 30_000); assert.deepEqual(k.sloten, { 1: 33_000 }); // bij elke vraag opnieuw
});

test('ieder een eigen vraag: om de beurt, op het eigen niveau, zonder klok', () => {
  const k = samen('k-eigen'), gezien = []; let n = 0;
  while (k.fase !== 'einde') {
    const v = spel.huidigeVraag(k), wie = n % 2 ? 2 : 1, ander = 3 - wie; assert.equal(k.beurt, wie); assert.equal(v.trap, wie === 1 ? 3 : 1); assert.equal(k.fase, 'lees'); gezien.push(v.id);
    assert.equal(spel.kies(k, wie, v.goed, true, 0), false); spel.gelezen(k, k.i, false, 5000); assert.equal(k.fase, 'kies'); assert.equal(k.eind, null); assert.equal(spel.tijdVoorbij(k, 9e9), false);
    assert.equal(spel.kies(k, ander, v.goed, true, 6000), false); // niet jouw beurt
    const fout = (v.goed + 1) % 4; assert.ok(spel.kies(k, wie, fout, true, 60_000)); assert.equal(k.eind, 63_000); if (n !== 2) assert.ok(spel.kies(k, wie, v.goed, true, 61_000));
    assert.equal(k.eind, n === 2 ? 63_000 : 64_000); spel.tijdVoorbij(k, k.eind); assert.equal(k.fase, 'antwoord'); assert.equal(k.goedTeam, n === 2 ? null : wie); assert.equal(k.beurt, null); spel.volgende(k, 70_000); n++;
  }
  assert.equal(n, 12); assert.equal(new Set(gezien).size, 12); assert.deepEqual(k.teams.map(t => t.punten), [5, 6]); assert.ok(!k.gespeeld.includes('k-eigen'));
  spel.naarLobby(k); assert.ok(spel.start(k, ['k-eigen'])); spel.volgende(k, 0); assert.ok(!gezien.includes(spel.huidigeVraag(k).id)); // nog een keer: andere vragen
  spel.zetLeeftijd(k, 2, 7); spel.volgende(k, 0); spel.volgende(k, 0); spel.volgende(k, 0); assert.equal(k.beurt, 2); assert.equal(spel.huidigeVraag(k).trap, 2); // een andere leeftijd telt meteen mee
});

test('ieder een eigen vraag: overslaan, pauze, een team dat vertrekt en alles een keer geweest', () => {
  const k = samen('k-eigen'); spel.volgende(k, 0); assert.equal(k.fase, 'kies'); spel.volgende(k, 0); assert.equal(k.fase, 'antwoord'); assert.equal(k.goedTeam, null);
  spel.volgende(k, 0); const was = spel.huidigeVraag(k).id; spel.naarLobby(k, 0); spel.verder(k, 100); assert.equal(k.fase, 'lees'); assert.equal(k.beurt, 2); assert.equal(spel.huidigeVraag(k).id, was);
  spel.gelezen(k, k.i, false, 200); spel.naarLobby(k, 300); spel.verder(k, 400); assert.equal(k.fase, 'kies'); assert.equal(k.eind, null); assert.ok(spel.kies(k, 2, 0, true, 500));
  spel.teamWeg(k, 2, 600); assert.equal(k.beurt, 1); assert.equal(k.fase, 'lees'); let n = 0; while (k.fase !== 'einde' && n++ < 99) spel.volgende(k, 0); assert.equal(k.fase, 'einde');
  const weg = samen('k-eigen'); spel.naarLobby(weg, 0); spel.teamWeg(weg, 1, 0); spel.verder(weg, 0); assert.equal(weg.beurt, 2); assert.equal(weg.fase, 'lees');
  const lang = samen('k-eigen'); lang.gedaan = EIGEN.map((_, i) => `k-eigen-${i}`); spel.volgende(lang, 0); spel.volgende(lang, 0); spel.volgende(lang, 0); assert.equal(spel.huidigeVraag(lang).trap, 1);
});

test('nog een keer voorlezen: de quizmaster altijd, een kind alleen bij de eigen vraag', () => {
  const k = samen('k-eigen'); assert.equal(spel.leesNogEens(k), false); spel.gelezen(k, k.i, false, 0); assert.equal(spel.leesNogEens(k, 2), false); assert.ok(spel.leesNogEens(k, 1)); assert.ok(spel.leesNogEens(k)); assert.equal(k.nogeens, 2);
  const d = samen('k-dieren'); spel.gelezen(d, d.i, false, 0); assert.equal(spel.leesNogEens(d, 2), false); assert.ok(spel.leesNogEens(d)); assert.equal(spel.leesNogEens(samen('v-sport')), false);
});

test('eigen vragen: drie niveaus, kloppend, en voor de kleinsten zonder leeswerk', () => {
  assert.deepEqual([null, 4, 5, 6, 7, 8, 9, 10].map(trapVan), [3, 1, 1, 2, 2, 3, 3, 3]); assert.equal(new Set(EIGEN.map(v => v.tekst + v.trap + (v.emoji ?? ''))).size, EIGEN.length);
  for (const trap of [1, 2, 3]) { const l = EIGEN.filter(v => v.trap === trap); assert.ok(l.length >= 36); assert.equal(new Set(l.map(v => v.goed)).size, 4); assert.ok([0, 1, 2, 3].every(g => l.filter(v => v.goed === g).length <= 16), `trap ${trap}`); }
  for (const v of EIGEN) {
    assert.equal(v.opties.length, 4, v.tekst); assert.equal(new Set(v.opties).size, 4, v.tekst); assert.match(v.tekst, /\?$/); assert.ok(v.opties.every(Boolean)); assert.ok(v.antwoord && !/undefined/.test(JSON.stringify(v)), v.tekst);
    if (v.trap < 3) { assert.equal(new Set(v.plaatjes).size, 4, v.tekst); assert.ok(v.plaatjes.every(p => p && !p.includes(' '))); } else assert.ok(!v.plaatjes);
    const som = /(\d+) ([×+−]|plus|min) (\d+)\?/.exec(v.tekst); if (som) { const [a, b] = [+som[1], +som[3]], uit = { '×': a * b, '+': a + b, plus: a + b, '−': a - b, min: a - b }[som[2]]; assert.equal(v.trap === 3 ? v.opties[v.goed] : v.plaatjes[v.goed], String(uit), v.tekst); }
    if (/^Hoeveel .* zie je/.test(v.tekst)) assert.equal(String([...new Intl.Segmenter().segment(v.emoji)].length), v.plaatjes[v.goed], v.tekst);
    if (v.trap < 3 && /^\d+$/.test(v.plaatjes[0])) assert.deepEqual(v.plaatjes, [...v.plaatjes].sort((a, b) => a - b)); // getallen op volgorde
  }
});

test('de bom op leeftijd: ieder team een puzzel die daarbij past', () => {
  const k = samen('k-bom'); assert.deepEqual(spel.puzzels(k), OP_LEEFTIJD); assert.ok(spel.kiesWoord(k, { soort: 'som' })); spel.volgende(k, 0); let nu = 1000;
  for (let i = 0; i < 40; i++) {
    const p = k.bom.puzzel; if (k.beurt === 2) { assert.equal(p.kop, 'Hoeveel zie je er?'); assert.ok(p.groot); } else { assert.match(p.vraag, /^\d+ [×+−] \d+$/); assert.ok(!p.kop); }
    if (i % 5 === 4) { const b = k.beurt; spel.bomDoor(k, k.bom.n, nu, b, p.opties.find(o => o !== p.antwoord)); assert.equal(k.beurt, b); assert.equal(k.bom.wat, 'fout'); nu += 4000; } else { spel.bomDoor(k, k.bom.n, nu, k.beurt, p.antwoord); assert.equal(k.bom.wat, 'door'); nu += 1000; }
  }
  spel.zetLeeftijd(k, 1, null); spel.zetLeeftijd(k, 2, null); const gewoon = samen('k-bom', [null, 5]); spel.kiesWoord(gewoon, { soort: 'rebus' }); spel.volgende(gewoon, 0); assert.match(gewoon.bom.puzzel.antwoord, /[a-z]/); spel.bomDoor(gewoon, 0, 9000); assert.equal(gewoon.bom.puzzel.kop, 'Wat hoort er niet bij?');
  const drie = samen('k-bom', [8, 5, 7]); spel.kiesWoord(drie, { soort: 'rebus' }); spel.volgende(drie, 0); spel.teamWeg(drie, 1, 0); assert.equal(drie.beurt, 2); assert.equal(drie.bom.puzzel.kop, 'Wat hoort er niet bij?'); // ook als de bom verspringt
});

test('puzzels op leeftijd kloppen', () => {
  const kans = reeks(5), tekens = t => [...new Intl.Segmenter().segment(t)].map(x => x.segment);
  for (const l of [4, 5, 6, 7, 8, 9, 10]) for (const soort of ['som', 'som2', 'rebus']) for (let i = 0; i < 300; i++) {
    const p = maakPuzzel(soort, 'k', [], kans, l); assert.equal(new Set(p.opties).size, 4, `${l} ${p.vraag}`); assert.ok(p.opties.includes(p.antwoord)); assert.ok(p.opties.every(o => o && o !== 'undefined'));
    if (l <= 5 && soort !== 'rebus') { assert.equal(String(tekens(p.vraag).filter(x => !/[ +]/.test(x)).length), p.antwoord, p.vraag); assert.ok(+p.antwoord <= 7); }
    else if (l <= 5) assert.deepEqual(tekens(p.vraag), p.opties);
    else if (l <= 7 && soort === 'rebus') { const r = tekens(p.vraag); assert.equal(r.pop(), '❓'); r.push(p.antwoord); assert.ok([2, 3].some(n => r.every((x, j) => j < n || x === r[j - n])), p.vraag); }
    else if (l <= 7) assert.ok(+p.antwoord <= 10);
  }
});
