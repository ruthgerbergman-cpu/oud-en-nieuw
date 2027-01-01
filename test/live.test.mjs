// De server met echte verbindingen: wie is de quizmaster, en wie kan het worden?
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { maakLive } from '../lib/live.mjs';
import { VERSIE } from '../public/versie.js';

async function opzet(t) {
  const server = createServer(), live = maakLive(server), schermen = []; await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => { live.sluit(); server.close(); });
  // Wacht tot elk scherm heeft gekregen wat de server tot nu toe heeft gestuurd. Zo hangt de test niet af van de snelheid van de computer.
  const rust = () => Promise.all(schermen.filter(x => x.dicht == null).map(x => new Promise(r => { x.pong = r; x.ws.once('close', r); x.ws.send('{"t":"ping"}'); })));
  // Een scherm: s is de laatste stand, nee een weigering, dicht de reden van sluiten.
  async function scherm(hallo) {
    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/api/live`), x = { ws, s: null, nee: null, dicht: null };
    ws.on('close', code => { x.dicht = code; });
    ws.on('message', d => { const b = JSON.parse(d); if (b.t === 'kamer') x.tvSleutel = b.sleutel; if (b.t === 'staat') x.s = b.s; if (b.t === 'nee') x.nee = b.reden; if (b.t === 'pong') x.pong(); });
    x.zeg = async b => { ws.send(JSON.stringify(b)); await rust(); };
    x.weg = async () => { const voor = live.kamers.get(x.s.code).wie.size; ws.close(); while (live.kamers.get(x.s.code).wie.size === voor) await new Promise(r => setTimeout(r, 5)); await rust(); };
    await new Promise((klaar, mis) => { ws.on('open', klaar); ws.on('error', mis); });
    schermen.push(x); await x.zeg({ t: 'hallo', versie: VERSIE, ...hallo });
    return x;
  }
  const tv = await scherm({ rol: 'tv' }), code = tv.s.code;
  return { live, tv, code, scherm, k: () => live.kamers.get(code).k, meester: (sleutel, claim = tv.s.claim) => scherm({ rol: 'meester', code, sleutel, claim }), team: naam => scherm({ rol: 'team', code, sleutel: `team-${naam}`, naam }) };
}

test('wie de code als eerste scant is de quizmaster, en daarna niemand anders', async t => {
  const { tv, meester, k } = await opzet(t); assert.deepEqual([tv.s.bezet, tv.s.zoekt, tv.s.meester], [false, true, false]);
  const ik = await meester('ik'); assert.ok(ik.s); assert.deepEqual([tv.s.bezet, tv.s.zoekt, tv.s.meester], [true, false, true]);
  assert.equal((await meester('ander')).nee, 'geen-toegang');
  // Valt de quizmaster weg, dan blijft de plek van hem. Ook de code van het begin helpt een ander niet.
  await ik.weg(); assert.deepEqual([tv.s.bezet, tv.s.zoekt, tv.s.meester], [true, false, false]); assert.equal((await meester('ander')).nee, 'geen-toegang');
  const terug = await meester('ik', ''); assert.ok(terug.s && tv.s.meester); assert.equal(k().meesterSleutel, 'ik');
});

test('alleen op de laptop kun je om een andere quizmaster vragen', async t => {
  const { tv, meester, team, k } = await opzet(t), eerste = tv.s.claim;
  await tv.zeg({ t: 'quizmaster', zoek: true }); assert.equal(tv.s.claim, eerste); // er is er nog geen
  const kind = await meester('kind'), rood = await team('Rood');
  for (const x of [kind, rood]) { await x.zeg({ t: 'quizmaster', zoek: true }); assert.equal(tv.s.zoekt, false); assert.ok(!('claim' in x.s)); }
  await tv.zeg({ t: 'quizmaster', zoek: true }); const tweede = tv.s.claim; assert.ok(tv.s.zoekt && tv.s.meester && tweede !== eerste);
  assert.equal((await meester('ik', eerste)).nee, 'geen-toegang'); // een oude link of foto van de code
  await tv.zeg({ t: 'quizmaster', zoek: false }); assert.equal(tv.s.zoekt, false); assert.equal((await meester('ik', tweede)).nee, 'geen-toegang');
  await tv.zeg({ t: 'quizmaster', zoek: true }); assert.notEqual(tv.s.claim, tweede);
  const ik = await meester('ik'); assert.ok(ik.s); assert.deepEqual([k().meesterSleutel, tv.s.zoekt, tv.s.meester, kind.dicht], ['ik', false, true, 4002]);
  assert.equal((await meester('kind', eerste)).nee, 'geen-toegang'); assert.equal(k().teams.length, 1);
});

test('de code verdwijnt als de quizmaster die weg was zelf terugkomt, maar niet als er een ander moet komen', async t => {
  const { tv, meester } = await opzet(t); const ik = await meester('ik'), begin = tv.s.claim; await ik.weg();
  await tv.zeg({ t: 'quizmaster', zoek: true }); assert.ok(tv.s.zoekt); const weer = await meester('ik', begin); assert.ok(weer.s); assert.equal(tv.s.zoekt, false);
  await tv.zeg({ t: 'quizmaster', zoek: true }); await weer.weg(); const nog = await meester('ik', begin); assert.ok(nog.s && tv.s.zoekt); // opnieuw laden helpt niet om het te blijven
  const zelf = await meester('ik'); assert.ok(zelf.s); assert.deepEqual([tv.s.zoekt, nog.dicht], [false, 4000]); // zelf de nieuwe code scannen wel, en de eerste pagina heet dan elders geopend
});

test('na een herstart van de server geldt nog steeds dezelfde quizmaster', async t => {
  const { live, tv, code, scherm, meester } = await opzet(t); await meester('ik'); const { kopie } = tv.s, sleutel = tv.tvSleutel;
  live.kamers.clear(); delete kopie.zoektMeester; // een spel dat met een oudere versie begon
  const weer = await scherm({ rol: 'tv', code, sleutel, kopie }); assert.deepEqual([weer.s.code, weer.s.bezet, weer.s.zoekt, weer.s.meester], [code, true, false, false]);
  assert.equal((await meester('ander')).nee, 'geen-toegang'); assert.ok((await meester('ik')).s);
  live.kamers.clear(); assert.equal((await scherm({ rol: 'meester', code, sleutel: 'ander', kopie })).nee, 'onbekend'); // een ander kan het spel ook niet terugzetten
});
