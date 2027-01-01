import { app, esc, lees, sleutel, bewaar } from './hulp.js';
import { startTv } from './tv.js';
import { startMeester } from './meester.js';
import { startTeam } from './team.js';
import { NAAM } from './naam.js';

document.title = NAAM;
const p = new URLSearchParams(location.search);
const code = (p.get('r') ?? '').toUpperCase().slice(0, 4);

if (p.has('tv')) hervatTv();
else if (code && p.has('m')) startMeester(code, p.get('m'));
else if (code) startTeam(code);
else thuis();

export function mijnSleutel() {
  let s = lees('quiz-ik');
  if (!s) { s = sleutel(); bewaar('quiz-ik', s); }
  return s;
}

function thuis() {
  const oud = lees('quiz-tv'), leid = lees('quiz-meester'), nog = leid && Date.now() - leid.tijd < 12 * 3600_000; // was deze telefoon vanavond de quizmaster?
  app.innerHTML = `<div class="start">
    <h1>${esc(NAAM)}</h1>
    <p class="uitleg">Open deze pagina eerst op het scherm dat iedereen ziet: de tv, of een laptop die je naar de tv streamt.</p>
    <div class="blok">
      ${nog ? `<a class="knop hoofd" href="/?r=${esc(leid.code)}&m">Verder als quizmaster van kamer ${esc(leid.code)}</a>` : ''}
      <button class="knop${nog ? '' : ' hoofd'}" id="tv">Dit scherm is de tv</button>
      ${oud ? `<button class="knop" id="verder">Verder met kamer ${esc(oud.code)}</button>` : ''}
    </div>
    <form id="mee">
      <label for="code">Doe je mee met een team?</label>
      <input id="code" class="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="CODE" required pattern="[A-Za-z]{4}">
      <button class="knop">Meedoen</button>
    </form>
  </div>`;
  document.getElementById('tv').onclick = () => startTv();
  document.getElementById('verder')?.addEventListener('click', () => startTv(oud));
  document.getElementById('mee').onsubmit = e => { e.preventDefault(); location.search = `?r=${document.getElementById('code').value.toUpperCase()}`; };
}

function hervatTv() {
  const oud = lees('quiz-tv');
  if (!oud) return thuis();
  app.innerHTML = `<div class="start"><h1>Kamer ${esc(oud.code)}</h1><p class="uitleg">Eén tik is nodig om het geluid aan te zetten.</p><button class="knop hoofd" id="ga">Verder met de quiz</button><button class="knop" id="nieuw">Nieuwe kamer</button></div>`;
  document.getElementById('ga').onclick = () => startTv(oud);
  document.getElementById('nieuw').onclick = () => startTv();
}
