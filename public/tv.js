import { app, esc, KLEUR, bewaar, lees, verbind, blijfWakker, meld, tel } from './hulp.js';
import { VERSIE } from './versie.js';
import { geluid, audio, ontgrendel, speelDeun } from './geluid.js';
import { zandloper, zandloperSvg } from './zandloper.js';
import { vuurwerk } from './vuurwerk.js';
import { confetti } from './confetti.js';
import { zoekFragment } from './kies.js';

const BEURT_MS = 20000;
let s = null, vorig = null, getekend = '', stopVuurwerk = () => {}, onbekendSinds = 0;

export function startTv(oud) {
  ontgrendel(); blijfWakker();
  document.documentElement.classList.add('tv');
  document.documentElement.requestFullscreen?.().catch(() => {});
  let kamer = oud ?? null, kopie = oud ? lees('quiz-tv-kopie') : null;
  app.innerHTML = '<div class="tvscherm"><main class="toneel" id="toneel"></main><footer class="stand" id="stand"></footer></div><div id="effect"></div><div id="over"></div><div id="bij"></div>';
  document.addEventListener('pointerdown', () => { if (s?.speelt && audio.paused) muziek(); });
  const lijn = verbind({
    bijwerken: false, // na opnieuw laden is een klik nodig voor het geluid, dus dat kiest de quizmaster zelf
    // De tv bewaart het hele spel. Start de server opnieuw, dan zet de tv de kamer meteen terug.
    hallo: () => ({ t: 'hallo', rol: 'tv', code: kamer?.code, sleutel: kamer?.sleutel, kopie: kamer && kopie?.code === kamer.code ? kopie : undefined }),
    kamer: b => { kamer = { code: b.code, sleutel: b.sleutel }; bewaar('quiz-tv', kamer); history.replaceState(null, '', '?tv'); },
    staat: n => {
      onbekendSinds = 0; vorig = s; s = n;
      kopie = s.kopie; bewaar('quiz-tv-kopie', kopie);
      klinkt(); teken(); muziek(); deuntje(vorig?.code === s.code && s.proef !== vorig.proef); nieuweVersie(); zoekAlvast(lijn);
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

const team = id => s.teams.find(t => t.id === id);
const kleur = id => KLEUR[team(id)?.kleur ?? 0];

function klinkt() {
  if (!vorig || vorig.code !== s.code) return;
  if (s.teams.length > vorig.teams.length) geluid.erbij();
  if (s.i !== vorig.i) document.getElementById('effect').innerHTML = ''; // kruis en confetti horen bij de vorige vraag
  if (s.fase === vorig.fase && s.beurt === vorig.beurt && s.i === vorig.i) return;
  if (s.fase === 'tijdom') geluid.hoorn();
  else if (naFout()) { if (vorig.fase !== 'tijdom') geluid.fout(); kruis(); } // na de hoorn alleen het kruis
  else if (s.fase === 'beurt') geluid.druk(team(s.beurt)?.kleur);
  else if (s.fase === 'antwoord') { if (s.goedTeam || s.winnaars.length) { geluid.goed(); feestje(); } else geluid.fout(); }
  else if (s.fase === 'oordeel' && vorig.eind - performance.now() < 600) geluid.hoorn(); // de tijd was echt om, niet eerder gestopt
  else if (s.fase === 'ronde' || s.fase === 'opdracht' || s.fase === 'oordeel') geluid.ronde();
  else if (s.fase === 'einde') geluid.feest();
}

const naFout = () => !!vorig?.beurt && s.i === vorig.i && ['beurt', 'doen', 'tijdom'].includes(vorig.fase) && !s.goedTeam && ['beurt', 'open', 'antwoord'].includes(s.fase);

function kruis() {
  const el = document.getElementById('effect');
  el.innerHTML = '<div class="kruis"><svg viewBox="0 0 100 100"><path d="M20 20 80 80M80 20 20 80"/><path d="M20 20 80 80M80 20 20 80"/></svg></div>';
  const dit = el.firstChild; setTimeout(() => dit.remove(), 1500);
}
function feestje() {
  const el = document.getElementById('effect');
  el.innerHTML = '<canvas></canvas>'; confetti(el.firstChild);
}

// Een deuntje bij vragen zonder muziek, en een spannende variant zolang de zandloper loopt.
// Elke vraag en elke beurt krijgt een ander deuntje. Stand: 0 uit, 1 zacht, 2 normaal, 3 hard.
let proefTot = 0;
function deuntje(proef = false) {
  const sterk = [0, .9, 3.6, 9][s.deuntje], wacht = naFout() ? 1.2 : .45;
  // Tikt de quizmaster op een stand, dan laat de tv die meteen vijf seconden horen.
  if (proef) { proefTot = performance.now() + 5000; setTimeout(() => { if (s) deuntje(); }, 5050); }
  if (!sterk || s.middernacht) speelDeun(null);
  else if (s.fase === 'open' && !s.vraag.muziek) speelDeun(`denk ${s.i}`, { soort: 'denk', nr: s.i, wacht, sterk });
  else if (s.fase === 'beurt' || (s.fase === 'doen' && !s.reeks.length)) speelDeun(`spanning ${s.i} ${s.beurt}`, { soort: 'spanning', nr: s.i + s.geweest.length, wacht, sterk });
  else if (!s.speelt && performance.now() < proefTot) speelDeun('proef', { soort: 'denk', sterk });
  else speelDeun(null);
}

// Bij een liedjesvraag klinkt het fragment. Onder een doe-opdracht klinken bekende refreinen, achter elkaar door.
let spoor = 0;
const volgendSpoor = () => { if (s?.fase === 'doen' && spoor < 9) { spoor++; muziek(); } };
audio.addEventListener('ended', () => { volgendSpoor(); if (s?.fase === 'open' && zonderTitel() && audio.duration > s.stuk.van + 2) { audio.currentTime = s.stuk.van; muziek(); } });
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

const regel = () => `<div class="regel"><span>${s.ronde ? `Ronde ${s.ronde.nr} van ${s.ronde.van}: ${esc(s.ronde.naam)}` : ''}</span><span>${s.vraag ? `${{ hints: 'Beurt', groep: 'Opdracht' }[s.vraag.doe] ?? 'Vraag'} ${s.vraag.nr} van ${s.ronde.aantal}` : `Kamer ${s.code}`}</span></div>`;
const opties = v => v.opties ? `<ul class="opties">${v.opties.map((o, i) => `<li><b>${'ABCD'[i]}</b>${esc(o)}</li>`).join('')}</ul>` : '';
const emoji = v => v.emoji ? `<div class="emoji">${v.emoji}</div>` : '';
// Grootste letter waarbij het langste woord nog op één regel past en de tekst in twee regels.
const maat = (t, breed, max) => Math.min(max, breed / (.8 * Math.max(...t.split(' ').map(w => w.length), t.length / 1.8))).toFixed(2) + 'rem';
const langer = (t, n) => (t.length > n ? ' lang' : '');
const hulp = v => v.hulp ? `<small class="hulp">${esc(v.hulp)}</small>` : '';
const lijstje = n => (n.length > 1 ? `${n.slice(0, -1).join(', ')} en ${n.at(-1)}` : n[0]);
// Links wie of wat, rechts de zandloper. tel = false: de klok staat klaar maar loopt nog niet.
const metKlok = (boven, groot, onder, sec) => `${regel()}<div class="beurtvlak"><div><p class="waarom">${esc(boven)}</p><p class="wie" style="font-size:${maat(groot, 39, 5)}">${esc(groot)}</p><div class="vraagklein">${onder}</div></div>
  <div class="klok" id="klok">${zandloperSvg}<span class="tel"${sec ? '' : ' data-tel'}>${sec || ''}</span></div></div>`;

const TONEEL = {
  lobby: () => {
    const basis = `${location.origin}/?r=${s.code}`;
    return `<div class="lobby"><div><h1>Oud &amp; nieuw quiz</h1><div class="stappen">
      <p>${s.meester ? s.tussen ? 'De quizmaster kiest de volgende rondes.' : 'De quizmaster is binnen en start zo de quiz.' : '<b>Quizmaster:</b> scan de kleine code. Daarna verdwijnt hij.'}</p>
      <p><b>Teams:</b> scan de grote code met één telefoon per team.</p>
      <p><b>Drukken</b> is 20 seconden overleggen en antwoorden. Fout? Dan mag de tegenpartij.</p></div></div>
      <div class="qrs">${s.meester ? '' : `<div class="qr klein">${qr(`${basis}&m=${s.claim}`)}<span>Quizmaster</span></div>`}
      <div class="qr">${qr(basis)}<span>Teams</span><small>of ga naar ${esc(location.host)}</small><span class="kamercode">${s.code}</span></div></div></div>`;
  },
  ronde: () => `${regel()}<div class="midden"><p class="voorwie">${{ k: 'Voor de kinderen', v: 'Voor de volwassenen' }[s.ronde.doel] ?? 'Voor iedereen'}</p><h1 class="rondenaam" style="--maat:${maat(s.ronde.naam, 58, 6.4)}">${esc(s.ronde.naam)}</h1><p class="intro">${esc(s.ronde.intro)}</p></div>`,
  aftel: () => `${regel()}<div class="midden aftel"><p class="waarom">${s.vraag.nr === 1 ? 'Het eerste liedje komt eraan' : 'Het volgende liedje komt eraan'}</p><p class="cijfer" id="aftel">Klaar?</p><p class="intro">${esc(s.vraag.tekst)}</p>${hulp(s.vraag)}</div>`,
  open: () => {
    const v = s.vraag, namen = s.teams.filter(t => !s.geweest.includes(t.id)).map(t => esc(t.naam));
    return `${regel()}<div class="midden">${emoji(v)}${v.muziek ? `<div class="golf${s.speelt && s.fragment ? ' aan' : ''}">${'<i></i>'.repeat(16)}</div>` : ''}<h1 class="vraag${langer(v.tekst, 70)}">${esc(v.tekst)}</h1>${hulp(v)}${opties(v)}
      ${s.geweest.length ? `<p class="uitslag">Helaas, fout. Nu mogen drukken: ${namen.join(', ')}</p>` : ''}</div>`;
  },
  beurt: () => {
    const v = s.vraag, t = team(s.beurt);
    return `${regel()}<div class="beurtvlak"><div><p class="waarom">${s.fase === 'tijdom' ? 'De tijd is om!' : s.geweest.length && s.teams.length - s.geweest.length === 1 ? 'De beurt gaat naar' : 'Als eerste gedrukt'}</p>
      <p class="wie" style="font-size:${maat(t.naam, 39, v.opties || v.emoji ? 3.3 : 5.4)}">${esc(t.naam)}</p><div class="vraagklein">${emoji(v)}${esc(v.tekst)}${hulp(v)}${opties(v)}</div></div>
      <div class="klok" id="klok">${zandloperSvg}<span class="tel" data-tel></span></div></div>`;
  },
  // Doe-rondes: eerst uitleg, dan loopt de klok. Bij een groepsopdracht kiest de quizmaster daarna de winnaars.
  opdracht: () => {
    const v = s.vraag;
    return v.doe === 'hints' ? metKlok('Nu aan de beurt', team(s.beurt).naam, 'Wijs één teamgenoot aan. Die krijgt bij de quizmaster te zien wat het is en beeldt het uit. Praten mag niet!', v.sec)
      : metKlok('Voor alle teams, 5 punten', v.titel, esc(v.tekst), v.sec);
  },
  doen: () => {
    const v = s.vraag;
    return v.doe === 'hints' ? metKlok(s.fase === 'tijdom' ? 'De tijd is om!' : 'Raden maar!', team(s.beurt).naam, esc(v.tekst)) : metKlok('Voor alle teams, 5 punten', v.titel, esc(v.tekst));
  },
  oordeel: () => `${regel()}<div class="midden"><p class="waarom">Stop! De tijd is om.</p><p class="antwoord">${esc(s.vraag.titel)}</p><p class="noot">${esc(s.vraag.na)}</p><p class="uitslag">De quizmaster beslist wie de 5 punten krijgt.</p></div>`,
  antwoord: () => {
    const v = s.vraag, t = s.goedTeam && team(s.goedTeam), wie = t && esc(t.naam);
    const uitslag = v.doe === 'groep' ? (s.winnaars.length ? `${s.winst} punten voor ${lijstje(s.winnaars.map(id => esc(team(id)?.naam)))}!` : 'Geen punten deze keer.')
      : !t ? (v.doe ? 'Niet geraden. Geen punt deze keer.' : 'Geen punt deze keer.')
        : v.doe ? `Geraden! Een punt voor ${wie}.` : v.max < 2 ? `Goed! Een punt voor ${wie}.` : s.winst === 2 ? `Allebei goed! 2 punten voor ${wie}.` : `Eén van de twee goed. 1 punt voor ${wie}.`;
    return `${regel()}<div class="midden"><p class="oudevraag">${v.emoji ?? ''} ${v.doe === 'groep' ? 'Groepsopdracht' : esc(v.tekst)}</p><p class="antwoord${langer(v.antwoord, 24)}">${esc(v.antwoord)}</p>${v.noot && !v.doe ? `<p class="noot">${esc(v.noot)}</p>` : ''}
      <p class="uitslag">${uitslag}</p></div>`;
  },
  einde: () => {
    const top = Math.max(...s.teams.map(t => t.punten)), win = s.teams.filter(t => t.punten === top);
    return `<canvas id="feest" style="position:absolute;inset:0;width:100%;height:100%"></canvas><div class="midden" style="position:relative"><p class="waarom">${win.length > 1 ? 'Gelijkspel tussen' : 'De winnaar is'}</p><h1 class="rondenaam" style="--maat:${maat(win.map(t => t.naam).join(' en '), 58, 6.4)}">${win.map(t => esc(t.naam)).join(' en ')}</h1><p class="intro">${top} ${top === 1 ? 'punt' : 'punten'}. Applaus!</p></div>`;
  },
};
TONEEL.tijdom = () => (s.vraag.doe ? TONEEL.doen() : TONEEL.beurt());

function teken() {
  const el = document.getElementById('toneel');
  const vlak = s.beurt ? kleur(s.beurt) : s.goedTeam ? kleur(s.goedTeam) : s.fase === 'antwoord' && s.winnaars.length === 1 ? kleur(s.winnaars[0]) : ['opdracht', 'doen', 'oordeel'].includes(s.fase) ? 'var(--papier)' : '';
  // Alleen opnieuw tekenen als er iets op het toneel verandert, zodat animaties niet haperen.
  const nu = JSON.stringify([s.code, s.fase, s.i, s.beurt, s.geweest, s.goedTeam, s.fase === 'lobby' && [s.meester, s.claim, s.tussen], s.fase === 'open' && [s.speelt, !!s.fragment], s.fase === 'einde' && s.teams, s.fase === 'antwoord' && [s.winst, s.winnaars], s.vraag?.titel, s.vraag?.tekst, s.teams.map(t => t.naam)]);
  if (nu !== getekend) {
    getekend = nu; stopVuurwerk();
    el.classList.remove('kleur'); void el.offsetWidth;
    el.classList.toggle('kleur', !!vlak);
    el.style.setProperty('--vlak', vlak || 'var(--nacht)');
    el.innerHTML = TONEEL[s.fase]();
    const feest = document.getElementById('feest'); if (feest) stopVuurwerk = vuurwerk(feest);
  }
  const ruimte = 64.5 / s.teams.length - 3.8 - (s.teams.some(t => t.punten > 9) ? 5.6 : 3.2);
  const naamMaat = t => Math.min(1.6, ruimte / (.6 * Math.max(...t.naam.split(' ').map(w => w.length)))).toFixed(2);
  document.getElementById('stand').innerHTML = s.teams.length ? s.teams.map(t => {
    const uit = s.geweest.includes(t.id) && s.fase !== 'antwoord', was = vorig?.teams.find(x => x.id === t.id);
    const status = !t.er ? 'telefoon weg' : s.beurt === t.id ? 'aan de beurt' : uit ? 'is geweest' : '';
    return `<div class="vak${uit ? ' uit' : ''}${was && t.punten > was.punten ? ' plus' : ''}" style="--k:${KLEUR[t.kleur]}"><div><div class="naam" style="font-size:${naamMaat(t)}rem">${esc(t.naam)}</div>${status ? `<div class="status">${status}</div>` : ''}</div><div class="punten">${t.punten}</div></div>`;
  }).join('') : '<p class="leeg">Nog geen teams. Wie durft?</p>';
  over();
}

// Lagen boven het toneel: aftellen naar middernacht en een quizmaster die is weggevallen.
let jaar = 0;
function over() {
  const el = document.getElementById('over');
  const wil = s.middernacht ? 'nacht' : !s.meester && s.fase !== 'lobby' ? 'weg' : '';
  if (el.dataset.wat === wil) return;
  el.dataset.wat = wil;
  if (wil === 'nacht') {
    const nu = new Date();
    jaar = nu.getMonth() === 0 && nu.getDate() === 1 ? 0 : nu.getFullYear() + 1;
    el.innerHTML = '<div class="waas"><canvas></canvas><div><p id="nachtboven"></p><span class="groot" id="nachttel"></span></div></div>';
    if (!jaar) feestjaar(nu.getFullYear());
  } else el.innerHTML = wil === 'weg' ? `<div class="hoek qr klein">${qr(`${location.origin}/?r=${s.code}&m=${s.claim}`)}<span>Quizmaster weg?</span><small>Scan om het over te nemen</small></div>` : '';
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
  herhaal();
  if (s.eind != null && (s.fase === 'beurt' || s.fase === 'doen')) {
    const sec = tel(s.eind, n => { if (n <= 5 && n > 0) geluid.tik(); });
    const el = document.getElementById('klok');
    zandloper(el, (s.eind - performance.now()) / (s.fase === 'doen' ? s.vraag.sec * 1000 : BEURT_MS)); el?.classList.toggle('haast', sec <= 5);
  } else if (s.fase === 'opdracht') zandloper(document.getElementById('klok'), 1);
  else if (s.fase === 'tijdom') { tel(0); zandloper(document.getElementById('klok'), 0); }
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
