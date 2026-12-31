import { app, esc, KLEUR, bewaar, verbind, blijfWakker, meld, tel } from './hulp.js';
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
  let kamer = oud ?? null;
  app.innerHTML = '<div class="tvscherm"><main class="toneel" id="toneel"></main><footer class="stand" id="stand"></footer></div><div id="effect"></div><div id="over"></div>';
  document.addEventListener('pointerdown', () => { if (s?.speelt && audio.paused) audio.play().catch(() => {}); });
  const lijn = verbind({
    hallo: () => ({ t: 'hallo', rol: 'tv', code: kamer?.code, sleutel: kamer?.sleutel }),
    kamer: b => { kamer = { code: b.code, sleutel: b.sleutel }; bewaar('quiz-tv', kamer); history.replaceState(null, '', '?tv'); },
    staat: n => { onbekendSinds = 0; vorig = s; s = n; klinkt(); teken(); muziek(); deuntje(vorig && vorig.code === s.code && vorig.deuntje !== s.deuntje); zoekAlvast(lijn); },
    nee: b => {
      if (b.reden === 'vol') return meld('Het is nu te druk. Probeer het zo nog eens.', 9000);
      onbekendSinds ||= Date.now();
      // De telefoon van de quizmaster zet een verloren kamer terug, dus eerst even wachten.
      if (b.reden === 'onbekend') {
        if (Date.now() - onbekendSinds > 6000) zoek();
        return setTimeout(() => { if (kamer) lijn.opnieuw(); }, 1500);
      }
      nieuw();
    },
  });
  // Nooit vanzelf een nieuwe kamer openen: dan zou een lopende quiz kwijtraken.
  const nieuw = () => { kamer = null; onbekendSinds = 0; s = vorig = null; getekend = ''; lijn.opnieuw(); };
  function zoek() {
    if (getekend === 'zoek') return;
    getekend = 'zoek'; speelDeun(null); audio.pause();
    document.getElementById('toneel').innerHTML = `<div class="midden"><h1 class="rondenaam" style="--maat:4.6rem">Kamer ${esc(kamer.code)} komt zo terug</h1><p class="intro">Ververs de telefoon van de quizmaster. Die zet de quiz met alle punten terug.</p><div class="rij"><button class="knop" id="nieuwekamer">Toch een nieuwe kamer beginnen</button></div></div>`;
    document.getElementById('nieuwekamer').onclick = nieuw;
  }
  requestAnimationFrame(klok);
}

const team = id => s.teams.find(t => t.id === id);
const kleur = id => KLEUR[team(id)?.kleur ?? 0];

function klinkt() {
  if (!vorig || vorig.code !== s.code) return;
  if (s.teams.length > vorig.teams.length) geluid.erbij();
  if (s.i !== vorig.i) document.getElementById('effect').innerHTML = ''; // kruis en confetti horen bij de vorige vraag
  if (s.fase === vorig.fase && s.beurt === vorig.beurt && s.i === vorig.i) return;
  if (s.fase === 'tijdom') geluid.hoorn();
  else if (naFout()) { if (vorig.fase === 'beurt') geluid.fout(); kruis(); } // na de hoorn alleen het kruis
  else if (s.fase === 'beurt') geluid.druk(team(s.beurt)?.kleur);
  else if (s.fase === 'antwoord') { if (s.goedTeam) { geluid.goed(); feestje(); } else geluid.fout(); }
  else if (s.fase === 'ronde') geluid.ronde();
  else if (s.fase === 'einde') geluid.feest();
}

const naFout = () => !!vorig && s.i === vorig.i && ['beurt', 'tijdom'].includes(vorig.fase) && !s.goedTeam && ['beurt', 'open', 'antwoord'].includes(s.fase);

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
// Elke vraag en elke beurt krijgt een ander deuntje. Stand: 0 uit, 1 zacht, 2 normaal.
let proefTot = 0;
function deuntje(nieuweStand = false) {
  const sterk = [0, .9, 3.6][s.deuntje], wacht = naFout() ? 1.2 : .45;
  // Kiest de quizmaster vooraf een andere stand, dan laat de tv die even horen.
  if (nieuweStand && s.fase === 'lobby' && sterk) { proefTot = performance.now() + 5000; setTimeout(deuntje, 5050); }
  if (!sterk || s.middernacht) speelDeun(null);
  else if (s.fase === 'open' && !s.vraag.muziek) speelDeun(`denk ${s.i}`, { soort: 'denk', nr: s.i, wacht, sterk });
  else if (s.fase === 'beurt') speelDeun(`spanning ${s.i} ${s.beurt}`, { soort: 'spanning', nr: s.i + s.geweest.length, wacht, sterk });
  else if (s.fase === 'lobby' && performance.now() < proefTot) speelDeun('proef', { soort: 'denk', sterk });
  else speelDeun(null);
}

function muziek() {
  const url = s.vraag?.muziek ? s.fragment : null;
  if (!url) { audio.pause(); return; }
  if (audio.dataset.url !== url || audio.dataset.keer !== String(s.herstart)) {
    if (audio.dataset.url !== url) audio.src = url; else audio.currentTime = 0;
    audio.dataset.url = url; audio.dataset.keer = s.herstart;
  }
  if (s.speelt && !s.middernacht) audio.play().catch(e => { if (e.name === 'NotAllowedError') meld('Klik één keer op dit scherm om de muziek te horen.', 8000); });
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

const regel = () => `<div class="regel"><span>${s.ronde ? `Ronde ${s.ronde.nr} van ${s.ronde.van}: ${esc(s.ronde.naam)}` : ''}</span><span>${s.vraag ? `Vraag ${s.vraag.nr} van ${s.ronde.aantal}` : `Kamer ${s.code}`}</span></div>`;
const opties = v => v.opties ? `<ul class="opties">${v.opties.map((o, i) => `<li><b>${'ABCD'[i]}</b>${esc(o)}</li>`).join('')}</ul>` : '';
const emoji = v => v.emoji ? `<div class="emoji">${v.emoji}</div>` : '';
// Grootste letter waarbij het langste woord nog op één regel past en de tekst in twee regels.
const maat = (t, breed, max) => Math.min(max, breed / (.8 * Math.max(...t.split(' ').map(w => w.length), t.length / 1.8))).toFixed(2) + 'rem';
const langer = (t, n) => (t.length > n ? ' lang' : '');

const TONEEL = {
  lobby: () => {
    const basis = `${location.origin}/?r=${s.code}`;
    return `<div class="lobby"><div><h1>Oud &amp; nieuw quiz</h1><div class="stappen">
      <p>${s.meester ? 'De quizmaster is binnen en start zo de quiz.' : '<b>Quizmaster:</b> scan de kleine code. Daarna verdwijnt hij.'}</p>
      <p><b>Teams:</b> scan de grote code met één telefoon per team.</p>
      <p><b>Drukken</b> is 20 seconden overleggen en antwoorden. Fout? Dan mag de tegenpartij.</p></div></div>
      <div class="qrs">${s.meester ? '' : `<div class="qr klein">${qr(`${basis}&m=${s.claim}`)}<span>Quizmaster</span></div>`}
      <div class="qr">${qr(basis)}<span>Teams</span><small>of ga naar ${esc(location.host)}</small><span class="kamercode">${s.code}</span></div></div></div>`;
  },
  ronde: () => `${regel()}<div class="midden"><p class="voorwie">${s.ronde.doel === 'k' ? 'Voor de kinderen' : 'Voor de volwassenen'}</p><h1 class="rondenaam" style="--maat:${maat(s.ronde.naam, 58, 6.4)}">${esc(s.ronde.naam)}</h1><p class="intro">${esc(s.ronde.intro)}</p></div>`,
  aftel: () => `${regel()}<div class="midden aftel"><p class="waarom">${s.vraag.nr === 1 ? 'Het eerste liedje komt eraan' : 'Het volgende liedje komt eraan'}</p><p class="cijfer" id="aftel">Klaar?</p><p class="intro">${esc(s.vraag.tekst)}</p></div>`,
  open: () => {
    const v = s.vraag, namen = s.teams.filter(t => !s.geweest.includes(t.id)).map(t => esc(t.naam));
    return `${regel()}<div class="midden">${emoji(v)}${v.muziek ? `<div class="golf${s.speelt && s.fragment ? ' aan' : ''}">${'<i></i>'.repeat(16)}</div>` : ''}<h1 class="vraag${langer(v.tekst, 70)}">${esc(v.tekst)}</h1>${opties(v)}
      ${s.geweest.length ? `<p class="uitslag">Helaas, fout. Nu mogen drukken: ${namen.join(', ')}</p>` : ''}</div>`;
  },
  beurt: () => {
    const v = s.vraag, t = team(s.beurt);
    return `${regel()}<div class="beurtvlak"><div><p class="waarom">${s.fase === 'tijdom' ? 'De tijd is om!' : s.geweest.length && s.teams.length - s.geweest.length === 1 ? 'De beurt gaat naar' : 'Als eerste gedrukt'}</p>
      <p class="wie" style="font-size:${maat(t.naam, 39, v.opties || v.emoji ? 3.3 : 5.4)}">${esc(t.naam)}</p><div class="vraagklein">${emoji(v)}${esc(v.tekst)}${opties(v)}</div></div>
      <div class="klok" id="klok">${zandloperSvg}<span class="tel" data-tel></span></div></div>`;
  },
  antwoord: () => {
    const v = s.vraag, t = s.goedTeam && team(s.goedTeam);
    return `${regel()}<div class="midden"><p class="oudevraag">${v.emoji ?? ''} ${esc(v.tekst)}</p><p class="antwoord${langer(v.antwoord, 24)}">${esc(v.antwoord)}</p>${v.noot ? `<p class="noot">${esc(v.noot)}</p>` : ''}
      <p class="uitslag">${t ? `Goed! Een punt voor ${esc(t.naam)}.` : 'Geen punt deze keer.'}</p></div>`;
  },
  einde: () => {
    const top = Math.max(...s.teams.map(t => t.punten)), win = s.teams.filter(t => t.punten === top);
    return `<canvas id="feest" style="position:absolute;inset:0;width:100%;height:100%"></canvas><div class="midden" style="position:relative"><p class="waarom">${win.length > 1 ? 'Gelijkspel tussen' : 'De winnaar is'}</p><h1 class="rondenaam" style="--maat:${maat(win.map(t => t.naam).join(' en '), 58, 6.4)}">${win.map(t => esc(t.naam)).join(' en ')}</h1><p class="intro">${top} ${top === 1 ? 'punt' : 'punten'}. Applaus!</p></div>`;
  },
};
TONEEL.tijdom = TONEEL.beurt;

function teken() {
  const el = document.getElementById('toneel');
  const vlak = s.beurt ? kleur(s.beurt) : s.goedTeam ? kleur(s.goedTeam) : '';
  // Alleen opnieuw tekenen als er iets op het toneel verandert, zodat animaties niet haperen.
  const nu = JSON.stringify([s.code, s.fase, s.i, s.beurt, s.geweest, s.goedTeam, s.fase === 'lobby' && [s.meester, s.claim], s.fase === 'open' && [s.speelt, !!s.fragment], s.fase === 'einde' && s.teams, s.teams.map(t => t.naam)]);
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
  if (s.eind != null && s.fase === 'beurt') {
    const sec = tel(s.eind, n => { if (n <= 5 && n > 0) geluid.tik(); });
    const el = document.getElementById('klok');
    zandloper(el, (s.eind - performance.now()) / BEURT_MS); el?.classList.toggle('haast', sec <= 5);
  } else if (s.fase === 'tijdom') { tel(0); zandloper(document.getElementById('klok'), 0); }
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
