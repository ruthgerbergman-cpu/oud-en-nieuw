import { app, esc, KLEUR, bewaar, lees, verbind, blijfWakker, meld, tel, loopt, getal, keusTekst, eerder, onthoudRondes, opSlot, plaat } from './hulp.js';
import { NAAM } from './naam.js';
import { VERSIE } from './versie.js';
import { geluid, audio, ontgrendel, speelDeun } from './geluid.js';
import { zandloper, zandloperSvg } from './zandloper.js';
import { vuurwerk } from './vuurwerk.js';
import { confetti } from './confetti.js';
import { zoekFragment } from './kies.js';
import { schets } from './schets.js';
import { radHtml, maakRad, VAK } from './rad.js';
import { bomHtml, knalHtml, maakBom } from './bom.js';
import { vuurbal } from './ijzer.js';
import * as stem from './stem.js';

let tekening = { i: null, lijnen: [] }, vel = null; // Teken het!: komt los van de stand binnen, rechtstreeks van de telefoon
let bom = null; // de tikkende bom, zolang hij niet geknald is
let rad = null; // Het Grote Rad, zolang het op het scherm staat
let s = null, vorig = null, getekend = '', stopVuurwerk = () => {}, onbekendSinds = 0;

export function startTv(oud) {
  ontgrendel(); blijfWakker();
  document.documentElement.classList.add('tv');
  document.documentElement.requestFullscreen?.().catch(() => {});
  let kamer = oud ?? null, kopie = oud ? lees('quiz-tv-kopie') : null;
  app.innerHTML = '<div class="tvscherm"><main class="toneel" id="toneel"></main><footer class="stand" id="stand"></footer></div><div id="effect"></div><div id="over"></div><div id="bij"></div>';
  document.addEventListener('pointerdown', () => { if (s?.speelt && audio.paused) muziek(); });
  addEventListener('resize', () => { hangOp(); pasBom(); });
  // Wie op de laptop de muis beweegt, krijgt even de knop om van quizmaster te wisselen te zien.
  let muis = null, muisTik;
  addEventListener('pointermove', e => {
    const nu = `${e.clientX},${e.clientY}`, was = muis; muis = nu; if (!was || was === nu) return; // de browser meldt soms ook beweging als de muis stilligt
    document.documentElement.classList.add('muis'); clearTimeout(muisTik); muisTik = setTimeout(() => document.documentElement.classList.remove('muis'), 4000);
  });
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-quizmaster]'); if (b) lijn.zend({ t: 'quizmaster', zoek: b.dataset.quizmaster === 'zoek' }); });
  const meldStem = () => { if (s && heeftStem != null && s.stem !== heeftStem) lijn.zend({ t: 'stem', er: heeftStem }); }; // de quizmaster ziet of deze laptop kan voorlezen
  const lijn = verbind({
    overig: b => { if (b.t === 'teken') erbij(b); },
    bijwerken: false, // na opnieuw laden is een klik nodig voor het geluid, dus dat kiest de quizmaster zelf
    // De tv bewaart het hele spel. Start de server opnieuw, dan zet de tv de kamer meteen terug.
    hallo: () => ({ t: 'hallo', rol: 'tv', code: kamer?.code, sleutel: kamer?.sleutel, kopie: kamer && kopie?.code === kamer.code ? kopie : undefined, eerder: eerder(), rustig: lees('quiz-rustig') === true }),
    kamer: b => { kamer = { code: b.code, sleutel: b.sleutel }; bewaar('quiz-tv', kamer); history.replaceState(null, '', '?tv'); },
    staat: n => {
      onbekendSinds = 0; n.bezet ??= n.meester; n.zoekt ??= !n.meester; vorig = s; s = n; // vlak na een update kan de server nog even de oude zijn
      kopie = s.kopie; bewaar('quiz-tv-kopie', kopie); onthoudRondes(s, vorig);
      document.documentElement.classList.toggle('rustig', s.rustig); bewaar('quiz-rustig', s.rustig);
      klinkt(); teken(); muziek(); spreek(lijn); meldStem(); deuntje(vorig?.code === s.code && s.proef !== vorig.proef); nieuweVersie(); zoekAlvast(lijn);
    },
    nee: b => {
      if (b.reden === 'vol') return meld('Het is nu te druk. Probeer het zo nog eens.', 9000);
      onbekendSinds ||= Date.now();
      // De telefoon van de quizmaster zet een verloren kamer terug, dus eerst even wachten.
      if (b.reden === 'onbekend') {
        if (!s || Date.now() - onbekendSinds > 6000) zoek(); // staat er nog niets op het scherm, dan meteen uitleg
        return setTimeout(() => { if (kamer) lijn.opnieuw(); }, 1500);
      }
      nieuw();
    },
  });
  stem.wachtOpStem(er => { heeftStem = er; meldStem(); });
  // Nooit vanzelf een nieuwe kamer openen: dan zou een lopende quiz kwijtraken.
  const nieuw = () => { kamer = kopie = null; onbekendSinds = 0; s = vorig = null; getekend = ''; lijn.opnieuw(); };
  function zoek() {
    if (getekend === 'zoek') return;
    getekend = 'zoek'; speelDeun(null); audio.pause();
    document.getElementById('toneel').innerHTML = `<div class="midden"><h1 class="rondenaam" style="--maat:4.6rem">Kamer ${esc(kamer.code)} komt zo terug</h1><p class="intro">Open de quiz op de telefoon van de quizmaster en ververs de pagina. Dan komt alles terug, ook de punten.</p><div class="rij"><button class="knop" id="nieuwekamer">Toch een nieuwe kamer beginnen</button></div></div>`;
    document.getElementById('nieuwekamer').onclick = nieuw;
  }
  requestAnimationFrame(klok);
}

function nieuweVersie() {
  const el = document.getElementById('bij');
  if (!(s.versie > VERSIE) || el.firstChild) return;
  el.innerHTML = '<button class="knop hoofd">Er is een nieuwe versie. Klik hier om bij te werken.</button>';
  el.firstChild.onclick = () => location.reload();
}

let heeftStem = null; // null: nog aan het zoeken
const team = id => s.teams.find(t => t.id === id);
const kleur = id => KLEUR[team(id)?.kleur ?? 0];

function klinkt() {
  if (!vorig || vorig.code !== s.code) return;
  if (s.teams.length > vorig.teams.length || (s.bezet && !vorig.bezet)) geluid.erbij();
  if (s.i !== vorig.i) document.getElementById('effect').innerHTML = ''; // kruis en confetti horen bij de vorige vraag
  if (s.rad && vorig.rad && s.i === vorig.i && s.rad.staat !== vorig.rad.staat) {
    if (s.rad.staat === 'draait') geluid.radstart();
    else { geluid.radstil(); geluid.applaus(); if (!s.rustig && ['dubbel', 'kies'].includes(s.rad.staat)) feestje(); }
  }
  if (s.bom && s.i === vorig.i) {
    if (s.fase === 'antwoord') { if (vorig.fase === 'bom') { geluid.boem(); knal(); } return; }
    if (vorig.fase !== 'bom') return geluid.lont();
    if (s.bom.n !== vorig.bom.n) { if (s.bom.wat === 'sis') geluid.sis(); else if (s.bom.wat === 'door') geluid.hup(); else geluid.mis(); }
    return;
  }
  if (s.fase === vorig.fase && s.beurt === vorig.beurt && s.i === vorig.i) return;
  const tijdOm = vorig.eind - performance.now() < 600; // de klok liep echt af, niet eerder gestopt
  if (s.fase === 'tijdom' || (tijdOm && (s.fase === 'dicht' || (s.fase === 'antwoord' && vorig.fase === 'open')))) geluid.hoorn();
  else if (naFout()) { if (vorig.fase !== 'tijdom') geluid.fout(); kruis(); } // na de hoorn alleen het kruis
  else if (vorig.fase === 'lees' && s.i === vorig.i && ['open', 'kies'].includes(s.fase)) geluid.open();
  else if (s.fase === 'beurt') geluid.druk(team(s.beurt)?.kleur);
  else if (s.fase === 'antwoord') { if (s.goedTeam || s.winnaars.length) { geluid.goed(); feestje(); } else geluid.fout(); }
  else if (s.fase === 'oordeel' && tijdOm) geluid.hoorn();
  else if (s.fase === 'ronde' || s.fase === 'rad' || s.fase === 'opdracht' || s.fase === 'oordeel' || s.fase === 'dicht') geluid.ronde();
  else if (s.fase === 'einde') geluid.feest();
}

const naFout = () => !!vorig?.beurt && s.i === vorig.i && ['beurt', 'doen', 'tijdom'].includes(vorig.fase) && !s.goedTeam && ['beurt', 'open', 'antwoord'].includes(s.fase);

function kruis() {
  const el = document.getElementById('effect');
  el.innerHTML = '<div class="kruis"><svg viewBox="0 0 100 100"><path d="M20 20 80 80M80 20 20 80"/><path d="M20 20 80 80M80 20 20 80"/></svg></div>';
  const dit = el.firstChild; setTimeout(() => dit.remove(), 1500);
}
// De bom knalt: een flits over het hele scherm en even schudden, en bij de ijzeren bom een vuurbal. Bij rustig beeld blijft alles stil.
function knal() {
  if (s.rustig) return;
  const el = document.getElementById('effect'), scherm = document.querySelector('.tvscherm');
  el.innerHTML = '<div class="flits"></div>'; scherm.classList.add('schud');
  const dit = el.firstChild; setTimeout(() => { dit.remove(); scherm.classList.remove('schud'); }, 900);
  if (s.ronde.doel === 'v') { const doek = document.createElement('canvas'); el.prepend(doek); vuurbal(doek, .5, .36, () => doek.remove()); }
}
function feestje() {
  const el = document.getElementById('effect');
  el.innerHTML = '<canvas></canvas>'; confetti(el.firstChild, 4200, s.rustig);
}

// Een deuntje bij vragen zonder muziek, en een spannende variant zolang de zandloper loopt.
// Elke vraag en elke beurt krijgt een ander deuntje. Stand: 0 uit, 1 zacht, 2 normaal, 3 hard.
let proefTot = 0;
function deuntje(proef = false) {
  const sterk = [0, .9, 3.6, 9][s.deuntje] * (stem.spreekt() ? .15 : 1), wacht = naFout() ? 1.2 : .45;
  // Tikt de quizmaster op een stand, dan laat de tv die meteen vijf seconden horen.
  if (proef) { proefTot = performance.now() + 5000; setTimeout(() => { if (s) deuntje(); }, 5050); }
  if (!sterk || s.middernacht) speelDeun(null);
  else if (s.fase === 'open' && s.vraag.tips) speelDeun(`wie ${s.i}`, { soort: 'spanning', nr: s.i, wacht, sterk });
  else if (s.fase === 'kies' || (s.fase === 'open' && !s.vraag.muziek)) speelDeun(`denk ${s.i}`, { soort: 'denk', nr: s.i, wacht, sterk });
  else if (s.fase === 'beurt' || (s.fase === 'doen' && !s.reeks.length)) speelDeun(`spanning ${s.i} ${s.beurt}`, { soort: 'spanning', nr: s.i + s.geweest.length, wacht, sterk });
  else if (!s.speelt && performance.now() < proefTot) speelDeun('proef', { soort: 'denk', sterk });
  else speelDeun(null);
}

// Voorlezen in de kinderrondes. In fase lees wacht het spel tot wij melden dat de vraag is voorgelezen. Bij Wie ben ik lezen we
// elke aanwijzing voor zodra die verschijnt. De quizmaster of het kind kan vragen om het nog een keer te doen.
let gezegd = '', af = null; // gezegd: waar we mee bezig zijn of klaar mee zijn, af: of dat gelukt is
const zinnen = v => [v.tekst, ...(v.hulp ? [v.hulp] : []), ...(v.tips ?? []), ...(v.opties ?? []).map((o, i) => (o === 'Niet waar' ? 'of niet waar' : v.plaatjes || v.opties.length < 3 ? o : `${'ABCD'[i]}: ${o}`))];
// Het antwoord dat de stem nu noemt, licht op.
const licht = nr => document.querySelectorAll('.opties li').forEach((li, i, l) => li.classList.toggle('zegt', nr != null && i === nr - (zinnen(s.vraag).length - l.length)));
function spreek(lijn) {
  const { i, vraag: v, fase } = s, kamer = vorig?.code === s.code, kan = s.voorlees === 'tv' && !s.middernacht, open = fase === 'open' || fase === 'kies';
  if (kamer && s.stemproef !== vorig.stemproef) { gezegd = 'proef'; return void stem.lees(['Hallo allemaal! Ik lees vandaag de vragen voor.'], { wacht: 50, klaar: ok => { deuntje(); if (!ok) meld('De voorleesstem doet het niet op deze laptop.', 6000); } }); }
  if (gezegd === 'proef' && !v) return;
  if (kan && fase === 'lees') {
    const klaar = ok => { af = ok; licht(null); lijn.zend({ t: 'gelezen', i, mis: !ok }); };
    if (gezegd === `lees ${i}`) { if (af != null) klaar(af); return; } // het bericht kwam door een wifi-hapering niet aan
    gezegd = `lees ${i}`; af = null; return void stem.lees(zinnen(v), { bij: licht, klaar, wacht: 700 });
  }
  const nog = kan && open && kamer && vorig.i === i && s.nogeens !== vorig.nogeens, tip = kan && fase === 'open' && v.tips && `tip ${i} ${v.getoond}`;
  if (nog || (tip && gezegd !== tip)) {
    gezegd = tip || `nog ${s.nogeens}`;
    return void stem.lees(nog || v.getoond === 1 ? zinnen(v) : [v.tips.at(-1)], { bij: tip ? undefined : licht, klaar: () => { licht(null); deuntje(); }, wacht: tip ? 150 : 50 });
  }
  if (!kan || !open || vorig?.fase === 'lees') { if (!open && fase !== 'beurt' && fase !== 'tijdom') gezegd = ''; if (stem.spreekt()) { stem.stil(); licht(null); } }
}

// Bij een liedjesvraag klinkt het fragment. Onder een doe-opdracht klinken bekende refreinen, achter elkaar door.
let spoor = 0;
const volgendSpoor = () => { if (s?.fase === 'doen' && spoor < 9) { spoor++; muziek(); } };
audio.addEventListener('ended', () => { volgendSpoor(); if (s?.rad && s.radlied) { audio.currentTime = s.radlied.van; muziek(); } if (s?.fase === 'bom') { audio.currentTime = 0; muziek(); } if (s?.fase === 'open' && zonderTitel() && audio.duration > s.stuk.van + 2) { audio.currentTime = s.stuk.van; muziek(); } });
audio.addEventListener('error', volgendSpoor); audio.addEventListener('timeupdate', herhaal);

// s.stuk = { url, van, tot, refrein }: het liedje begint op een stuk zonder de titel en blijft dat herhalen.
// Na het antwoord, of als de quizmaster erom vraagt, volgt het refrein waarin je de titel hoort.
const vooraf = new Audio(); vooraf.preload = 'auto'; // haalt dat refrein alvast op
const zonderTitel = () => !!s?.stuk && s.fase !== 'antwoord' && !s.refrein;
function herhaal() {
  if (!s?.speelt || audio.paused || !zonderTitel() || s.fase !== 'open') return;
  const { van, tot } = s.stuk;
  if (audio.currentTime >= tot) audio.currentTime = van;
  audio.volume = Math.min(1, Math.max(0, (tot - audio.currentTime) / .7), Math.max(.05, (audio.currentTime - van) / .5)); // zacht in en uit
}
function muziek() {
  if (s.fase === 'rad') return radMuziek();
  if (s.fase === 'bom') return bomMuziek();
  const doe = s.fase === 'opdracht' || s.fase === 'doen';
  if (s.fase !== 'doen') spoor = 0;
  const url = doe ? s.reeks[spoor % s.reeks.length] : !s.vraag?.muziek ? null : zonderTitel() ? s.stuk.url : s.fragment;
  const keer = doe ? `doe ${s.i} ${spoor}` : `${s.herstart} ${zonderTitel()}`;
  if (url && zonderTitel() && !vooraf.src.endsWith(s.fragment)) vooraf.src = s.fragment;
  if (!url) { audio.pause(); return; }
  if (audio.dataset.url !== url || audio.dataset.keer !== keer) {
    if (audio.dataset.url !== url) audio.src = url;
    audio.currentTime = doe || !s.stuk ? 0 : zonderTitel() ? s.stuk.van : s.stuk.refrein;
    audio.dataset.url = url; audio.dataset.keer = keer;
  }
  if (doe) audio.volume = [0, .2, .5, 1][s.deuntje]; // zachter onder een opdracht, anders versta je elkaar niet
  else if (!zonderTitel() || s.fase !== 'open') audio.volume = 1;
  if (s.speelt && !s.middernacht && audio.volume) audio.play().catch(e => { if (e.name === 'NotAllowedError') meld('Klik één keer op dit scherm om de muziek te horen.', 8000); });
  else audio.pause();
}

// Zacht onder de bom, want de teams moeten elkaar en het tikken horen.
function bomMuziek() {
  const keer = `bom ${s.i}`;
  if (!s.bomlied || !s.deuntje || s.middernacht) return audio.pause();
  if (audio.dataset.url !== s.bomlied || audio.dataset.keer !== keer) {
    if (audio.dataset.url !== s.bomlied) audio.src = s.bomlied;
    audio.currentTime = 0; audio.dataset.url = s.bomlied; audio.dataset.keer = keer;
  }
  audio.volume = [0, .25, .5, .9][s.deuntje];
  audio.play().catch(e => { if (e.name === 'NotAllowedError') meld('Klik één keer op dit scherm om de muziek te horen.', 8000); });
}

// Vol bij de start, en steeds zachter naarmate het rad trager gaat: zo hoor je de laatste tikken en de roffel.
function radVolume() {
  const over = s.rad.staat === 'draait' ? Math.max(0, (s.eind - performance.now()) / s.rad.duur) : 0;
  audio.volume = [0, .5, .8, 1][s.deuntje] * (s.rad.staat !== 'draait' ? .25 : .1 + .6 * Math.min(1, over / .6));
}
// Zacht zolang het team nog moet draaien, vol op het refrein als het rad draait, en daarna weer zachter.
function radMuziek() {
  const l = s.radlied, keer = `rad ${s.i} ${s.rad.n}`;
  if (!l || !s.deuntje || s.middernacht) return audio.pause();
  if (audio.dataset.url !== l.url || audio.dataset.keer !== keer) {
    if (audio.dataset.url !== l.url) audio.src = l.url;
    audio.currentTime = s.rad.n ? l.refrein : l.van;
    audio.dataset.url = l.url; audio.dataset.keer = keer;
  }
  radVolume();
  audio.play().catch(e => { if (e.name === 'NotAllowedError') meld('Klik één keer op dit scherm om de muziek te horen.', 8000); });
}

// Zoekt ontbrekende muziekfragmenten een voor een op, rustig genoeg voor Apple.
let zoekt = null;
async function zoekAlvast(lijn) {
  const m = s.zoek;
  if (!m || zoekt) return;
  zoekt = m.id;
  let url = null;
  for (let keer = 0; keer < 3 && !url; keer++) {
    if (keer) await new Promise(r => setTimeout(r, 4000));
    try { const t = await zoekFragment(m); url = t?.previewUrl ?? null; if (!t) break; } catch { /* nog eens */ }
  }
  await new Promise(r => setTimeout(r, 3000));
  zoekt = null;
  lijn.zend({ t: 'fragment', id: m.id, url });
}

function qr(url) {
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  return q.createSvgTag({ scalable: true, margin: 0 });
}

// Teken het!: nieuwe punten meteen op het vel zetten. Alleen bij iets heels tekenen we alles opnieuw.
function erbij(b) {
  if (b.alles) { tekening = { i: b.i, lijnen: b.alles }; return vel?.alles(mijnLijnen()); }
  if (tekening.i !== b.i) tekening = { i: b.i, lijnen: [] };
  const l = tekening.lijnen[b.l] ??= [b.k];
  if (l.length !== b.van) return; // er ontbreekt iets, dan volgt zo de hele tekening
  l.push(...b.p); vel?.lijn(l, (b.van - 1) / 2);
}
const mijnLijnen = () => (tekening.i === s?.i ? tekening.lijnen.filter(Boolean) : []);
// Het vel zo groot als er past.
function hangOp() {
  const c = document.getElementById('vel'); vel = null; if (!c) return;
  const vak = c.parentElement, maat = Math.floor(Math.min(vak.clientHeight, vak.clientWidth * .6));
  c.style.width = c.style.height = `${maat}px`; vel = schets(c); vel.alles(mijnLijnen());
}
const tekenvel = naast => `${regel()}<div class="tekenvlak"><canvas id="vel" class="vel"></canvas><div class="naast">${naast}</div></div>`;

const regel = () => `<div class="regel"><span>${s.ronde ? `Ronde ${s.ronde.nr} van ${s.ronde.van}: ${esc(s.ronde.naam)}` : ''}</span><span>${s.rad ? `Beurt ${s.rad.nr} van ${s.ronde.aantal}` : s.vraag ? `${s.dubbel ? 'Telt dubbel! ' : ''}${s.ronde.rad ? 'Beurt' : { hints: 'Beurt', teken: 'Beurt', bom: 'Bom', groep: 'Opdracht' }[s.vraag.doe] ?? 'Vraag'} ${s.vraag.nr} van ${s.ronde.aantal}` : `Kamer ${s.code}`}</span></div>`;
const opties = v => v.opties ? `<ul class="opties${v.plaatjes ? ' plaatjes' : ''}">${v.opties.map((o, i) => `<li>${v.plaatjes ? plaat(v.plaatjes[i]) : v.opties.length > 2 ? `<b>${'ABCD'[i]}</b>` : ''}${esc(o)}</li>`).join('')}</ul>` : '';
const emoji = v => v.emoji ? `<div class="emoji">${v.emoji}</div>` : '';
// Grootste letter waarbij het langste woord nog op één regel past en de tekst in twee regels.
const maat = (t, breed, max) => Math.min(max, breed / (.8 * Math.max(...t.split(' ').map(w => w.length), t.length / 1.8))).toFixed(2) + 'rem';
const langer = (t, n) => (t.length > n ? ' lang' : '');
// Onder de vraag: luisteren, en daarna wie er mag drukken. Een jonger kind krijgt eerst een voorsprong.
const MOND = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M4 17h11L30 5v38L15 31H4z" fill="currentColor"/><path d="M37 16q6 8 0 16M44 10q11 14 0 28M51 4q16 20 0 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>';
const luister = () => `<p class="luister">${MOND}<span>${s.voorlees === 'zelf' ? 'De quizmaster leest voor. Luister goed!' : 'Luister goed!'}</span></p>`;
function magDrukken() {
  const l = s.teams.filter(t => !s.geweest.includes(t.id)), dicht = l.filter(t => opSlot(s, t.id)), vrij = l.filter(t => !dicht.includes(t)).map(t => t.naam);
  return dicht.length && vrij.length ? `${lijstje(vrij)} ${vrij.length > 1 ? 'mogen' : 'mag'} eerst!` : 'Drukken maar!';
}
const mag = () => (!s.geweest.length && (s.voorlees || Object.keys(s.sloten).length) ? `<p class="luister mag" id="mag">${esc(magDrukken())}</p>` : '');
const hulp = v => v.hulp ? `<small class="hulp">${esc(v.hulp)}</small>` : '';
const lijstje = n => (n.length > 1 ? `${n.slice(0, -1).join(', ')} en ${n.at(-1)}` : n[0]);
const aanwijzingen = v => `<ol class="tips">${v.tips.map((t, i) => `<li${i === v.tips.length - 1 ? ' class="nieuw"' : ''}>${esc(t)}</li>`).join('')}</ol>`;
const punten = n => (n === 1 ? '1 punt' : `${n} punten`);
// Links wie of wat, rechts de zandloper. tel = false: de klok staat klaar maar loopt nog niet.
const metKlok = (boven, groot, onder, sec) => `${regel()}<div class="beurtvlak"><div><p class="waarom">${esc(boven)}</p><p class="wie" style="font-size:${maat(groot, 39, 5)}">${esc(groot)}</p><div class="vraagklein">${onder}</div></div>
  <div class="klok" id="klok">${zandloperSvg}<span class="tel"${sec ? '' : ' data-tel'}>${sec || ''}</span></div></div>`;

// Naast het rad: wie er draait, en daarna wat het wordt.
function radTekst() {
  const t = team(s.beurt), d = VAK[s.rad.staat], naam = esc(t.naam);
  if (d) return `<p class="waarom">${s.rad.staat === 'dubbel' ? naam : s.rad.dubbel ? `${naam}, voor dubbele punten` : naam}</p><h1 class="radnaam" style="font-size:${maat(d.naam, 22, 4.6)}">${d.naam}</h1><p class="raduitleg">${s.rad.staat === 'kies' ? `${naam} kiest zelf wat het wordt. Overleg en tik op de telefoon.` : d.uitleg}</p>`;
  return `<p class="waarom">${s.rad.staat === 'draait' ? 'Daar gaat ie!' : s.rad.nr === 1 ? 'Wie opent het rad?' : 'Nu aan het rad'}</p><p class="wie" style="font-size:${maat(t.naam, 22, 4.4)};color:${kleur(s.beurt)}">${naam}</p><p class="raduitleg">${s.rad.staat === 'draait' ? 'Wat wordt het?' : 'Tik op DRAAI! op jullie telefoon.'}</p>`;
}
const echt = () => s.ronde.doel === 'v'; // volwassenen krijgen de ijzeren bom
// Links wat er gevraagd wordt en wie de bom heeft, rechts de bom zelf.
function bomTekst() {
  const t = team(s.beurt), { puzzel, wat, straks } = s.bom, vraag = puzzel?.vraag ?? s.vraag.antwoord, rebus = s.bom.soort === 'rebus', breed = echt() ? 27 : 32, groot = puzzel?.groot, n = groot ? [...new Intl.Segmenter().segment(vraag.replaceAll(' ', ''))].length + .4 * vraag.includes('+') : 0;
  return `<div class="bomvraag${puzzel ? ' puzzel' : ''}"><small>${!puzzel ? 'Noem:' : puzzel.kop ? puzzel.kop : rebus ? 'Welk woord is dit?' : 'Reken uit:'}</small><b style="font-size:${puzzel ? maat(groot ? 'x'.repeat(Math.round(1.6 * n)) : rebus ? 'x'.repeat(vraag.length > 7 ? 9 : 7) : vraag, breed - 5, 5.6) : maat(vraag, breed, 4.2)}">${esc(vraag)}</b>${puzzel?.opties && !puzzel.zelf ? `<ul${groot ? ' class="groot"' : ''}>${puzzel.opties.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}</div>
    <p class="waarom${wat && wat !== 'door' ? ' let' : ''}">${wat === 'fout' ? 'Fout! Nog een keer, snel!' : wat === 'terug' ? 'Telt niet! De bom gaat terug naar' : wat === 'sis' ? 'O nee! De bom is bij' : 'De bom is bij'}</p><p class="wie" style="font-size:${maat(t.naam, breed, 3.8)}">${esc(t.naam)}</p>${straks ? `<p class="straks">Daarna: ${esc(team(straks).naam)}</p>` : ''}`;
}
function pasBom() {
  const vak = document.getElementById('bomtekst'); if (!vak) return; vak.style.zoom = '';
  for (let z = 1; z > .5 && vak.scrollHeight > vak.clientHeight + 1; z -= .04) vak.style.zoom = z;
}
function stelBom(el) {
  const hok = el.querySelector('.bomhok'); el.classList.toggle('echt', !!hok && echt());
  if (s.fase !== 'bom') { if (hok && !hok.dataset.uit) { hok.dataset.uit = 1; maakBom(hok).uit(); } bom = null; return; }
  const vak = document.getElementById('bomtekst');
  bom ??= maakBom(hok, { tik: (n, p) => geluid.bomtik(n, p) }); bom.sinds = performance.now() - s.bom.sinds; if (s.bom.wat === 'sis') bom.sis();
  el.style.setProperty('--vlak', kleur(s.beurt)); el.classList.add('kleur');
  if (vak.dataset.n === String(s.bom.n)) return;
  const eerste = vak.dataset.n === undefined; vak.dataset.n = s.bom.n; vak.innerHTML = bomTekst(); pasBom();
  if (!eerste && s.bom.wat !== 'sis') { hok.classList.remove('hup', 'nee'); void hok.offsetWidth; hok.classList.add(s.bom.wat === 'door' ? 'hup' : 'nee'); }
}
// Het rad zelf blijft staan, alleen de tekst en de kleur eromheen veranderen.
function stelRad(el) {
  if (s.fase !== 'rad') { rad = null; return; }
  rad ??= maakRad(el.querySelector('.rad'), { tik: snel => geluid.radtik(snel), spanning: sec => { geluid.roffel(Math.max(.5, sec - .1)); } });
  rad.stand(s.rad, s.eind, s.rustig); rad.beeld();
  const d = VAK[s.rad.staat], tekst = radTekst(), vak = document.getElementById('radtekst');
  el.style.setProperty('--vlak', d?.kleur ?? 'var(--nacht)'); el.classList.toggle('kleur', !!d);
  if (vak.dataset.was !== tekst) { vak.dataset.was = tekst; vak.innerHTML = tekst; }
}

const TONEEL = {
  bom: () => `${regel()}<div class="bomvlak"><div id="bomtekst" class="bomtekst"></div><div class="bomhok">${bomHtml(s.ronde.doel)}</div></div>`,
  rad: () => `<div class="stralen"></div>${regel()}<div class="radtekst" id="radtekst"></div>${radHtml(s.rad.vakken)}`,
  lobby: () => {
    // Er staat steeds maar één code: eerst die voor de quizmaster, en pas als die binnen is die voor de teams.
    return `<div class="lobby"><div><h1>${esc(NAAM)}</h1><div class="stappen">
      ${s.zoekt ? `<p><b>${s.bezet ? 'Nieuwe quizmaster' : 'Quizmaster'}:</b> scan deze code met je eigen telefoon.</p><p><b>Teams:</b> jullie code komt zodra de quizmaster binnen is.</p>`
        : `<p><span class="binnen">${s.tussen ? 'De quizmaster kiest de volgende rondes.' : 'De quizmaster is binnen en start zo de quiz.'}</span><span class="wachten"><b>Even wachten op de quizmaster.</b> Open de quiz weer op je telefoon.</span> ${ANDER}</p><p><b>Teams:</b> scan de code met één telefoon per team.</p>`}
      <p><b>Drukken:</b> wie het eerst drukt, geeft antwoord. Fout? Dan mag de tegenpartij.</p></div></div>
      ${s.zoekt ? `<div class="qr">${qr(meesterCode())}<span>${s.bezet ? 'Nieuwe quizmaster' : 'Quizmaster'}</span>${s.bezet ? TOCH_NIET : ''}</div>`
        : `<div class="qr">${qr(`${location.origin}/?r=${s.code}`)}<span>Teams</span><small>of ga naar ${esc(location.host)}</small><span class="kamercode">${s.code}</span></div>`}</div>`;
  },
  ronde: () => `${regel()}<div class="midden"><p class="voorwie">${{ k: 'Voor de kinderen', v: 'Voor de volwassenen' }[s.ronde.doel] ?? 'Voor iedereen'}</p><h1 class="rondenaam" style="--maat:${maat(s.ronde.naam, 58, 6.4)}">${esc(s.ronde.naam)}</h1><p class="intro">${esc(s.ronde.intro)}</p>${s.ronde.doe || ['allen', 'eigen'].includes(s.ronde.soort) || (s.ronde.rad && !s.radDelen.includes('wie')) ? (s.ronde.doe === 'bom' ? `<p class="noot">${s.ronde.doel === 'v' && s.aftrek ? 'Knalt hij bij jullie? 1 punt eraf.' : 'Bij de knal krijgen de andere teams een punt.'}</p>` : s.ronde.soort === 'eigen' ? '<p class="noot">Goed is 1 punt, hoe lang je er ook over doet.</p>' : s.ronde.doe && s.metAftrek ? '<p class="noot">Niet geraden is 1 punt eraf.</p>' : '') : `<p class="noot">Na het drukken heb je ${s.duur / 1000} seconden.${s.metAftrek ? ' Fout is 1 punt eraf.' : ''}</p>`}</div>`,
  aftel: () => `${regel()}<div class="midden aftel"><p class="waarom">${s.vraag.nr === 1 ? 'Het eerste liedje komt eraan' : 'Het volgende liedje komt eraan'}</p><p class="cijfer" id="aftel">Klaar?</p><p class="intro">${esc(s.vraag.tekst)}</p>${hulp(s.vraag)}</div>`,
  open: () => {
    const v = s.vraag, namen = s.teams.filter(t => !s.geweest.includes(t.id)).map(t => esc(t.naam)), straf = s.gestraft.includes(s.geweest.at(-1));
    const na = s.geweest.length ? `<p class="uitslag">Helaas, fout.${straf ? ` 1 punt eraf voor ${esc(team(s.geweest.at(-1))?.naam)}.` : ''} Nu mogen drukken: ${namen.join(', ')}</p>` : '';
    if (v.tips) return `${regel()}<div class="beurtvlak wievlak"><div><p class="waarom">${esc(v.tekst)} Nu <b>${punten(v.waarde)}</b> waard.</p>${aanwijzingen(v)}${s.geweest.length ? `<p class="waarom">Fout! ${namen.length > 1 ? 'De anderen mogen nog drukken.' : `${namen[0]} mag nog drukken.`}</p>` : mag()}</div><div class="klok" id="klok">${zandloperSvg}<span class="tel" data-tel></span></div></div>`;
    return `${regel()}<div class="midden">${emoji(v)}${v.muziek ? `<div class="golf${s.speelt && s.fragment ? ' aan' : ''}">${'<i></i>'.repeat(16)}</div>` : ''}<h1 class="vraag${langer(v.tekst, 70)}">${esc(v.tekst)}</h1>${hulp(v)}${opties(v)}${na || mag()}</div>`;
  },
  // Eerst wordt de vraag voorgelezen, met alle knoppen nog dicht.
  lees: () => (s.vraag.soort ? TONEEL.kies() : `${regel()}<div class="midden">${emoji(s.vraag)}<h1 class="vraag${langer(s.vraag.tekst, 70)}">${esc(s.vraag.tekst)}</h1>${hulp(s.vraag)}${opties(s.vraag)}${luister()}</div>`),
  // Iedereen antwoordt: eerst kiezen, dan zijn de antwoorden binnen, daarna laat de quizmaster het antwoord zien.
  kies: () => {
    const v = s.vraag, lees = s.fase === 'lees';
    if (v.soort === 'eigen') return `${regel()}<div class="midden eigen"><div class="eigenwie"><span>Een vraag voor</span><b style="font-size:${maat(team(s.beurt).naam, 50, 3.4)}">${esc(team(s.beurt).naam)}</b></div>${emoji(v)}<h1 class="vraag${langer(v.tekst, 45)}">${esc(v.tekst)}</h1>${opties(v)}${lees ? luister() : '<p class="luister">Neem rustig de tijd en tik op de telefoon.</p>'}</div>`;
    return `${regel()}<div class="beurtvlak kiesvlak"><div><h1 class="vraag${langer(v.tekst, 60)}">${esc(v.tekst)}</h1>${hulp(v)}${opties(v)}${lees ? luister() : `<p class="waarom">${v.schat ? 'Typ jullie getal op de telefoon.' : v.plaatjes ? 'Tik op het plaatje op de telefoon.' : 'Kies op de telefoon.'}</p>`}</div>
      <div class="klok" id="klok">${zandloperSvg}<span class="tel"${lees ? '' : ' data-tel'}>${lees ? s.duur / 1000 : ''}</span></div></div>`;
  },
  dicht: () => `${regel()}<div class="midden krap"><p class="waarom">Stop! De antwoorden zijn binnen.</p><h1 class="vraag${langer(s.vraag.tekst, 45)}">${esc(s.vraag.tekst)}</h1>${opties(s.vraag)}</div>`,
  beurt: () => {
    const v = s.vraag, t = team(s.beurt);
    return `${regel()}<div class="beurtvlak"><div><p class="waarom">${s.fase === 'tijdom' ? 'De tijd is om!' : s.geweest.length && s.teams.length - s.geweest.length === 1 ? 'De beurt gaat naar' : 'Als eerste gedrukt'}</p>
      <p class="wie" style="font-size:${maat(t.naam, 39, v.opties || v.emoji || v.tips ? 3.3 : 5.4)}">${esc(t.naam)}</p><div class="vraagklein">${v.tips ? aanwijzingen(v) : `${emoji(v)}${esc(v.tekst)}${hulp(v)}${opties(v)}`}</div></div>
      <div class="klok" id="klok">${zandloperSvg}<span class="tel" data-tel></span></div></div>`;
  },
  // Doe-rondes: eerst uitleg, dan loopt de klok. Bij een groepsopdracht kiest de quizmaster daarna de winnaars.
  opdracht: () => {
    const v = s.vraag;
    const boven = s.dubbel ? 'Dit telt dubbel!' : 'Nu aan de beurt', x = s.dubbel ? 2 : 1;
    if (v.doe === 'bom') return `${regel()}<div class="bomvlak"><div class="bomtekst"><p class="waarom">De bom begint bij</p><p class="wie" style="font-size:${maat(team(s.beurt).naam, echt() ? 27 : 32, 5)}">${esc(team(s.beurt).naam)}</p><p class="raduitleg">${v.gekozen ? 'De lont gaat zo aan. Zet je schrap!' : 'De quizmaster kiest waar hij over gaat.'}</p></div><div class="bomhok uit">${bomHtml(s.ronde.doel)}</div></div>`;
    if (v.doe === 'teken') return metKlok(boven, team(s.beurt).naam, v.gekozen ? 'De tekenaar weet wat het wordt. Potlood klaar?' : 'Wijs één tekenaar aan en geef die de telefoon. De rest raadt. Geen letters en geen cijfers!', v.sec);
    if (!v.gekozen) return metKlok(boven, team(s.beurt).naam, `Kies op de telefoon: gewoon is ${punten(x)}, moeilijk is ${punten(3 * x)}.${s.metAftrek ? ' Niet geraden is 1 punt eraf.' : ''}`, v.sec);
    return v.doe === 'hints' ? metKlok(v.niveau ? `Moeilijk, voor ${punten(3 * x)}!` : boven, team(s.beurt).naam, 'Wijs één teamgenoot aan. Die krijgt bij de quizmaster te zien wat het is en beeldt het uit. Praten mag niet!', v.sec)
      : metKlok('Voor alle teams, 5 punten', v.titel, esc(v.tekst), v.sec);
  },
  doen: () => {
    const v = s.vraag;
    if (v.doe === 'teken') return tekenvel(`<p class="waarom">${s.fase === 'tijdom' ? 'De tijd is om!' : 'Raden maar!'}</p><p class="wie" style="font-size:${maat(team(s.beurt).naam, 22, 3.4)}">${esc(team(s.beurt).naam)}</p><div class="klok" id="klok">${zandloperSvg}<span class="tel" data-tel></span></div>`);
    return v.doe === 'hints' ? metKlok(s.fase === 'tijdom' ? 'De tijd is om!' : v.niveau || s.dubbel ? `Raden maar, voor ${punten((v.niveau ? 3 : 1) * (s.dubbel ? 2 : 1))}!` : 'Raden maar!', team(s.beurt).naam, esc(v.tekst)) : metKlok('Voor alle teams, 5 punten', v.titel, esc(v.tekst));
  },
  oordeel: () => `${regel()}<div class="midden"><p class="waarom">Stop! De tijd is om.</p><p class="antwoord">${esc(s.vraag.titel)}</p><p class="noot">${esc(s.vraag.na)}</p><p class="uitslag">De quizmaster beslist wie de 5 punten krijgt.</p></div>`,
  antwoord: () => {
    const v = s.vraag, t = s.goedTeam && team(s.goedTeam), wie = t && esc(t.naam);
    const wint = lijstje(s.winnaars.map(id => esc(team(id)?.naam)));
    if (s.bom) {
      const bij = team(s.bom.bij)?.naam ?? 'een team dat weg is', p = s.bom.puzzel;
      return `${regel()}<div class="midden knal">${knalHtml(s.ronde.doel)}<p class="wie" style="font-size:${maat(bij, 60, 3.8)}">${esc(bij)}</p><p class="uitslag">${s.gestraft.length ? 'De bom knalde bij jullie. 1 punt eraf!' : s.winnaars.length ? `De bom knalde bij jullie. Een punt voor ${wint}!` : 'De bom knalde. Op naar de volgende!'}</p>${p ? `<p class="noot">${p.groot && s.bom.soort === 'rebus' ? `${p.kop} ${p.antwoord}` : s.bom.soort === 'rebus' ? `De rebus was: ${esc(p.antwoord)}` : `${esc(p.vraag)} = ${p.antwoord}`}</p>` : ''}</div>`;
    }
    const uitslag = v.soort === 'allen' ? (!s.winnaars.length ? (v.schat ? 'Niemand heeft iets ingevuld.' : 'Niemand had het goed.') : v.schat ? `Het dichtst erbij: ${wint} met ${s.winnaars.map(id => getal(s.keuzes[id])).filter((x, i, a) => a.indexOf(x) === i).join(' en ')}. 2 punten!`
      : s.winnaars.length === s.teams.length && s.teams.length > 1 ? 'Iedereen had het goed! Allemaal een punt.' : `Goed! Een punt voor ${wint}.`)
      : v.soort === 'eigen' && !t ? (Object.keys(s.keuzes).length ? `Bijna! ${lijstje(Object.entries(s.keuzes).map(([id, w]) => `${esc(team(+id)?.naam)} koos ${esc(keusTekst(v, w))}`))}.` : 'Geen antwoord deze keer.')
      : v.doe === 'groep' ? (s.winnaars.length ? `${s.winst} punten voor ${wint}!` : 'Geen punten deze keer.')
      : !t ? (s.gestraft.length && v.doe ? `Niet geraden. 1 punt eraf voor ${esc(team(s.gestraft[0])?.naam)}.` : v.doe ? 'Niet geraden. Geen punt deze keer.' : 'Geen punt deze keer.')
        : v.doe ? `Geraden! ${s.winst === 1 ? 'Een punt' : punten(s.winst)} voor ${wie}.` : v.tips ? `Goed! ${punten(s.winst)} voor ${wie}.` : v.max < 2 ? `Goed! Een punt voor ${wie}.` : s.winst === 2 ? `Allebei goed! 2 punten voor ${wie}.` : `Eén van de twee goed. 1 punt voor ${wie}.`;
    if (v.doe === 'teken') return tekenvel(`<p class="waarom">Het was</p><p class="antwoord" style="font-size:${maat(v.antwoord, 24, 4.2)}">${esc(v.antwoord)}</p><p class="uitslag">${uitslag}</p>`);
    return `${regel()}<div class="midden"><p class="oudevraag">${v.emoji ?? ''} ${v.doe === 'groep' ? 'Groepsopdracht' : esc(v.tekst)}</p><p class="antwoord${langer(v.antwoord, 24)}">${esc(v.antwoord)}</p>${v.noot && !v.doe ? `<p class="noot">${esc(v.noot)}</p>` : ''}
      <p class="uitslag">${uitslag}</p></div>`;
  },
  einde: () => {
    const top = Math.max(...s.teams.map(t => t.punten)), win = s.teams.filter(t => t.punten === top);
    return `<canvas id="feest" style="position:absolute;inset:0;width:100%;height:100%"></canvas><div class="midden" style="position:relative"><p class="waarom">${win.length > 1 ? 'Gelijkspel tussen' : 'De winnaar is'}</p><h1 class="rondenaam" style="--maat:${maat(win.map(t => t.naam).join(' en '), 58, 6.4)}">${win.map(t => esc(t.naam)).join(' en ')}</h1><p class="intro">${top} ${top === 1 ? 'punt' : 'punten'}. Applaus!</p></div>`;
  },
};
TONEEL.tijdom = () => (s.vraag.doe ? TONEEL.doen() : TONEEL.beurt());

// Past de tekst niet tussen de kopregel en de stand, dan wordt hij net zo veel kleiner als nodig is.
function pasIn(el) {
  const vak = el.querySelector('.beurtvlak > div, .midden'), kop = el.querySelector('.regel');
  if (!vak || !kop) return;
  const past = () => {
    const onder = el.getBoundingClientRect().bottom - 6, boven = kop.getBoundingClientRect().bottom + 6;
    return [...vak.children].every(x => { const r = x.getBoundingClientRect(); return !r.height || (r.top >= boven && r.bottom <= onder); });
  };
  for (let z = 1; z > .5 && !past(); z -= .04) vak.style.zoom = z;
}

function teken() {
  const el = document.getElementById('toneel');
  if (s.fase === 'opdracht') tekening = { i: null, lijnen: [] }; // elke beurt begint op een leeg vel, ook na een pauze
  const vlak = s.fase === 'rad' || (s.bom && s.fase === 'antwoord') ? '' : s.beurt ? kleur(s.beurt) : s.goedTeam ? kleur(s.goedTeam) : s.fase === 'antwoord' && s.winnaars.length === 1 ? kleur(s.winnaars[0]) : ['opdracht', 'doen', 'oordeel'].includes(s.fase) ? 'var(--papier)' : '';
  // Alleen opnieuw tekenen als er iets op het toneel verandert, zodat animaties niet haperen.
  const nu = JSON.stringify([s.code, s.fase, s.i, s.dubbel, s.fase !== 'bom' && s.beurt, s.geweest, s.goedTeam, s.fase === 'lobby' && [s.bezet, s.zoekt && s.claim, s.tussen], s.fase === 'open' && [s.speelt, !!s.fragment], s.fase === 'einde' && s.teams, s.fase === 'antwoord' && [s.winst, s.winnaars], s.vraag?.titel, s.vraag?.tekst, s.vraag?.getoond, s.vraag?.gekozen, s.vraag?.niveau, s.vraag?.sec, s.fase === 'lees' && s.voorlees, s.rustig, s.teams.map(t => t.naam)]);
  if (nu !== getekend) {
    getekend = nu; stopVuurwerk();
    el.classList.remove('kleur'); void el.offsetWidth;
    el.classList.toggle('kleur', !!vlak);
    el.style.setProperty('--vlak', vlak || 'var(--nacht)');
    rad = bom = null; el.innerHTML = TONEEL[s.fase](); pasIn(el); hangOp();
    const feest = document.getElementById('feest'); if (feest) { if (s.rustig) confetti(feest, 0, true); else stopVuurwerk = vuurwerk(feest); }
  }
  stelRad(el); stelBom(el);
  // Naam en punten staan naast elkaar. Wordt de naam dan te klein om te lezen, dan komen de punten eronder.
  const woord = t => Math.max(...t.naam.split(' ').map(w => w.length)), naast = 64.5 / s.teams.length - 3.8 - 2.4 * String(Math.max(0, ...s.teams.map(t => t.punten))).length - .8;
  const smal = naast / (.6 * Math.max(1, ...s.teams.map(woord))) < 1.1, ruimte = smal ? 64.5 / s.teams.length - 1.8 : naast;
  const naamMaat = t => Math.min(smal ? 1.35 : 1.6, ruimte / (.6 * woord(t))).toFixed(2);
  document.getElementById('stand').className = `stand${smal ? ' smal' : ''}${s.teams.some(t => t.punten > 99) ? ' honderd' : ''}`;
  document.getElementById('stand').innerHTML = s.teams.length ? s.teams.map(t => {
    const allen = s.vraag?.soort === 'allen', uit = (s.geweest.includes(t.id) && s.fase !== 'antwoord') || (allen && s.fase === 'antwoord' && !s.winnaars.includes(t.id)), was = vorig?.teams.find(x => x.id === t.id);
    const status = !t.er ? 'telefoon weg' : s.fase === 'lobby' ? (t.leeftijd ? `${t.leeftijd}${t.leeftijd === 10 ? ' jaar of ouder' : ' jaar'}` : '') : opSlot(s, t.id) ? `<span data-slot="${t.id}"></span>` : s.beurt === t.id ? (s.fase === 'bom' ? 'heeft de bom' : s.klaar.includes(t.id) ? 'heeft gekozen' : 'aan de beurt') : s.bom?.bij === t.id ? (smal ? 'BOEM!' : `BOEM!${s.gestraft.length ? ' 1 punt eraf' : ''}`) : s.gestraft.includes(t.id) ? (smal ? 'fout, −1' : 'fout, 1 punt eraf')
      : allen && s.fase === 'antwoord' ? (smal && s.keuzes[t.id] == null ? 'niets' : esc(keusTekst(s.vraag, s.keuzes[t.id]))) : s.fase !== 'antwoord' && s.klaar.includes(t.id) ? (smal ? 'gekozen' : 'heeft gekozen') : uit ? 'is geweest' : '';
    return `<div class="vak${uit ? ' uit' : ''}${was && t.punten > was.punten ? ' plus' : was && t.punten < was.punten ? ' min' : ''}" style="--k:${KLEUR[t.kleur]}"><div><div class="naam" style="font-size:${naamMaat(t)}rem">${esc(t.naam)}</div>${status ? `<div class="status${allen && s.fase === 'antwoord' ? ' keus' : ''}">${status}</div>` : ''}</div><div class="punten">${t.punten}</div></div>`;
  }).join('') : `<p class="leeg">${s.bezet ? 'Nog geen teams. Wie durft?' : 'Eerst de quizmaster, daarna de teams.'}</p>`;
  over();
}

// Alleen de telefoon van de quizmaster zelf komt er weer in. Een ander kan het pas worden als iemand er op de laptop om vraagt.
const ANDER = '<button class="wissel" data-quizmaster="zoek">Andere quizmaster</button>', TOCH_NIET = '<button class="wissel" data-quizmaster="stop">Toch niet</button>';
const meesterCode = () => `${location.origin}/?r=${s.code}&m=${s.claim}`;

// Lagen boven het toneel: aftellen naar middernacht, en tijdens het spel een quizmaster die is weggevallen of wordt afgelost.
let jaar = 0, wachtTik = 0;
function over() {
  const el = document.getElementById('over'), html = document.documentElement;
  // Een hapering van een paar tellen hoeft niemand te zien.
  if (s.meester || s.zoekt) { clearTimeout(wachtTik); wachtTik = 0; html.classList.remove('wacht'); }
  else wachtTik ||= setTimeout(() => html.classList.add('wacht'), 2500);
  const wil = s.middernacht ? 'nacht' : s.fase === 'lobby' ? '' : s.zoekt ? s.claim : 'baas';
  if (el.dataset.wat === wil) return;
  el.dataset.wat = wil;
  if (wil === 'nacht') {
    const nu = new Date();
    jaar = nu.getMonth() === 0 && nu.getDate() === 1 ? 0 : nu.getFullYear() + 1;
    el.innerHTML = '<div class="waas"><canvas></canvas><div><p id="nachtboven"></p><span class="groot" id="nachttel"></span></div></div>';
    if (!jaar) feestjaar(nu.getFullYear());
  } else el.innerHTML = !wil ? '' : wil === 'baas' ? `<div class="baas"><b>Even wachten op de quizmaster</b>${ANDER}</div>`
    : `<div class="hoek qr klein">${qr(meesterCode())}<span>Nieuwe quizmaster</span><small>Scan met je eigen telefoon</small>${TOCH_NIET}</div>`;
}
function feestjaar(j) {
  document.getElementById('nachtboven').textContent = 'Gelukkig nieuwjaar!';
  const el = document.getElementById('nachttel'); el.textContent = j; el.classList.remove('reuze');
  geluid.feest(); vuurwerk(document.querySelector('#over canvas'));
}

let laatsteNacht = -1;
function klok() {
  requestAnimationFrame(klok);
  if (!s) return;
  herhaal(); if (rad) { rad.beeld(); if (s.rad?.staat === 'draait') radVolume(); }
  bom?.beeld(performance.now() - bom.sinds, s.rustig);
  if (loopt(s)) {
    const sec = tel(s.eind, n => { if (n <= 5 && n > 0) geluid.tik(); });
    const el = document.getElementById('klok');
    zandloper(el, (s.rustig ? sec * 1000 : s.eind - performance.now()) / s.duur); // rustig beeld: één keer per seconde
    el?.classList.toggle('haast', sec <= 5);
  } else if (s.fase === 'opdracht' || s.fase === 'lees') zandloper(document.getElementById('klok'), 1);
  else if (s.fase === 'tijdom') { tel(0); zandloper(document.getElementById('klok'), 0); }
  // De voorsprong van het jongste kind loopt af: de andere knop telt op het scherm af.
  for (const el of document.querySelectorAll('[data-slot]')) { const n = opSlot(s, +el.dataset.slot), t = n ? `knop open over ${n}` : ''; if (el.textContent !== t) el.textContent = t; }
  if (s.fase === 'open') { const el = document.getElementById('mag'), t = el && magDrukken(); if (el && el.textContent !== t) el.textContent = t; }
  if (s.fase === 'aftel' && s.eind != null) {
    const el = document.getElementById('aftel'), sec = Math.max(1, Math.ceil((s.eind - performance.now()) / 1000));
    if (el && sec <= 3 && el.textContent !== String(sec)) {
      el.textContent = sec; el.classList.remove('tel'); void el.offsetWidth; el.classList.add('tel');
      if (!s.middernacht) geluid.aftel();
    }
  }
  if (s.middernacht && jaar && document.getElementById('nachttel')) {
    const sec = Math.ceil((new Date(jaar, 0, 1) - Date.now()) / 1000);
    if (sec === laatsteNacht) return;
    laatsteNacht = sec;
    if (sec <= 0) { const j = jaar; jaar = 0; return feestjaar(j); }
    const el = document.getElementById('nachttel');
    el.classList.toggle('reuze', sec <= 10);
    el.textContent = sec <= 10 ? sec : [sec / 3600, sec % 3600 / 60, sec % 60].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
    document.getElementById('nachtboven').textContent = sec <= 10 ? 'Tel mee!' : `Nog even tot ${jaar}`;
    if (sec <= 10) geluid.tik();
  }
}
