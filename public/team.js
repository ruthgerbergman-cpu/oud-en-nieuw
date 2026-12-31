import { app, esc, KLEUR, verbind, blijfWakker, tel } from './hulp.js';
import { mijnSleutel } from './app.js';

export function startTeam(code) {
  const sleutel = mijnSleutel();
  let naam, s = null, lijn, tijd, was = '';
  const ga = () => { lijn = verbind({ hallo: () => ({ t: 'hallo', rol: 'team', code, sleutel, naam }), staat, nee, dicht }); };

  function nee(b) {
    if (b.reden === 'onbekend') {
      if (!s) app.innerHTML = `<div class="start"><h1>Kamer ${esc(code)}</h1><p class="uitleg">Deze kamer is er nu niet. Klopt de code op de tv? We blijven het proberen.</p><a class="knop" href="/">Andere code</a></div>`;
      return void setTimeout(() => lijn.opnieuw(), 2000);
    }
    lijn.stop();
    app.innerHTML = `<div class="start"><h1>Hoe heet jullie team?</h1><form id="f"><label for="naam">Teamnaam</label><input id="naam" maxlength="22" autocomplete="off" required value="${esc(naam ?? '')}">
      ${b.melding ? `<p class="fouttekst">${esc(b.melding)}</p>` : ''}<button class="knop hoofd">Meedoen</button></form>
      ${b.los?.length ? `<div class="blok"><p>Was je al binnen op een andere telefoon? Kies je team:</p><div class="rij">${b.los.map(n => `<button class="knop" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>` : ''}</div>`;
    const doe = n => { naam = n; blijfWakker(); ga(); };
    document.getElementById('f').onsubmit = e => { e.preventDefault(); doe(document.getElementById('naam').value); };
    for (const k of app.querySelectorAll('[data-n]')) k.onclick = () => doe(k.dataset.n);
  }

  function dicht(reden) {
    clearInterval(tijd);
    app.innerHTML = `<div class="start"><h1>${reden === 4001 ? 'Je team is verwijderd' : 'Elders geopend'}</h1><p class="uitleg">${reden === 4001 ? 'De quizmaster heeft dit team weggehaald.' : 'Jullie team is op een ander scherm of tabblad geopend.'}</p><button class="knop hoofd" onclick="location.reload()">Opnieuw meedoen</button></div>`;
  }

  function staat(n) {
    s = n;
    const ik = s.teams.find(t => t.id === s.ik);
    if (!ik) return;
    const k = KLEUR[ik.kleur], ander = s.beurt && s.beurt !== ik.id ? s.teams.find(t => t.id === s.beurt) : null;
    const mijnBeurt = s.beurt === ik.id, geweest = s.geweest.includes(ik.id);
    let vlak = 'var(--nacht)', op = 'var(--papier)', midden, onder = '';
    const vol = () => { vlak = k; op = 'var(--inkt)'; };
    if (s.fase === 'open' && !geweest) { midden = `<button class="buzzer" id="b" style="--k:${k}">DRUK!</button>`; onder = 'Weet je het? Druk zo snel je kunt.'; }
    else if (s.fase === 'beurt' && mijnBeurt) { vol(); midden = '<h1>Jullie beurt!</h1><span class="tel" data-tel></span><p>Overleg en geef antwoord.</p>'; }
    else if (s.fase === 'tijdom' && mijnBeurt) { vol(); midden = '<h1>Tijd!</h1>'; }
    else if (ander) midden = `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>${geweest ? 'is nu aan de beurt.' : 'is aan de beurt. Blijf opletten!'}</p>`;
    else if (s.fase === 'open') midden = '<h1>Jullie zijn geweest</h1><p>Nu mogen de anderen.</p>';
    else if (s.fase === 'antwoord') { if (s.goedTeam === ik.id) { vol(); midden = '<h1>Goed! +1</h1>'; } else midden = `<h1>${s.goedTeam ? 'Punt voor de ander' : 'Geen punt'}</h1><p>${esc(s.vraag.antwoord)}</p>`; }
    else if (s.fase === 'aftel') midden = '<h1>Klaar voor het liedje?</h1><p>De knop verschijnt zodra de muziek start.</p>';
    else if (s.fase === 'ronde') midden = `<h1>${esc(s.ronde.naam)}</h1><p>De ronde begint zo. Houd je duim klaar.</p>`;
    else if (s.fase === 'einde') midden = `<h1>${ik.punten === Math.max(...s.teams.map(t => t.punten)) ? 'Gewonnen!' : 'Klaar!'}</h1><p>Eindstand: ${ik.punten} ${ik.punten === 1 ? 'punt' : 'punten'}</p>`;
    else { vol(); midden = '<h1>Jullie doen mee!</h1><p>Leg de telefoon midden in het team en wacht op de quizmaster.</p>'; }

    const nu = [s.fase, s.i, s.beurt, geweest, s.goedTeam, ik.punten, ik.naam, ander?.naam].join('|');
    if (nu !== was) {
      if (mijnBeurt && s.fase === 'beurt') navigator.vibrate?.([80, 60, 160]);
      was = nu;
      app.innerHTML = `<div class="team" style="--vlak:${vlak};--op:${op}"><header><span>${esc(ik.naam)}</span><b>${ik.punten}</b></header><main>${midden}</main><footer>${onder}</footer></div>`;
      const b = document.getElementById('b');
      if (b) {
        const druk = e => { e.preventDefault(); b.classList.add('in'); lijn.zend({ t: 'druk' }); navigator.vibrate?.(40); };
        b.addEventListener('pointerdown', druk);
        b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') druk(e); });
      }
    }
    clearInterval(tijd);
    if (s.eind != null && s.fase === 'beurt') { tel(s.eind); tijd = setInterval(() => tel(s.eind), 100); }
  }
  ga();
}
