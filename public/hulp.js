import { VERSIE } from './versie.js';

export const KLEUR = ['#ff7a66', '#ffd23f', '#5cc8ff', '#5fdca0', '#ff9ad5', '#c3a1ff'];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const app = document.getElementById('app');
export const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const bewaar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privémodus */ } };
export const vergeet = k => { try { localStorage.removeItem(k); } catch { /* privémodus */ } };
export const sleutel = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

// Loopt er nu een klok die op het scherm moet meetellen?
export const loopt = s => s.eind != null && (['beurt', 'doen', 'kies'].includes(s.fase) || (s.fase === 'open' && !!s.vraag.tips));
export const getal = n => n.toLocaleString('nl-NL');
// Hoeveel tellen de knop van dit team nog dicht blijft. Een jonger kind krijgt zo een voorsprong.
export const opSlot = (s, id) => Math.max(0, Math.ceil(((s.sloten?.[id] ?? 0) - performance.now()) / 1000));
// Een plaatje of een groot cijfer, met de naam eronder.
export const plaat = p => `<i class="plaat${/^\d/.test(p) ? ' cijfers' : ''}">${p}</i>`;
// Wat een team bij Iedereen antwoordt heeft gekozen, als leesbare tekst.
export const keusTekst = (v, w) => (w == null ? 'geen antwoord' : v.schat ? getal(w) : v.plaatjes ? v.plaatjes[w] : v.opties.length > 2 ? 'ABCD'[w] : v.opties[w]);

// Welke rondes zijn op een eerdere avond al gespeeld? De tv en de telefoon van de quizmaster onthouden dat.
const KAST = 'quiz-eerder';
export function eerder() {
  let k = lees(KAST);
  if (!k) { // de eerste keer halen we het uit de spellen die hier nog bewaard zijn
    k = {};
    try { for (const n of Object.keys(localStorage)) if (/^quiz-(tv-)?kopie/.test(n)) for (const id of lees(n)?.gespeeld ?? []) k[id] = ''; } catch { /* privémodus */ }
  }
  return k;
}
export function onthoudRondes(s, vorig) {
  const k = eerder(), dag = new Date().toLocaleDateString('en-CA');
  for (const [id, d] of Object.entries(s.eerder ?? {})) if (!(k[id] > d)) k[id] = d;
  for (const id of s.gespeeld) if (vorig?.code === s.code && !vorig.gespeeld.includes(id)) k[id] = dag; else k[id] ??= '';
  bewaar(KAST, k);
}

let meldTik;
export function meld(tekst, ms = 3500) {
  const el = document.getElementById('melding');
  el.textContent = tekst; clearTimeout(meldTik);
  meldTik = setTimeout(() => { el.textContent = ''; }, ms);
}

// Houdt het scherm aan zolang de quiz loopt.
export function blijfWakker() {
  const vraag = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); };
  vraag();
  document.addEventListener('visibilitychange', vraag);
  document.addEventListener('pointerdown', vraag, { once: true });
}

// Staat er een nieuwere versie online, dan laadt een telefoon zichzelf één keer opnieuw.
function vernieuwt(versie) {
  try {
    if (!(versie > VERSIE) || sessionStorage.getItem('quiz-versie') === String(versie)) return false;
    sessionStorage.setItem('quiz-versie', versie);
  } catch { return false; }
  location.reload();
  return true;
}

// Verbinding die zichzelf herstelt. hallo() levert het eerste bericht. bijwerken: mag de pagina zichzelf vernieuwen?
export function verbind({ hallo, staat, nee, kamer, dicht, overig, bijwerken = true }) {
  let ws, gestopt = false, poging = 0, laatst = 0, gevraagd = 0, begonnen = 0, balk;
  const toonBalk = aan => {
    if (aan && !balk) { balk = document.createElement('div'); balk.className = 'verbroken'; balk.textContent = 'Verbinding kwijt. We proberen het opnieuw.'; document.body.append(balk); }
    if (!aan && balk) { balk.remove(); balk = null; }
  };
  const open = () => {
    if (gestopt) return;
    begonnen = Date.now(); gevraagd = 0;
    const deze = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live`);
    deze.onopen = () => { laatst = Date.now(); deze.send(JSON.stringify({ ...hallo(), versie: VERSIE })); };
    deze.onmessage = e => {
      laatst = Date.now();
      toonBalk(false);
      const b = JSON.parse(e.data);
      if (b.t === 'staat') { if (bijwerken && vernieuwt(b.s.versie)) return; poging = 0; toonBalk(false); b.s.eind = b.s.rest == null ? null : performance.now() + b.s.rest; for (const id in b.s.sloten) b.s.sloten[id] += performance.now(); staat(b.s); }
      else if (b.t === 'kamer') kamer?.(b);
      else if (b.t === 'nee') nee?.(b);
      else overig?.(b);
    };
    deze.onclose = e => {
      if (gestopt || deze !== ws) return;
      if ([4000, 4001, 4002].includes(e.code)) { gestopt = true; toonBalk(false); return dicht?.(e.code); }
      if (poging > 0) toonBalk(true);
      setTimeout(open, e.code === 1012 ? 50 : Math.min(3000, 300 * 2 ** poging));
      poging++;
    };
  };
  const zend = b => { if (ws?.readyState === 1) ws.send(JSON.stringify(b)); };
  const opnieuw = () => { const oud = ws; ws = null; oud?.close(); poging = Math.max(1, poging); open(); };
  // Hapert de wifi, dan blijft een dode verbinding gewoon open staan. Daarom vragen we elke 2 seconden of
  // de server er nog is. Komt er geen antwoord, dan maken we meteen een nieuwe verbinding.
  setInterval(() => {
    if (gestopt || !ws) return;
    const nu = Date.now();
    if (ws.readyState === 0) { if (nu - begonnen > 8000) { toonBalk(true); opnieuw(); } return; }
    if (ws.readyState !== 1) return;
    if (gevraagd && laatst < gevraagd) { if (nu - gevraagd > 3500) { toonBalk(true); opnieuw(); } return; }
    gevraagd = nu; zend({ t: 'ping' });
  }, 2000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || gestopt || ws?.readyState !== 1) return;
    const voor = laatst; zend({ t: 'ping' });
    setTimeout(() => { if (laatst === voor && ws?.readyState === 1) opnieuw(); }, 2000);
  });
  open();
  return { zend, opnieuw, stop() { gestopt = true; toonBalk(false); ws?.close(); } };
}

// Laat elk element met data-tel de resterende seconden tonen.
export function tel(eind, perSeconde) {
  const s = Math.max(0, Math.ceil((eind - performance.now()) / 1000));
  for (const el of document.querySelectorAll('[data-tel]')) if (el.textContent !== String(s)) { el.textContent = s; perSeconde?.(s); }
  return s;
}
