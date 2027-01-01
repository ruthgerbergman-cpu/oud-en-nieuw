// Tekenen op de teamtelefoon: potlood, gum en kleuren. De tekening staat hier en gaat in kleine stukjes naar de tv.
import { schets, KLEUREN, GUM } from './schets.js';

const POTLOOD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8 19.8z" fill="currentColor"/></svg>';
const GUMMETJE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 4.4a2 2 0 0 1 2.8 0l4.2 4.2a2 2 0 0 1 0 2.8L14 18l-7-7z" fill="currentColor"/><path d="M6 12l7 7-1.4 1.4H7.8L3.4 16a2 2 0 0 1 0-2.8z" fill="currentColor" opacity=".5"/></svg>';
const MIN = 4, PER = 50; // kleinste stap tussen twee punten, en om de hoeveel milliseconden we iets sturen

export function tekenaar(zend) {
  let i = null, lijnen = [], kleur = 0, gum = false, vel = null, canvas = null, bezig = null, weg = 0, klok = null, eigen = false; // eigen: deze telefoon is zelf aan het tekenen
  let klaar = [0, 1]; // tot waar alles verstuurd is: lijn en plek in die lijn
  const totaal = () => lijnen.reduce((a, l) => a + l.length, 0);

  function stuur() {
    clearTimeout(klok); klok = null;
    for (; klaar[0] < lijnen.length; klaar = [klaar[0] + 1, 1]) {
      const [l, van] = klaar, lijn = lijnen[l];
      if (lijn.length > van) { zend({ t: 'teken', i, l, k: lijn[0], van, p: lijn.slice(van) }); klaar[1] = lijn.length; }
      if (l === lijnen.length - 1) return;
    }
  }
  function stuurAlles() { clearTimeout(klok); klok = null; zend({ t: 'teken', i, alles: lijnen }); klaar = lijnen.length ? [lijnen.length - 1, lijnen.at(-1).length] : [0, 1]; }
  const straks = () => { klok ??= setTimeout(stuur, PER); };

  function knoppen() {
    const el = document.getElementById('doos'); if (!el) return;
    for (const b of el.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', !gum && +b.dataset.k === kleur);
    el.querySelector('[data-pen]').setAttribute('aria-pressed', !gum); el.querySelector('[data-pen]').style.color = KLEUREN[kleur][1];
    el.querySelector('[data-gum]').setAttribute('aria-pressed', gum);
    el.querySelector('[data-leeg]').textContent = weg ? 'Zeker?' : 'Alles weg';
  }

  function beweeg(e) {
    if (bezig?.id !== e.pointerId) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect(), l = bezig.lijn, van = l.length, max = x => Math.max(0, Math.min(1000, Math.round(x)));
    const punten = e.type === 'pointermove' && e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const p of punten.length ? punten : [e]) {
      const x = max((p.clientX - r.left) / r.width * 1000), y = max((p.clientY - r.top) / r.height * 1000);
      if (l.length > 1 && Math.hypot(x - l.at(-2), y - l.at(-1)) < MIN) continue;
      l.push(x, y);
    }
    if (l.length > van) { vel.lijn(l, (van - 1) / 2); straks(); }
  }

  return {
    html: () => `<canvas id="vel" class="vel"></canvas>
      <div class="doos" id="doos"><div class="gerei"><button data-pen>${POTLOOD}Potlood</button><button data-gum>${GUMMETJE}Gum</button><button data-leeg>Alles weg</button></div>
      <div class="kleuren">${KLEUREN.map(([naam, k], n) => `<button data-k="${n}" style="--k:${k}" aria-label="${naam}"></button>`).join('')}</div></div>`,
    // Nieuwe beurt: een leeg vel. Binnen een beurt blijft alles staan, ook als het scherm opnieuw wordt opgebouwd.
    begin(beurt) { if (beurt !== i) { clearTimeout(klok); klok = null; i = beurt; lijnen = []; klaar = [0, 1]; kleur = 0; gum = false; bezig = null; eigen = false; } },
    vergeet() { i = null; },
    // Loopt de server achter, bijvoorbeeld na een wifi-hapering, dan sturen we de hele tekening opnieuw.
    controleer(n) { const verstuurd = lijnen.slice(0, klaar[0]).reduce((a, l) => a + l.length, 0) + (lijnen[klaar[0]] ? klaar[1] : 0); if (eigen && n !== verstuurd) stuurAlles(); },
    ontvang(b) {
      if (b.i !== i) return;
      if (b.opnieuw) return stuurAlles();
      if (!eigen && b.alles?.length) { lijnen = b.alles; klaar = [lijnen.length - 1, lijnen.at(-1).length]; vel?.alles(lijnen); } // de pagina is ververst
    },
    koppel() {
      canvas = document.getElementById('vel'); vel = schets(canvas); bezig = null; vel.alles(lijnen); knoppen();
      canvas.addEventListener('pointerdown', e => {
        if (bezig || (e.pointerType === 'mouse' && e.button) || totaal() > 23_000) return;
        eigen = true;
        bezig = { id: e.pointerId, lijn: [gum ? GUM : kleur] }; lijnen.push(bezig.lijn);
        try { canvas.setPointerCapture(e.pointerId); } catch { /* vinger is al weg */ }
        beweeg(e);
      });
      canvas.addEventListener('pointermove', beweeg);
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, e => { if (bezig?.id === e.pointerId) { bezig = null; stuur(); } });
      // Geen scrollen, vergrootglas of menu tijdens het tekenen.
      for (const t of ['touchstart', 'touchmove', 'contextmenu']) canvas.addEventListener(t, e => e.preventDefault(), { passive: false });
      document.getElementById('doos').onclick = e => {
        const d = e.target.closest('button')?.dataset; if (!d) return;
        if (d.k) { kleur = +d.k; gum = false; }
        else if ('pen' in d) gum = false;
        else if ('gum' in d) gum = true;
        else if (!weg) { weg = setTimeout(() => { weg = 0; knoppen(); }, 2500); return knoppen(); } // een tweede tik wist alles
        else { clearTimeout(weg); weg = 0; lijnen = []; gum = false; eigen = true; vel.alles(lijnen); stuurAlles(); }
        if (weg && !('leeg' in d)) { clearTimeout(weg); weg = 0; }
        navigator.vibrate?.(20); knoppen();
      };
    },
    opnieuwTekenen() { vel?.alles(lijnen); },
  };
}
