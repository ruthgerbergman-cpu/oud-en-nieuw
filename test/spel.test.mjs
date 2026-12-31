import test from 'node:test';
import assert from 'node:assert/strict';
import * as spel from '../lib/spel.mjs';
import { RONDES } from '../lib/vragen.mjs';
import { kies } from '../public/kies.js';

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
  while (k.fase !== 'einde' && n < 500) { if (k.fase === 'open') { spel.druk(k, 1, 0); spel.goed(k); } spel.volgende(k); n++; }
  assert.equal(k.fase, 'einde');
  assert.equal(k.teams[0].punten, RONDES.reduce((a, r) => a + r.vragen.length, 0));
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
