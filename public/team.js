import { app, esc, KLEUR, lees, verbind, blijfWakker, tel, loopt, getal, keusTekst, opSlot, plaat } from './hulp.js';
import { mijnSleutel } from './app.js';
import { tekenaar } from './tekenen.js';
import { radHtml, maakRad, VAK, icoon } from './rad.js';
import { bomHtml, maakBom } from './bom.js';

const OOR = '<svg class="oor" viewBox="0 0 64 48" aria-hidden="true"><path d="M4 17h11L30 5v38L15 31H4z" fill="currentColor"/><path d="M37 16q6 8 0 16M44 10q11 14 0 28M51 4q16 20 0 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>';
const keuzes = (v, dicht, extra = '') => `<div class="kiesknoppen${v.plaatjes ? ' plaatjes' : ''}${extra}">${v.opties.map((o, i) => `<button data-w="${i}" aria-pressed="false"${dicht ? ' disabled' : ''}>${v.plaatjes ? plaat(v.plaatjes[i]) : v.opties.length > 2 ? `<b>${'ABCD'[i]}</b>` : ''}<span>${esc(o)}</span></button>`).join('')}</div>`;

export function startTeam(code) {
  const sleutel = mijnSleutel();
  let naam, s = null, lijn, tijd, was = '', gedrukt = null, keus = null, kijkt = 0;
  const pen = tekenaar(b => lijn.zend(b));
  addEventListener('resize', () => pen.opnieuwTekenen());
  const ga = () => { lijn = verbind({ hallo: () => ({ t: 'hallo', rol: 'team', code, sleutel, naam }), staat, nee, dicht, overig: b => { if (b.t === 'teken') pen.ontvang(b); } }); };

  function nee(b) {
    if (b.reden === 'onbekend') {
      if (!s) app.innerHTML = `<div class="start"><h1>Kamer ${esc(code)}</h1><p class="uitleg">Deze kamer is er nu niet. Klopt de code op de tv? We blijven het proberen.</p><a class="knop" href="/">Andere code</a></div>`;
      return void setTimeout(() => lijn.opnieuw(), 2000);
    }
    lijn.stop();
    app.innerHTML = `<div class="start"><h1>Hoe heet jullie team?</h1><form id="f"><label for="naam">Teamnaam</label><input id="naam" maxlength="22" autocomplete="off" required value="${esc(naam ?? '')}">
      ${b.melding ? `<p class="fouttekst">${esc(b.melding)}</p>` : ''}<button class="knop hoofd">Meedoen</button></form>
      ${b.los?.length ? `<div class="blok"><p>Was je al binnen op een andere telefoon? Kies je team:</p><div class="rij">${b.los.map(n => `<button class="knop" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>` : ''}
      ${lees(`quiz-kopie-${code}`) ? `<div class="blok"><p>Op deze telefoon was je de quizmaster.</p><a class="knop" href="/?r=${esc(code)}&m">Verder als quizmaster</a></div>` : ''}</div>`;
    const doe = n => { naam = n; blijfWakker(); ga(); };
    document.getElementById('f').onsubmit = e => { e.preventDefault(); doe(document.getElementById('naam').value); };
    for (const k of app.querySelectorAll('[data-n]')) k.onclick = () => doe(k.dataset.n);
  }

  function dicht(reden) {
    clearInterval(tijd);
    app.innerHTML = `<div class="start"><h1>${reden === 4001 ? 'Je team is verwijderd' : 'Elders geopend'}</h1><p class="uitleg">${reden === 4001 ? 'De quizmaster heeft dit team weggehaald.' : 'Jullie team is op een ander scherm of tabblad geopend.'}</p><button class="knop hoofd" onclick="location.reload()">Opnieuw meedoen</button></div>`;
  }

  const stuurKeus = () => lijn.zend({ t: 'keus', w: keus.w, vast: keus.vast });
  // Alleen de knoppen bijwerken, zodat het toetsenbord open blijft staan.
  function toonKeus() {
    for (const x of app.querySelectorAll('[data-w]')) x.setAttribute('aria-pressed', keus?.w === +x.dataset.w);
    if (s.vraag.soort === 'eigen') return void (app.querySelector('footer').textContent = keus ? 'Gekozen! Wisselen kan nog heel even.' : 'Neem rustig de tijd.');
    app.querySelector('footer').textContent = !keus ? 'Overleg en kies.' : !keus.vast ? 'Tik op “Zet vast” als jullie het eens zijn.' : s.vraag.schat ? `Vastgezet: ${getal(keus.w)}. Aanpassen kan nog.` : 'Gekozen. Wisselen kan nog tot de tijd om is.';
  }

  // Heeft een jonger kind voorsprong, dan telt deze knop eerst af.
  let slotje = 0;
  function slot() {
    clearTimeout(slotje);
    const b = document.getElementById('b'); if (!b) return;
    const n = opSlot(s, s.ik), dicht = n > 0, ging = b.disabled && !dicht;
    b.disabled = dicht; b.classList.toggle('dicht', dicht);
    const t = dicht ? String(n) : 'DRUK!'; if (b.textContent !== t) b.textContent = t;
    const f = app.querySelector('footer'), o = dicht ? 'De jongste mag eerst. Jullie knop gaat zo open.' : b.dataset.onder; if (f.textContent !== o) f.textContent = o;
    if (ging) navigator.vibrate?.(60);
    if (dicht) slotje = setTimeout(slot, 80);
  }

  // Het woord staat verborgen, want de rest van het team zit ernaast. Een tik laat het vier tellen zien.
  function toonWoord() {
    const b = document.getElementById('woord'); if (!b) return;
    b.textContent = kijkt ? s.woord : s.fase === 'doen' ? 'Woord' : 'Tik om het te zien'; b.classList.toggle('open', !!kijkt);
  }
  function kijk() { clearTimeout(kijkt); kijkt = kijkt ? 0 : setTimeout(() => { kijkt = 0; toonWoord(); }, 4000); toonWoord(); }

  // De bom doorgeven. Na een fout antwoord zitten de knoppen even op slot. Valt de wifi weg, dan gaan ze vanzelf weer open.
  function koppelBom() {
    const { i } = s, { n, vast, puzzel } = s.bom, knoppen = [...app.querySelectorAll('main button')], open = () => knoppen.forEach(b => { b.disabled = false; });
    const geef = w => { lijn.zend({ t: 'bomdoor', i, n, w }); navigator.vibrate?.(40); knoppen.forEach(b => { b.disabled = true; }); setTimeout(open, 1500); };
    if (vast > 0) { knoppen.forEach(b => { b.disabled = true; }); setTimeout(open, vast); }
    const tik = (b, doe) => { b.onclick = doe; };
    if (!puzzel) return tik(document.getElementById('door'), () => geef());
    for (const b of app.querySelectorAll('[data-bom]')) tik(b, () => geef(b.dataset.bom));
    const veld = document.getElementById('getypt'); if (!veld) return;
    if (koppelBom.bij !== `${i}/${n}`) { koppelBom.bij = `${i}/${n}`; koppelBom.getypt = ''; } // wat er al getypt is blijft staan als het scherm tussendoor verspringt
    const toon = () => { veld.textContent = koppelBom.getypt || '?'; }; toon();
    for (const b of app.querySelectorAll('[data-toets]')) tik(b, () => { koppelBom.getypt = b.dataset.toets === 'wis' ? '' : (koppelBom.getypt + b.dataset.toets).slice(0, 4); toon(); });
    tik(document.getElementById('stuur'), () => { if (koppelBom.getypt) geef(String(+koppelBom.getypt)); });
  }

  let bom = null, bomloop = 0; // de lont op de telefoon is steeds even kort als die op de tv
  function brandMee() { cancelAnimationFrame(bomloop); if (!bom || s.fase !== 'bom') return; bom.beeld(performance.now() - bom.sinds, matchMedia('(prefers-reduced-motion: reduce)').matches); bomloop = requestAnimationFrame(brandMee); }

  let rad = null, loopje = 0; // het rad op de eigen telefoon draait gelijk met de tv
  function draaiMee() { cancelAnimationFrame(loopje); if (!rad || s.rad?.staat !== 'draait') return; rad.beeld(); loopje = requestAnimationFrame(draaiMee); }

  function staat(n) {
    s = n;
    // Ging de druk verloren doordat de wifi haperde, dan sturen we hem alsnog.
    if (s.fase !== 'open' || s.i !== gedrukt) gedrukt = null; else lijn.zend({ t: 'druk' });
    if (s.fase !== 'kies' || s.i !== keus?.i) keus = s.fase === 'kies' && s.keus ? { i: s.i, ...s.keus } : null;
    else if (s.keus?.w !== keus.w || s.keus.vast !== keus.vast) stuurKeus();
    const ik = s.teams.find(t => t.id === s.ik);
    if (!ik) return;
    const k = KLEUR[ik.kleur], ander = s.beurt && s.beurt !== ik.id ? s.teams.find(t => t.id === s.beurt) : null;
    const mijnBeurt = s.beurt === ik.id, geweest = s.geweest.includes(ik.id);
    let vlak = 'var(--nacht)', op = 'var(--papier)', midden, onder = '';
    const vol = () => { vlak = k; op = 'var(--inkt)'; };
    const vr = s.vraag, gewonnen = s.goedTeam === ik.id || s.winnaars.includes(ik.id), straf = s.gestraft.includes(ik.id);
    const keer = s.dubbel ? 2 : 1, d = VAK[s.rad?.staat];
    const tekent = vr?.doe === 'teken' && mijnBeurt;
    if (tekent && s.fase === 'doen') {
      pen.begin(s.i);
      midden = `<div class="tekenkop"><span class="tel" data-tel></span><button id="woord" class="knop"></button></div>${pen.html()}`;
    }
    else if (tekent && s.fase === 'opdracht') {
      pen.vergeet(); vol();
      midden = vr.gekozen ? '<h1>Alleen voor de tekenaar</h1><button id="woord" class="knop"></button><p>Weet je het? Zeg het tegen de quizmaster, dan start de tijd.</p>'
        : '<h1>Jullie beurt!</h1><p>Wijs één tekenaar aan en geef die de telefoon. De quizmaster kiest wat je gaat tekenen.</p>';
    }
    else if (vr?.doe === 'bom' && s.fase === 'opdracht') {
      if (mijnBeurt) vol();
      midden = `<div class="bomklein">${bomHtml(s.ronde.doel)}</div>${mijnBeurt ? '<h1>Jullie beginnen!</h1><p>Ga dicht bij elkaar zitten. De lont gaat zo aan.</p>' : `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>begint met de bom. Daarna kan hij zomaar bij jullie zijn!</p>`}`;
    }
    else if (s.fase === 'bom' && mijnBeurt) {
      const p = s.bom.puzzel, rebus = s.bom.soort === 'rebus' && !p.groot; vol();
      const kop = s.bom.wat === 'sis' ? 'O nee...' : s.bom.wat === 'terug' ? 'Telt niet! Noem iets anders:' : s.bom.wat === 'fout' ? 'Fout! Probeer het nog eens:' : p?.kop ? p.kop : !p ? 'Noem:' : rebus ? 'Welk woord is dit?' : 'Reken uit:';
      midden = `<p class="bomvraag${p ? ' puzzel' : ''}${rebus ? ' rebus' : ''}${p?.groot ? ' groot' : ''}"><small>${kop}</small>${p?.zelf ? '' : esc(p?.vraag ?? vr.antwoord)}</p>${!p ? `<button class="bomknop" id="door" aria-label="Geef de bom door">${bomHtml(s.ronde.doel)}<b>DOOR!</b></button>`
        : p.opties ? `<div class="bomkeus${p.groot ? ' groot' : ''}">${p.opties.map(o => `<button data-bom="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
          : `<output class="getypt" id="getypt"></output><div class="toetsen">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => `<button data-toets="${x}">${x}</button>`).join('')}<button data-toets="wis" aria-label="Wissen">Wis</button><button data-toets="0">0</button><button id="stuur" class="stuur">Door!</button></div>`}`;
      onder = !p ? (s.teams.length > 1 ? 'Noem iets en tik op de bom. Geef de telefoon daarna door in je team.' : 'Noem iets, tik op de bom en geef de telefoon door.') : rebus && vr.doe && /=/.test(p.vraag) ? 'De letters na = komen in de plaats van de letters ervoor.' : 'Overleggen mag. Goed? Dan springt de bom door.';
    }
    else if (s.fase === 'bom') midden = `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>heeft de bom.</p><p class="bomvraag klein">${esc(s.bom.puzzel?.vraag ?? vr.antwoord)}</p>${s.bom.straks === ik.id ? '<p class="straks">Jullie zijn hierna!</p>' : ''}`;
    else if (s.bom && s.fase === 'antwoord') {
      const bij = s.bom.bij === ik.id, plus = gewonnen ? ' +1' : '';
      if (bij) { vlak = '#c4122a'; midden = `<h1 class="boem">BOEM!</h1><p>De bom knalde bij jullie.${straf ? ' 1 punt eraf.' : ''}</p>`; }
      else { if (gewonnen) vol(); midden = `<h1>Pfff!${plus}</h1><p>De bom knalde bij ${esc(s.teams.find(t => t.id === s.bom.bij)?.naam ?? 'een ander')}.</p>`; }
    }
    else if (s.rad && mijnBeurt) {
      if (s.rad.staat === 'kies') { vol(); midden = `<h1>Kies zelf!</h1><div class="durf delen">${s.rad.delen.map(x => `<button data-deel="${x}" style="--k:${VAK[x].kleur}">${icoon(x)}${VAK[x].naam}</button>`).join('')}</div>`; onder = 'Overleg en kies.'; }
      else if (d && s.rad.staat !== 'dubbel') { vlak = d.kleur; op = 'var(--inkt)'; midden = `<h1>${d.naam}</h1><p>${s.rad.dubbel ? 'Dit telt dubbel! ' : ''}${d.uitleg}</p>`; }
      else {
        midden = `${s.rad.staat === 'dubbel' ? '<h1 class="raddubbel">Dubbel!</h1>' : ''}${radHtml(s.rad.vakken, '<button class="draai" id="draai">DRAAI!</button>')}`;
        onder = s.rad.staat === 'dubbel' ? 'De volgende opdracht telt dubbel. Draai nog een keer!' : s.rad.staat === 'draait' ? 'Kijk op de tv!' : 'Tik op de knop en kijk op de tv.';
      }
    }
    else if (s.rad) midden = `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>${s.rad.staat === 'wacht' ? 'mag aan het rad draaien.' : s.rad.staat === 'draait' ? 'draait aan het rad. Kijk op de tv!' : s.rad.staat === 'wie' ? 'draaide Wie ben ik? voor alle teams. Houd je duim klaar!' : s.rad.staat === 'bom' ? 'draaide de bom, voor alle teams. Hou je vast!' : `draaide: ${d.naam}`}</p>`;
    else if (s.fase === 'opdracht' && mijnBeurt && !vr.gekozen) {
      vol(); midden = '<h1>Jullie beurt!</h1><p>Hoe moeilijk durven jullie?</p><div class="durf"><button data-zwaar="0">Gewoon<b>' + (keer > 1 ? '2 punten' : '1 punt') + '</b></button><button data-zwaar="1">Moeilijk<b>' + 3 * keer + ' punten</b></button></div>';
      onder = s.metAftrek ? 'Niet geraden is 1 punt eraf.' : 'Overleg en kies.';
    }
    else if (s.fase === 'opdracht' && mijnBeurt) { vol(); midden = `<h1>${vr.niveau ? `Moeilijk, ${3 * keer} punten!` : 'Jullie beurt!'}</h1><p>Wijs één teamgenoot aan. Die loopt naar de quizmaster en beeldt daarna uit wat er staat.</p>`; }
    else if (s.fase === 'doen' && mijnBeurt) { vol(); midden = `<h1>Raden maar!</h1><span class="tel" data-tel></span><p>${esc(vr.tekst)}</p>`; }
    else if (s.fase === 'opdracht' && !ander) midden = `<h1>${esc(vr.titel)}</h1><p>${esc(vr.tekst)}</p>`;
    else if (s.fase === 'doen' && !ander) midden = `<h1>${esc(vr.titel)}</h1><span class="tel" data-tel></span><p>${esc(vr.tekst)}</p>`;
    else if (s.fase === 'oordeel') midden = `<h1>Stop!</h1><p>${esc(vr.na)}</p>`;
    else if (vr?.soort === 'eigen' && ['lees', 'kies'].includes(s.fase)) {
      const lees = s.fase === 'lees';
      if (mijnBeurt) {
        vol(); onder = lees ? 'Luister goed.' : '';
        midden = `<p class="kiesvraag">${vr.emoji ? `<span class="telplaat">${vr.emoji}</span>` : ''}${esc(vr.tekst)}</p>${keuzes(vr, lees, ' ruim')}${!lees && s.voorlees === 'tv' ? `<button class="knop nog" id="nog">${OOR}Nog een keer horen</button>` : ''}`;
      } else midden = `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>krijgt een eigen vraag. Niets voorzeggen!</p>`;
    }
    else if (s.fase === 'lees' && vr.soort !== 'allen') {
      midden = `<button class="buzzer dicht" disabled aria-label="De knop is nog dicht">${OOR}</button>`; onder = 'Luister goed. De knop gaat zo open.';
    }
    else if (s.fase === 'open' && !geweest) {
      midden = `<button class="buzzer" id="b" style="--k:${k}">DRUK!</button>`;
      onder = `${vr.tips ? `Nu ${vr.waarde === 1 ? '1 punt' : `${vr.waarde} punten`} waard.` : 'Weet je het? Druk zo snel je kunt.'}${s.metAftrek ? ' Fout is 1 punt eraf.' : ''}`;
    }
    else if (s.fase === 'kies' || s.fase === 'lees') {
      const lees = s.fase === 'lees';
      midden = `<p class="kiesvraag">${esc(vr.tekst)}</p>${vr.schat && lees ? '' : vr.schat ? `<form id="g"><input id="n" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="Jullie getal" placeholder="Jullie getal"><button class="knop">Zet vast</button></form>`
        : keuzes(vr, lees)}${lees ? '' : '<span class="tel klein" data-tel></span>'}`;
      onder = lees ? 'Luister goed. De knoppen gaan zo open.' : 'Overleg en kies.';
    }
    else if (s.fase === 'dicht') { const w = s.keus?.w; midden = `<h1>${w == null ? 'Te laat' : 'Binnen!'}</h1><p>${w == null ? 'Jullie hebben niets gekozen.' : `Jullie antwoord: ${vr.plaatjes ? `${vr.plaatjes[w]} ` : ''}${esc(vr.schat ? getal(w) : vr.opties[w])}`}</p>`; }
    else if (s.fase === 'beurt' && mijnBeurt) { vol(); midden = '<h1>Jullie beurt!</h1><span class="tel" data-tel></span><p>Overleg en geef antwoord.</p>'; }
    else if (s.fase === 'tijdom' && mijnBeurt) { vol(); midden = '<h1>Tijd!</h1>'; }
    else if (ander) midden = `<h1 style="color:${KLEUR[ander.kleur]}">${esc(ander.naam)}</h1><p>${vr.doe === 'teken' ? 'is aan de beurt. Kijk mee op de tv, maar niets voorzeggen!' : vr.doe ? 'is aan de beurt. Niets voorzeggen!' : geweest ? 'is nu aan de beurt.' : 'is aan de beurt. Blijf opletten!'}</p>`;
    else if (s.fase === 'open') midden = `<h1>${straf ? 'Fout: 1 punt eraf' : 'Jullie zijn geweest'}</h1><p>Nu mogen de anderen.</p>`;
    else if (s.fase === 'antwoord') { if (gewonnen) { vol(); midden = `<h1>${vr.max === 2 && s.winst === 2 ? 'Allebei goed!' : 'Goed!'} +${s.winst}</h1>`; } else if (vr.soort === 'eigen' && s.keus) midden = `<h1>Bijna!</h1><p>Het was ${esc(vr.antwoord)}.</p>`; else if (vr.soort === 'allen') midden = `<h1>${vr.schat && s.keus ? 'Net niet!' : 'Helaas'}</h1><p>Het was ${esc(vr.antwoord)}.${s.keus ? ` Jullie kozen ${esc(keusTekst(vr, s.keus.w))}.` : ''}</p>`; else if (vr.doe === 'groep') midden = `<h1>${s.winnaars.length ? 'Net niet!' : 'Geen punten'}</h1><p>${s.winnaars.length ? `Punten voor ${s.teams.filter(t => s.winnaars.includes(t.id)).map(t => esc(t.naam)).join(' en ')}.` : 'Op naar de volgende.'}</p>`; else midden = `<h1>${straf ? '1 punt eraf' : s.goedTeam ? (s.winst > 1 ? 'Punten voor de ander' : 'Punt voor de ander') : 'Geen punt'}</h1><p>${esc(vr.antwoord)}</p>`; }
    else if (s.fase === 'aftel') midden = '<h1>Klaar voor het liedje?</h1><p>De knop verschijnt zodra de muziek start.</p>';
    else if (s.fase === 'ronde') midden = `<h1>${esc(s.ronde.naam)}</h1><p>${s.ronde.soort === 'eigen' ? 'Om de beurt krijg je een vraag op je eigen niveau. Snel zijn hoeft niet.' : s.ronde.soort === 'allen' ? 'Bij deze ronde kiest elk team een antwoord op de telefoon.' : 'De ronde begint zo. Houd je duim klaar.'}</p>`;
    else if (s.fase === 'einde') midden = `<h1>${ik.punten === Math.max(...s.teams.map(t => t.punten)) ? 'Gewonnen!' : 'Klaar!'}</h1><p>Eindstand: ${ik.punten} ${ik.punten === 1 ? 'punt' : 'punten'}</p>`;
    else { vol(); midden = '<h1>Jullie doen mee!</h1><p>Leg de telefoon midden in het team en wacht op de quizmaster.</p>'; }

    const nu = [s.fase, s.i, s.beurt, geweest, s.goedTeam, ik.punten, ik.naam, ander?.naam, vr?.titel, vr?.tekst, vr?.gekozen, s.woord, s.gestraft.length, s.rad && [s.rad.n, s.rad.staat], s.bom && [s.bom.n, s.bom.straks, s.bom.bij]].join('|');
    if (nu !== was) {
      if (mijnBeurt && (s.fase === 'beurt' || s.fase === 'opdracht' || (vr?.soort === 'eigen' && (s.fase === 'lees' || (s.fase === 'kies' && !s.voorlees))) || (s.fase === 'bom' && s.bom.wat !== 'fout') || (s.rad && s.rad.staat !== 'draait'))) navigator.vibrate?.([80, 60, 160]);
      if (s.fase === 'bom' && mijnBeurt && s.bom.wat === 'fout') navigator.vibrate?.(300);
      if (s.fase === 'antwoord' && s.bom?.bij === ik.id) navigator.vibrate?.([700, 80, 400, 80, 200]);
      was = nu; clearTimeout(kijkt); kijkt = 0;
      app.innerHTML = `<div class="team${tekent && s.fase === 'doen' ? ' tekent' : ''}" style="--vlak:${vlak};--op:${op}"><header><span>${esc(ik.naam)}</span><b>${ik.punten}</b></header><main>${midden}</main><footer>${onder}</footer></div>`;
      if (document.getElementById('woord')) { document.getElementById('woord').onclick = kijk; toonWoord(); }
      if (document.getElementById('vel')) pen.koppel();
      if (s.fase === 'bom' && mijnBeurt) koppelBom();
      const plaat = app.querySelector('.bomplaat'); bom = plaat && maakBom(plaat.parentNode); if (bom && s.fase !== 'bom') bom.uit();
      const wiel = app.querySelector('.rad'); rad = wiel && maakRad(wiel);
      const dr = document.getElementById('draai');
      if (dr) { dr.disabled = s.rad.staat === 'draait'; dr.onclick = () => { dr.disabled = true; lijn.zend({ t: 'draai', i: s.i }); navigator.vibrate?.([30, 40, 30, 60, 30, 90, 30, 140, 30, 220, 30]); setTimeout(() => { if (s?.rad?.staat !== 'draait') dr.disabled = false; }, 1500); }; }
      for (const x of app.querySelectorAll('[data-deel]')) x.onclick = () => { lijn.zend({ t: 'radkies', i: s.i, deel: x.dataset.deel }); navigator.vibrate?.(40); };
      const b = document.getElementById('b');
      if (b) {
        const druk = e => { e.preventDefault(); b.classList.add('in'); gedrukt = s.i; lijn.zend({ t: 'druk' }); navigator.vibrate?.(40); };
        b.dataset.onder = onder;
        b.addEventListener('pointerdown', druk);
        b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') druk(e); });
      }
      const nog = document.getElementById('nog');
      if (nog) nog.onclick = () => { lijn.zend({ t: 'nogeens', i: s.i }); nog.disabled = true; setTimeout(() => { nog.disabled = false; }, 2500); };
      for (const x of app.querySelectorAll('[data-w]')) x.onclick = () => { keus = { i: s.i, w: +x.dataset.w, vast: true }; stuurKeus(); navigator.vibrate?.(40); toonKeus(); };
      for (const x of app.querySelectorAll('[data-zwaar]')) x.onclick = () => { lijn.zend({ t: 'niveau', i: s.i, zwaar: x.dataset.zwaar === '1' }); navigator.vibrate?.(40); };
      const n = document.getElementById('n');
      if (n) {
        if (keus) n.value = keus.w;
        // Wat er staat telt ook zonder tik op de knop: dan gaat er niets verloren als de tijd om is.
        const lees = vast => { const t = n.value.split(',')[0].replace(/\D/g, '').slice(0, 12); if (!t) return; keus = { i: s.i, w: +t, vast }; stuurKeus(); toonKeus(); };
        n.oninput = () => lees(false);
        document.getElementById('g').onsubmit = e => { e.preventDefault(); lees(true); n.blur(); };
      }
    }
    rad?.stand(s.rad, s.eind, false); draaiMee();
    if (bom && s.bom) { bom.sinds = performance.now() - s.bom.sinds; if (s.bom.wat === 'sis') bom.sis(); } brandMee();
    if (tekent && s.fase === 'doen') pen.controleer(s.vel);
    if (s.fase === 'kies') toonKeus(); else { const f = app.querySelector('footer'); if (f && f.textContent !== onder) f.textContent = onder; }
    slot();
    clearInterval(tijd);
    if (loopt(s)) { tel(s.eind); tijd = setInterval(() => tel(s.eind), 100); }
  }
  ga();
}
