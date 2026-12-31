import { app, esc, KLEUR, lees, bewaar, verbind, blijfWakker, meld, tel } from './hulp.js';
import { mijnSleutel } from './app.js';

export function startMeester(code, claim) {
  const sleutel = mijnSleutel(), plek = `quiz-kopie-${code}`;
  let s = null, doel = 's', gekozen = null, door = true, tijd, open = false, weg = null, vorigeStand = 2;
  blijfWakker();
  const lijn = verbind({
    hallo: () => ({ t: 'hallo', rol: 'meester', code, sleutel, claim, kopie: lees(plek) ?? undefined }),
    staat: n => {
      if (!s) history.replaceState(null, '', `?r=${code}&m`);
      if (s && s.fase !== 'lobby' && n.fase === 'lobby') { gekozen = null; door = true; } // nieuw rondje: kies verse rondes
      s = n; bewaar(plek, s.kopie); teken();
    },
    nee: b => {
      if (b.reden === 'onbekend' && s) return void setTimeout(() => lijn.opnieuw(), 1500);
      lijn.stop();
      app.innerHTML = `<div class="start"><h1>Dat lukt niet</h1><p class="uitleg">${b.reden === 'onbekend' ? 'Deze kamer bestaat niet meer.' : 'Er is al een quizmaster in deze kamer, of deze code is verlopen.'} Scan de quizmastercode opnieuw vanaf de tv.</p><button class="knop hoofd" onclick="location.reload()">Opnieuw proberen</button></div>`;
    },
    dicht: () => { app.innerHTML = '<div class="start"><h1>Elders geopend</h1><p class="uitleg">De quiz wordt nu op een ander scherm geleid.</p><button class="knop hoofd" onclick="location.reload()">Hier verdergaan</button></div>'; },
  });

  const lijst = () => {
    const k = s.rondes.filter(r => r.doel === 'k'), v = s.rondes.filter(r => r.doel === 'v');
    if (doel === 'k') return k;
    if (doel === 'v') return v;
    return Array.from({ length: Math.max(k.length, v.length) }, (_, i) => [k[i], v[i]]).flat().filter(Boolean); // samen: om en om
  };
  const muziek = r => r.id.includes('-muziek'), vers = () => lijst().filter(r => !s.gespeeld.includes(r.id)), aan = () => vers().filter(r => gekozen.has(r.id));
  // Voorstel: ongeveer een uur, met muziek erbij en zonder rondes die al gespeeld zijn.
  const zet = d => {
    doel = d;
    const l = vers();
    gekozen = new Set([...l.filter(r => !muziek(r)).slice(0, d === 's' ? 4 : 3), ...['k', 'v'].map(x => l.find(r => muziek(r) && r.doel === x)).filter(Boolean)].map(r => r.id));
  };

  const ploegen = () => `<section><h2>Stand</h2>${s.teams.length ? s.teams.map(t => `<div class="ploeg" style="--k:${KLEUR[t.kleur]}"><i></i><span class="n">${esc(t.naam)}${t.er ? '' : '<small>telefoon weg</small>'}</span>
    <button data-p="-1" data-t="${t.id}" aria-label="Punt eraf bij ${esc(t.naam)}">−</button><span class="p">${t.punten}</span><button data-p="1" data-t="${t.id}" aria-label="Punt erbij voor ${esc(t.naam)}">+</button>
    ${s.fase === 'lobby' || !t.er ? `<button data-weg="${t.id}" aria-label="${esc(t.naam)} verwijderen">${weg === t.id ? '?' : '×'}</button>` : ''}</div>`).join('') : '<p>Nog geen teams. Laat ze de grote code op de tv scannen.</p>'}</section>`;

  const standen = () => `<div class="keuze">${['Uit', 'Zacht', 'Normaal'].map((t, i) => `<button data-deuntje="${i}" aria-pressed="${s.deuntje === i}">${t}</button>`).join('')}</div>`;

  function lobby() {
    if (!gekozen) zet(doel);
    const n = aan().reduce((a, r) => a + r.aantal, 0), l = vers(), klaar = lijst().filter(r => !l.includes(r));
    const rij = r => `<label><input type="checkbox" data-ronde="${r.id}"${gekozen.has(r.id) ? ' checked' : ''}>${esc(r.naam)}<small>${doel === 's' ? (r.doel === 'k' ? 'kinderen' : 'volwassenen') : `${r.aantal} vragen`}</small></label>`;
    return `<section><h2>Voor wie is de quiz?</h2><div class="keuze">${[['k', 'Kinderen'], ['v', 'Volwassenen'], ['s', 'Samen']].map(([d, t]) => `<button data-doel="${d}" aria-pressed="${doel === d}">${t}</button>`).join('')}</div>
      ${doel === 's' ? '<p>Een kinderronde en een volwassenenronde wisselen elkaar af.</p>' : ''}</section>
      <section class="rondekeus"><h2>Rondes</h2>${l.length ? '' : '<p>Alles is gespeeld. Geef hieronder een ronde vrij om hem nog eens te doen.</p>'}
      ${l.filter(r => !muziek(r)).map(rij).join('')}${l.some(muziek) ? `<h3>Muziekrondes</h3>${l.filter(muziek).map(rij).join('')}` : ''}
      ${klaar.length ? `<h3>Al gespeeld, op slot</h3>${klaar.map(r => `<div class="klaar"><s>${esc(r.naam)}</s><button data-vrij="${r.id}">${weg === r.id ? 'Zeker?' : 'Vrijgeven'}</button></div>`).join('')}` : ''}</section>
      ${s.teams.some(t => t.punten) ? `<section><h2>Punten</h2><div class="keuze twee"><button data-door="1" aria-pressed="${door}">Tellen door</button><button data-door="0" aria-pressed="${!door}">Vanaf nul</button></div></section>` : ''}
      <section><h2>Quizmuziekje</h2>${standen()}<p>Klinkt op de tv bij vragen zonder liedje en tijdens de zandloper.</p></section>${ploegen()}
      <div class="balk"><div><button class="knop hoofd" data-doe="start"${s.teams.length && n ? '' : ' disabled'}>${!s.teams.length ? 'Wacht op teams' : n ? `Start: ${n} vragen, ± ${Math.round(n * 1.4 / 5) * 5} min` : 'Kies een ronde'}</button></div></div>`;
  }

  function spel() {
    const v = s.vraag, t = s.beurt && s.teams.find(x => x.id === s.beurt), inBeurt = s.fase === 'beurt' || s.fase === 'tijdom';
    let kaart = '', balk = '';
    if (s.fase === 'ronde') { kaart = `<section><h2>${esc(s.ronde.naam)}</h2><p>${esc(s.ronde.intro)}</p></section>`; balk = '<button class="knop hoofd" data-doe="volgende">Eerste vraag</button>'; }
    else if (s.fase === 'einde') { kaart = '<section><h2>De quiz is klaar</h2><p>De winnaar staat op de tv. Zin in meer? De teams blijven staan en je kiest zelf of de punten doortellen.</p></section>'; balk = '<button class="knop hoofd" data-doe="lobby">Nog een rondje</button>'; }
    else {
      kaart = `${t ? `<section class="beurtnu" style="--k:${KLEUR[t.kleur]}"><span>${esc(t.naam)}</span><span class="tel"${s.fase === 'beurt' ? ' data-tel' : ''}>0</span></section>` : ''}
        <section><p class="vr">${v.emoji ?? ''} ${esc(v.tekst)}</p>${v.opties ? `<p>${v.opties.map((o, i) => `${'ABCD'[i]}: ${esc(o)}`).join('<br>')}</p>` : ''}
        <div class="aw"><b>${esc(v.antwoord)}</b>${v.noot ? `<small>${esc(v.noot)}</small>` : ''}</div>
        ${s.fase === 'aftel' ? '<p>De tv telt af: 3, 2, 1. Daarna start het liedje en gaan de knoppen open.</p>' : v.muziek ? (s.fragment === 'mist' ? '<p>Dit fragment is niet gevonden. Zing het zelf, of sla de vraag over.</p>' : s.fragment === 'zoekt' ? '<p>Fragment wordt opgezocht…</p>' : `<div class="rij"><button class="knop" data-muziek="${s.speelt ? 0 : 1}">${s.speelt ? 'Muziek stoppen' : 'Muziek aan'}</button><button class="knop" data-muziek="opnieuw">Vanaf het begin</button></div>`) : s.fase === 'antwoord' ? '' : `<button class="knop" data-deuntje="${s.deuntje ? 0 : vorigeStand}">${s.deuntje ? 'Quizmuziekje uit' : 'Quizmuziekje aan'}</button>`}</section>`;
      balk = inBeurt ? '<button class="knop nee" data-doe="fout">Fout</button><button class="knop ja" data-doe="goed">Goed</button>'
        : s.fase === 'aftel' ? '<button class="knop hoofd" data-doe="volgende">Nu starten</button>'
        : s.fase === 'open' ? '<button class="knop" data-doe="onthul">Niemand weet het</button>'
          : '<button class="knop hoofd" data-doe="volgende">Volgende</button>';
    }
    return `${kaart}${ploegen()}<section><details${open ? ' open' : ''}><summary>Meer</summary>
      <button class="knop" data-nacht="${s.middernacht ? 0 : 1}">${s.middernacht ? 'Terug naar de quiz' : 'Aftellen naar middernacht op tv'}</button>
      <p>Quizmuziekje op de tv</p>${standen()}
      ${s.fase === 'einde' ? '' : `<button class="knop" data-stop>${weg === 'stop' ? 'Zeker? Tik nog een keer' : 'Quiz stoppen'}</button>`}</details></section><div class="balk"><div>${balk}</div></div>`;
  }

  let staatEr = '';
  function teken() {
    const html = `<div class="meester"><header><span>Quizmaster, kamer ${esc(code)}</span><span>${s.ronde ? `Ronde ${s.ronde.nr}/${s.ronde.van}${s.vraag ? `, vraag ${s.vraag.nr}/${s.ronde.aantal}` : ''}` : ''}</span></header>${s.fase === 'lobby' ? lobby() : spel()}</div>`;
    // Niets veranderd? Dan het scherm met rust laten, anders kan een tik van de quizmaster verloren gaan.
    if (html !== staatEr) {
      const y = scrollY;
      app.innerHTML = staatEr = html;
      scrollTo(0, y);
      app.querySelector('details')?.addEventListener('toggle', e => { open = e.target.open; });
    }
    clearInterval(tijd);
    if (s.fase === 'beurt') { tel(s.eind); tijd = setInterval(() => tel(s.eind), 100); }
  }

  // Een tweede tik binnen drie seconden bevestigt.
  function zeker(wat) {
    if (weg === wat) { weg = null; return true; }
    weg = wat; teken(); setTimeout(() => { if (weg === wat) { weg = null; teken(); } }, 3000);
    return false;
  }

  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !s) return;
    const d = b.dataset;
    if (d.doe === 'start') lijn.zend({ t: 'start', rondes: aan().map(r => r.id), door });
    else if (d.doe) lijn.zend({ t: d.doe, op: `${s.i}/${s.fase}/${s.beurt ?? ''}` });
    else if (d.doel) { zet(d.doel); teken(); }
    else if (d.door) { door = d.door === '1'; teken(); }
    else if (d.p) lijn.zend({ t: 'punt', team: +d.t, d: +d.p });
    else if (d.weg) { if (zeker(+d.weg)) lijn.zend({ t: 'teamweg', team: +d.weg }); else meld('Tik nog een keer om dit team te verwijderen.'); }
    else if (d.muziek) lijn.zend({ t: 'muziek', aan: d.muziek !== '0', opnieuw: d.muziek === 'opnieuw' });
    else if (d.deuntje) { if (s.deuntje) vorigeStand = s.deuntje; lijn.zend({ t: 'deuntje', stand: +d.deuntje }); }
    else if (d.vrij) { if (zeker(d.vrij)) lijn.zend({ t: 'vrij', ronde: d.vrij }); }
    else if (d.nacht) lijn.zend({ t: 'middernacht', aan: d.nacht === '1' });
    else if ('stop' in d && zeker('stop')) lijn.zend({ t: 'lobby' });
  });
  app.addEventListener('change', e => {
    const id = e.target.dataset?.ronde; if (!id) return;
    e.target.checked ? gekozen.add(id) : gekozen.delete(id); teken();
  });
}
