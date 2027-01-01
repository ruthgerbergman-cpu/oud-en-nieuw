// De voorleesstem: de computer waar de tv op draait leest zelf voor, met een Nederlandse stem uit Windows of de browser.
const synth = window.speechSynthesis;
let stemmen = [], beurt = 0, bezig = null; // bezig houdt de zin vast, want Chrome vergeet hem anders halverwege

const nl = v => /^nl\b/i.test(v.lang.replace('_', '-'));
// De natuurlijke stemmen van Edge klinken het mooist, daarna die van Google. Een stem op de computer zelf werkt altijd, ook zonder internet.
const rang = v => (/^nl.NL/i.test(v.lang) ? 10 : 0) + (/natural/i.test(v.name) ? 5 : /google/i.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0);
const zoek = () => { stemmen = (synth?.getVoices() ?? []).filter(nl).sort((a, b) => rang(b) - rang(a)); };

// Meldt of er een stem is. De lijst komt vaak pas na een tel binnen, en is er na 3 seconden niets, dan houden we het op nee.
export function wachtOpStem(meld) {
  const kijk = zeker => { zoek(); if (stemmen.length || zeker) meld(stemmen.length > 0); };
  synth?.addEventListener?.('voiceschanged', () => kijk(true));
  kijk(false); setTimeout(() => kijk(true), 3000);
}

const KLANK = [['×', ' keer '], ['−', ' min '], ['+', ' plus '], ['…', '. '], ['’s nachts', 'snachts']];
const spreekbaar = t => KLANK.reduce((a, [x, y]) => a.replaceAll(x, y), t).replace(/[\p{Extended_Pictographic}\uFE0F\u200D“”"]/gu, '').replace(/\s+/g, ' ').trim();

export const stil = () => { beurt++; bezig = null; synth?.cancel(); };
export const spreekt = () => !!bezig;

// Leest een rijtje zinnen voor. bij(nr): deze zin begint nu. klaar(gelukt): alles is gelezen, of het lukte niet.
export async function lees(zinnen, { bij = () => {}, klaar = () => {}, wacht = 350 } = {}) {
  stil();
  const ik = beurt, rust = ms => new Promise(r => setTimeout(r, ms));
  bezig = zinnen;
  await rust(wacht);
  for (let i = 0; i < zinnen.length; i++) {
    if (ik !== beurt) return;
    bij(i);
    let gelukt = false;
    while (!gelukt && stemmen.length && ik === beurt) {
      gelukt = await zeg(spreekbaar(zinnen[i]), stemmen[0]);
      if (!gelukt && ik === beurt) { stemmen.shift(); synth.cancel(); } // deze stem doet het niet (bijvoorbeeld geen internet), dan de volgende
    }
    if (ik !== beurt) return;
    if (!gelukt) { bezig = null; zoek(); return klaar(false); }
    await rust(i < zinnen.length - 1 ? 220 : 120);
  }
  if (ik !== beurt) return;
  bezig = null; klaar(true);
}

function zeg(tekst, stem) {
  return new Promise(r => {
    if (!tekst) return r(true);
    const u = new SpeechSynthesisUtterance(tekst); let begonnen = false, klok;
    const uit = goed => { clearTimeout(klok); r(goed); };
    Object.assign(u, { voice: stem, lang: stem.lang, rate: .95 });
    u.onstart = () => { begonnen = true; clearTimeout(klok); klok = setTimeout(() => uit(true), 2500 + 130 * tekst.length); }; // soms meldt de browser het einde niet
    u.onend = () => uit(true);
    u.onerror = () => uit(begonnen);
    klok = setTimeout(() => uit(false), 3500);
    bezig = u; synth.speak(u);
  });
}
